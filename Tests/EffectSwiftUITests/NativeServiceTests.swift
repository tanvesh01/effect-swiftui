import XCTest
@testable import EffectSwiftUI

@MainActor
final class NativeServiceTests: XCTestCase {
    private func wait(until condition: () -> Bool, line: UInt = #line) async throws {
        let deadline = ContinuousClock.now + .seconds(2)
        while !condition(), ContinuousClock.now < deadline { try await Task.sleep(for: .milliseconds(5)) }
        XCTAssertTrue(condition(), "Service did not reach expected state", line: line)
    }

    func testRegistrationsAreOptInAndDuplicateNamesFailBeforeScriptRuns() throws {
        let runtime = try EffectSwiftUIRuntime(script: "if (typeof __suServiceStart !== 'undefined') throw Error('unexpected service bridge')")
        runtime.close()
        let service = NativeServiceRegistration(name: "echo") { (input: String) in input }
        XCTAssertThrowsError(try EffectSwiftUIRuntime(script: "throw Error('script ran')", services: [service, service])) { error in
            XCTAssertTrue(error.localizedDescription.contains("Duplicate native service: echo"))
        }
    }

    func testJavaScriptCallsDecodeInvokeAndEncodeOrDeliverAnError() async throws {
        struct Input: Decodable { let text: String }
        var calls: [String] = []
        let service = NativeServiceRegistration(name: "length") { (input: Input) -> [String: Double] in
            calls.append(input.text)
            if input.text == "throw" { throw CocoaError(.fileReadCorruptFile) }
            return ["length": input.text == "nan" ? .nan : Double(input.text.count)]
        }
        let runtime = try EffectSwiftUIRuntime(script: """
            function call(name, json) {
              const node = __suCreate('text', 'pending');
              __suInsert(__suRoot, node, null);
              let count = 0;
              __suServiceStart(name, json, (event, payload) => {
                const result = event === 'result' ? JSON.parse(payload).length : (payload ? event : 'missing error');
                __suSet(node, 'value', `${++count}:${result}`);
              });
            }
            call('length', '{"text":"🚆é"}'); call('other', 'null'); call('length', '{');
            call('length', '{}'); call('length', {text: 'not JSON'});
            call('length', '{"text":"throw"}'); call('length', '{"text":"nan"}');
            """, services: [service])
        defer { runtime.close() }
        try await wait { !runtime.root.children.contains(where: { $0.text == "pending" }) }
        XCTAssertEqual(runtime.root.children.map(\.text), ["1:2"] + Array(repeating: "1:error", count: 6))
        XCTAssertEqual(calls.sorted(), ["🚆é", "throw", "nan"].sorted())
    }

    func testStopAndSurfaceCloseCancelOnlyTheirPendingWorkAndPreventLateDelivery() async throws {
        var suspended: [String: CheckedContinuation<Void, Never>] = [:]
        var cancelled: [String: Bool] = [:]
        let service = NativeServiceRegistration(name: "hold") { (key: String) -> String in
            await withCheckedContinuation { suspended[key] = $0 }
            cancelled[key] = Task.isCancelled
            return "late" // Deliberately return success even when cancelled.
        }
        let runtime = try EffectSwiftUIRuntime(script: """
            function hold(key) {
              const node = __suCreate('button', 'pending');
              __suInsert(__suRoot, node, null);
              let count = 0;
              const id = __suServiceStart('hold', JSON.stringify(key), event => __suSet(node, 'title', `${++count}:${event}`));
              __suListen(node, () => __suServiceStop(id));
            }
            hold('stop'); hold('finish'); hold('close');
            """, services: [service])
        defer { runtime.close() }
        let nodes = runtime.root.children
        try await wait { suspended.count == 3 }
        nodes[0].press()
        for key in ["stop", "finish"] { suspended.removeValue(forKey: key)?.resume() }
        try await wait { cancelled.count == 2 && nodes[1].text != "pending" }
        XCTAssertEqual(nodes.map(\.text), ["pending", "1:result", "pending"])
        runtime.close()
        suspended.removeValue(forKey: "close")?.resume()
        try await wait { cancelled.count == 3 }
        XCTAssertEqual(cancelled, ["stop": true, "finish": false, "close": true])
        XCTAssertEqual(nodes.map(\.text), ["pending", "1:result", "1:error"])
    }
}
