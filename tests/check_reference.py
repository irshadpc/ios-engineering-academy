from pathlib import Path
import tempfile, shutil, subprocess
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
    target=Path(tmp)/'swift-labs'
    shutil.copytree(root/'swift-labs',target,ignore=shutil.ignore_patterns('.build','.swiftpm'))
    shutil.copy(root/'solutions/AcademyCore.swift',target/'Sources/AcademyCore/AcademyCore.swift')
    shutil.copy(root/'solutions/PersistedOutbox.swift',target/'Sources/AcademyCore/PersistedOutbox.swift')
    shutil.copy(root/'solutions/BalanceBoundary.swift',target/'Sources/AcademyCore/BalanceBoundary.swift')
    shutil.copy(root/'solutions/SessionBalanceTransport.swift',target/'Sources/AcademyCore/SessionBalanceTransport.swift')
    shutil.copy(root/'solutions/ApprovalBudget.swift',target/'Sources/AcademyCore/ApprovalBudget.swift')
    shutil.copy(root/'solutions/ReceiptBuffer.swift',target/'Sources/AcademyCore/ReceiptBuffer.swift')
    shutil.copy(root/'solutions/ReceiptObservation.swift',target/'Sources/AcademyCore/ReceiptObservation.swift')
    shutil.copy(root/'solutions/ReceiptDrafts.swift',target/'Sources/AcademyCore/ReceiptDrafts.swift')
    shutil.copy(root/'solutions/RetryingBalanceTransport.swift',target/'Sources/AcademyCore/RetryingBalanceTransport.swift')
    shutil.copy(root/'solutions/ReceiptSearch.swift',target/'Sources/AcademyCore/ReceiptSearch.swift')
    shutil.copy(root/'solutions/SecureReceiptRefresh.swift',target/'Sources/AcademyCore/SecureReceiptRefresh.swift')
    shutil.copy(root/'solutions/FrameTrace.swift',target/'Sources/AcademyCore/FrameTrace.swift')
    subprocess.run(['swift','test'],cwd=target,check=True)
