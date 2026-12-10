// swift-tools-version: 6.0
import PackageDescription
let package = Package(name: "AcademyLabs", products: [.library(name: "AcademyCore", targets: ["AcademyCore"])], targets: [.target(name: "AcademyCore"), .testTarget(name: "AcademyCoreTests", dependencies: ["AcademyCore"])])
