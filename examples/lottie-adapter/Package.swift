// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "VoyageAdapter",
    platforms: [.macOS(.v15), .iOS(.v18)],
    products: [.library(name: "VoyageAdapter", targets: ["VoyageAdapter"])],
    dependencies: [
        .package(url: "https://github.com/tanvesh01/effect-swiftui.git", exact: "0.8.0"),
        .package(url: "https://github.com/airbnb/lottie-ios.git", exact: "4.6.1")
    ],
    targets: [.target(name: "VoyageAdapter", dependencies: [
        .product(name: "EffectSwiftUI", package: "effect-swiftui"),
        .product(name: "Lottie", package: "lottie-ios")
    ])]
)
