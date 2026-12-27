import XCTest
@testable import AcademyCore

final class FrameTraceTests: XCTestCase {
    private func sample(_ work: Int64, _ interval: Int64) -> FrameTraceSample {
        FrameTraceSample(workMicros: work, intervalMicros: interval)
    }

    func testIdenticalWorkCanCrossDifferentIntervals() throws {
        let report = try analyzeFrameTrace([sample(12_000, 16_000),
                                            sample(12_000, 8_000),
                                            sample(12_000, 12_000)])
        XCTAssertEqual(report.sampleCount, 3)
        XCTAssertEqual(report.aboveIntervalPositions, [2])
        XCTAssertEqual(report.maximumWorkMicros, 12_000)
    }

    func testOrderEqualityAndZeroWork() throws {
        let report = try analyzeFrameTrace([sample(8_001, 8_000), sample(0, 1),
                                            sample(8_000, 8_000), sample(16_001, 16_000)])
        XCTAssertEqual(report.aboveIntervalPositions, [1, 4])
        XCTAssertEqual(report.maximumWorkMicros, 16_001)
        XCTAssertEqual(try analyzeFrameTrace([sample(0, 1)]).aboveIntervalPositions, [])
    }

    func testLargeValuesDoNotRequireSummingOrRounding() throws {
        let report = try analyzeFrameTrace([sample(.max, .max), sample(.max, .max - 1)])
        XCTAssertEqual(report.aboveIntervalPositions, [2])
        XCTAssertEqual(report.maximumWorkMicros, .max)
    }

    func testRejectsEmptyAndFirstInvalidPosition() {
        XCTAssertThrowsError(try analyzeFrameTrace([])) {
            XCTAssertEqual($0 as? FrameTraceError, .emptyTrace)
        }
        for invalid in [sample(-1, 4), sample(1, 0), sample(1, -1)] {
            XCTAssertThrowsError(try analyzeFrameTrace([sample(2, 1), invalid, sample(-1, 0)])) {
                XCTAssertEqual($0 as? FrameTraceError, .invalidSample(position: 2))
            }
        }
    }
}
