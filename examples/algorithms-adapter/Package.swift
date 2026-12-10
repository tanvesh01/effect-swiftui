// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "PortAlgorithms",
    platforms: [.macOS(.v15), .iOS(.v18)],
    products: [.library(name: "PortAlgorithms", targets: ["PortAlgorithms"])],
    dependencies: [
        .package(url: "https://github.com/tanvesh01/effect-swiftui.git", exact: "0.8.5"),
        .package(url: "https://github.com/apple/swift-algorithms.git", exact: "1.2.1")
    ],
    targets: [.target(name: "PortAlgorithms", dependencies: [
        .product(name: "EffectSwiftUI", package: "effect-swiftui"),
        .product(name: "Algorithms", package: "swift-algorithms")
    ])]
)
