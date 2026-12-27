/// Synthetic work and comparison interval, both in integer microseconds.
/// The interval is not a measured rendering deadline.
public struct FrameTraceSample: Equatable {
    public let workMicros: Int64
    public let intervalMicros: Int64
    public init(workMicros: Int64, intervalMicros: Int64) {
        self.workMicros = workMicros
        self.intervalMicros = intervalMicros
    }
}

public enum FrameTraceError: Error, Equatable {
    case emptyTrace
    case invalidSample(position: Int)
    case notImplemented
}

public struct FrameTraceReport: Equatable {
    public let sampleCount: Int
    public let aboveIntervalPositions: [Int] // 1-based input order
    public let maximumWorkMicros: Int64
}

/// Compare each sample to its own supplied interval, retaining input positions.
public func analyzeFrameTrace(_ samples: [FrameTraceSample]) throws -> FrameTraceReport {
    guard !samples.isEmpty else { throw FrameTraceError.emptyTrace }
    var above: [Int] = []
    var maximum: Int64 = 0
    for (index, sample) in samples.enumerated() {
        let position = index + 1
        guard sample.workMicros >= 0, sample.intervalMicros > 0 else {
            throw FrameTraceError.invalidSample(position: position)
        }
        if sample.workMicros > sample.intervalMicros { above.append(position) }
        maximum = max(maximum, sample.workMicros)
    }
    return FrameTraceReport(sampleCount: samples.count,
                            aboveIntervalPositions: above,
                            maximumWorkMicros: maximum)
}
