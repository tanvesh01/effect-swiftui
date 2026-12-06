import Foundation
import JavaScriptCore

/// One named, request/response capability made available to a trusted surface bundle.
@MainActor
public final class NativeServiceRegistration {
    public let name: String
    fileprivate let invoke: @MainActor (String) async throws -> String

    public init<Input: Decodable, Output: Encodable>(name: String, call: @escaping @MainActor (Input) async throws -> Output) {
        self.name = name
        invoke = { json in
            let input = try JSONDecoder().decode(Input.self, from: Data(json.utf8))
            let output = try await call(input)
            return String(decoding: try JSONEncoder().encode(output), as: UTF8.self)
        }
    }
}

@MainActor
final class SurfaceServices {
    private var registrations: [String: NativeServiceRegistration] = [:]
    private var nextID = 0
    private var active: [Int: (task: Task<Void, Never>, callback: JSValue)] = [:]
    private var closed = false

    init(_ services: [NativeServiceRegistration]) throws {
        for service in services {
            guard !service.name.isEmpty else { throw ScriptFailure(message: "Empty native service name") }
            guard registrations.updateValue(service, forKey: service.name) == nil else {
                throw ScriptFailure(message: "Duplicate native service: \(service.name)")
            }
        }
    }

    func install(_ bind: (String, Any) -> Void) {
        guard !registrations.isEmpty else { return }
        bind("__suServiceStart", { [weak self] (name: JSValue, payload: JSValue, callback: JSValue) -> Int in
            guard let self, !self.closed else { callback.call(withArguments: ["error", "Surface closed"]); return 0 }
            guard name.isString, let key = name.toString(), let service = self.registrations[key] else {
                callback.call(withArguments: ["error", "Native service not registered"]); return 0
            }
            guard payload.isString, let json = payload.toString() else {
                callback.call(withArguments: ["error", "Expected native service JSON string"]); return 0
            }
            return self.start(service, json, callback)
        } as @convention(block) (JSValue, JSValue, JSValue) -> Int)
        bind("__suServiceStop", { [weak self] (id: Int) in self?.active.removeValue(forKey: id)?.task.cancel() }
             as @convention(block) (Int) -> Void)
    }

    private func start(_ service: NativeServiceRegistration, _ json: String, _ callback: JSValue) -> Int {
        nextID += 1
        let id = nextID
        // Only the active table retains the JS callback. A handler ignoring cancellation must
        // not keep the old context alive or deliver into it when its work eventually finishes.
        let task = Task<Void, Never> { [weak self] in
            do {
                try Task.checkCancellation()
                let result = try await service.invoke(json)
                self?.active.removeValue(forKey: id)?.callback.call(withArguments: ["result", result])
            } catch {
                self?.active.removeValue(forKey: id)?.callback.call(withArguments: ["error", error.localizedDescription])
            }
        }
        active[id] = (task, callback)
        return id
    }

    func close() {
        closed = true
        // Delivering a close failure may synchronously interrupt a sibling call.
        while let id = active.keys.first, let operation = active.removeValue(forKey: id) {
            operation.task.cancel()
            operation.callback.call(withArguments: ["error", "Surface closed"])
        }
    }
}
