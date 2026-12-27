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
    // TODO: reject empty input and invalid samples; return exact positions and maximum.
    // Do not round, average intervals or infer actual dropped frames.
    throw FrameTraceError.notImplemented
}
