// Generated from native-view.ts. Do not edit.
import EffectSwiftUI
import SwiftUI

public struct VoyageProps: Decodable {
    public let `source`: String
    public let `play`: Bool
}

public struct VoyageEvent: Encodable {
    public let `finished`: Bool
}

@MainActor public let VoyageRegistration = NativeViewRegistration(name: "Voyage") {
    props, emit in
    makeVoyage(props as VoyageProps) { (event: VoyageEvent) in emit(event) }
}

@MainActor public let nativeViews = [VoyageRegistration]
