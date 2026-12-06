#!/usr/bin/env swift
// Drive one Effect SwiftUI app window by PID through Accessibility, like a user.
// Usage: ax.swift doctor | launch APP | tree PID | wait PID ROLE NAME | press PID ROLE NAME | shot PID OUT.png
// ROLE is an AX role such as AXButton, AXCheckBox, AXStaticText. NAME matches title, description, or value.
import AppKit
import ApplicationServices

func fail(_ message: String) -> Never { FileHandle.standardError.write(Data("FAIL: \(message)\n".utf8)); exit(1) }
func attr(_ item: AXUIElement, _ name: String) -> CFTypeRef? {
    var value: CFTypeRef?
    return AXUIElementCopyAttributeValue(item, name as CFString, &value) == .success ? value : nil
}
func text(_ item: AXUIElement, _ name: String) -> String? { attr(item, name) as? String }
func label(_ item: AXUIElement) -> String {
    [kAXTitleAttribute, kAXDescriptionAttribute, kAXValueAttribute].compactMap { text(item, $0) }.filter { !$0.isEmpty }.first ?? ""
}
func walk(_ pid: pid_t, _ visit: (AXUIElement, Int) -> Void) {
    var pending = (attr(AXUIElementCreateApplication(pid), kAXWindowsAttribute) as? [AXUIElement] ?? []).reversed().map { ($0, 0) }
    while let (item, depth) = pending.popLast() {
        visit(item, depth)
        pending += (attr(item, kAXChildrenAttribute) as? [AXUIElement] ?? []).reversed().map { ($0, depth + 1) }
    }
}
func find(_ pid: pid_t, _ role: String, _ name: String) -> AXUIElement? {
    var found: AXUIElement?
    walk(pid) { item, _ in
        if found == nil, text(item, kAXRoleAttribute) == role,
           [kAXTitleAttribute, kAXDescriptionAttribute, kAXValueAttribute].contains(where: { text(item, $0) == name }) { found = item }
    }
    return found
}
func waitFor(_ pid: pid_t, _ role: String, _ name: String) -> AXUIElement {
    let deadline = Date().addingTimeInterval(10)
    while Date() < deadline {
        if let item = find(pid, role, name) { return item }
        Thread.sleep(forTimeInterval: 0.1)
    }
    fail("no \(role) named \"\(name)\" in PID \(pid) after 10 s")
}

let args = Array(CommandLine.arguments.dropFirst())
let pid = args.count > 1 ? pid_t(args[1]) ?? 0 : 0
if args.first != "launch" && args.count > 1 && pid <= 0 { fail("bad PID \(args[1])") }
switch (args.first ?? "", args.count) {
case ("launch", 2):
    let config = NSWorkspace.OpenConfiguration()
    config.createsNewApplicationInstance = true
    config.activates = false
    config.arguments = ["-ApplePersistenceIgnoreState", "YES"]
    if let port = ProcessInfo.processInfo.environment["VERIFY_DEVTOOLS_PORT"] {
        config.environment = ["EFFECT_SWIFTUI_DEVTOOLS": "dispatch", "EFFECT_SWIFTUI_DEVTOOLS_PORT": port]
    }
    NSWorkspace.shared.openApplication(at: URL(fileURLWithPath: args[1]), configuration: config) { app, error in
        guard let app else { fail(error?.localizedDescription ?? "Launch failed") }
        print(app.processIdentifier); exit(0)
    }
    RunLoop.main.run()
case ("doctor", 1):
    print("accessibility: \(AXIsProcessTrusted() ? "granted" : "MISSING (System Settings > Privacy & Security > Accessibility)")")
    print("screen-recording: \(CGPreflightScreenCaptureAccess() ? "granted" : "MISSING (System Settings > Privacy & Security > Screen Recording)")")
    if !AXIsProcessTrusted() || !CGPreflightScreenCaptureAccess() { exit(1) }
case ("tree", 2):
    walk(pid) { item, depth in print(String(repeating: "  ", count: depth) + (text(item, kAXRoleAttribute) ?? "?") + " \"" + label(item) + "\"") }
case ("wait", 4):
    _ = waitFor(pid, args[2], args[3]); print("found \(args[2]) \"\(args[3])\"")
case ("press", 4):
    guard AXUIElementPerformAction(waitFor(pid, args[2], args[3]), kAXPressAction as CFString) == .success else { fail("AXPress refused") }
    print("pressed \(args[2]) \"\(args[3])\"")
case ("shot", 3):
    // Capture only our window, without raising it or changing keyboard focus.
    let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    guard let id = windows.first(where: { $0[kCGWindowOwnerPID as String] as? pid_t == pid && $0[kCGWindowLayer as String] as? Int == 0 })?[kCGWindowNumber as String] as? Int
    else { fail("no on-screen window for PID \(pid)") }
    let capture = Process()
    capture.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture")
    capture.arguments = ["-x", "-o", "-l\(id)", args[2]]
    try capture.run(); capture.waitUntilExit()
    guard capture.terminationStatus == 0 else { fail("screencapture exited \(capture.terminationStatus)") }
    print("saved \(args[2])")
default:
    fail("usage: ax.swift doctor | launch APP | tree PID | wait PID ROLE NAME | press PID ROLE NAME | shot PID OUT.png")
}
