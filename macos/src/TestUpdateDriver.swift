#if INSTALLTEST
import AppKit
import Sparkle

// No sheets or activation during isolated update tests. Never compiled into
// a shipping app. Sparkle performs its normal feed and payload checks.
@MainActor final class TestUpdateDriver: NSObject, SPUUserDriver {
  private func answer(_ reply: (SPUUserUpdateChoice) -> Void) {
    guard Local.port == 4749,
          Bundle.main.bundleIdentifier == "org.fil.editor.installcheck",
          CommandLine.arguments.contains("--check-update"),
          NSApp.activationPolicy() == .prohibited else { reply(.dismiss); return }
    reply(.install)
  }
  func show(_ request: SPUUpdatePermissionRequest, reply: @escaping (SUUpdatePermissionResponse) -> Void) {
    reply(SUUpdatePermissionResponse(automaticUpdateChecks: true, sendSystemProfile: false))
  }
  func showUserInitiatedUpdateCheck(cancellation: @escaping () -> Void) {}
  func showUpdateFound(with appcastItem: SUAppcastItem, state: SPUUserUpdateState, reply: @escaping (SPUUserUpdateChoice) -> Void) { answer(reply) }
  func showUpdateReleaseNotes(with downloadData: SPUDownloadData) {}
  func showUpdateReleaseNotesFailedToDownloadWithError(_ error: Error) {}
  func showUpdateNotFoundWithError(_ error: Error, acknowledgement: @escaping () -> Void) {
    recordInstall("error",error.localizedDescription)
    acknowledgement()
  }
  func showUpdaterError(_ error: Error, acknowledgement: @escaping () -> Void) {
    recordInstall("error",error.localizedDescription)
    acknowledgement()
  }
  func showDownloadInitiated(cancellation: @escaping () -> Void) {}
  func showDownloadDidReceiveExpectedContentLength(_ length: UInt64) {}
  func showDownloadDidReceiveData(ofLength length: UInt64) {}
  func showDownloadDidStartExtractingUpdate() {}
  func showExtractionReceivedProgress(_ progress: Double) {}
  func showReady(toInstallAndRelaunch reply: @escaping (SPUUserUpdateChoice) -> Void) { answer(reply) }
  func showInstallingUpdate(withApplicationTerminated terminated: Bool, retryTerminatingApplication: @escaping () -> Void) {}
  func showUpdateInstalledAndRelaunched(_ relaunched: Bool, acknowledgement: @escaping () -> Void) { acknowledgement() }
  func dismissUpdateInstallation() {}
  func showUpdateInFocus() {}
}
#endif
