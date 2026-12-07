// Generated from native-service.ts. Do not edit.
import EffectSwiftUI

public struct UniquePortsInput: Decodable {
    public let `visits`: [String]
}

public struct UniquePortsOutput: Encodable {
    public let `ports`: [String]
}

@MainActor public let nativeServices = [NativeServiceRegistration(name: "UniquePorts",
    call: callUniquePorts as @MainActor (UniquePortsInput) async throws -> UniquePortsOutput)]
