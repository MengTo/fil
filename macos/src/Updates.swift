#if SELFCONTAINED
import AppKit
import Sparkle
import WebKit

@MainActor final class Updates: NSObject, SPUUpdaterDelegate {
  #if INSTALLTEST
    private let driver = TestUpdateDriver()
    private var updater: SPUUpdater!
  #else
    private var controller: SPUStandardUpdaterController!
    private var updater: SPUUpdater { controller.updater }
  #endif
  override init(){
    super.init()
    #if INSTALLTEST
      updater = SPUUpdater(hostBundle:.main,applicationBundle:.main,userDriver:driver,delegate:self)
      do { try updater.start() } catch { recordInstall("error",error.localizedDescription) }
    #else
      controller=SPUStandardUpdaterController(startingUpdater:true,updaterDelegate:self,userDriverDelegate:nil)
    #endif
  }
  // An operator can stage a separately signed private build. The marker
  // only selects the source. It never authorizes or installs a payload.
  // Once consumed, future checks return to the signed GitHub feed.
  private var privateFeed: String? {
    guard let installed=Int(Local.version) else {return nil}
    let path=Local.data.appendingPathComponent("updates")
    guard let value=try? String(contentsOf:path.appendingPathComponent("ready"),encoding:.utf8),
          let next=Int(value.trimmingCharacters(in:.whitespacesAndNewlines)),
          next > installed, next < 1_000_000_000,
          FileManager.default.fileExists(atPath:path.appendingPathComponent("fil-mac-arm64.xml").path),
          FileManager.default.fileExists(atPath:path.appendingPathComponent("Fil-Mac-arm64-1.1.\(next).zip").path)
    else {return nil}
    return Local.base + "/mac-updates/fil-mac-arm64.xml"
  }
  func feedURLString(for updater: SPUUpdater) -> String? { privateFeed }
  private var checking=false
  func check(){
    guard !checking else{return}
    checking=true
    Task {
      defer { checking=false }
      // A private installation can predate the first published appcast.
      // Let Sparkle handle all signatures, network errors and actual installs.
      if privateFeed == nil, let feed=Bundle.main.object(forInfoDictionaryKey:"SUFeedURL") as? String,
         let url=URL(string:feed),url.scheme=="https",url.host=="github.com" {
        var request=URLRequest(url:url,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:6)
        request.httpMethod="HEAD"
        let session=URLSession(configuration:.ephemeral)
        defer { session.invalidateAndCancel() }
        if let (_,response)=try? await session.data(for:request),
           (response as? HTTPURLResponse)?.statusCode==404 {
          let alert=NSAlert()
          alert.messageText=L("Für diese lokale Ausgabe ist noch kein Update veröffentlicht.", "There are no published updates for this copy of Fil.")
          alert.informativeText=L("Fil installiert nur signierte Mac-Pakete. Neue Änderungen am Quellcode auf GitHub müssen zuerst für den Mac gebaut und geprüft werden.", "Fil installs signed Mac packages. GitHub changes must be built and tested for macOS first.")
          alert.addButton(withTitle:"OK")
          if let window=NSApp.keyWindow{_ = await alert.beginSheetModal(for:window)}
          else{alert.runModal()}
          return
        }
      }
      updater.checkForUpdates()
    }
  }
  func automatic()->Bool {updater.automaticallyChecksForUpdates}
  func toggle(){
    let next = !automatic()
    updater.automaticallyChecksForUpdates=next
    updater.automaticallyDownloadsUpdates=next
  }
  #if INSTALLTEST
  func probe(){updater.checkForUpdatesInBackground()}
  func updater(_ updater: SPUUpdater,didFindValidUpdate item:SUAppcastItem){
    recordInstall("found",item.versionString)
  }
  func updater(_ updater:SPUUpdater,didAbortWithError error:Error){
    let e=error as NSError
    recordInstall("abort",e.domain+" \(e.code) "+e.localizedDescription)
  }
  func updater(_ updater:SPUUpdater,willInstallUpdateOnQuit item:SUAppcastItem,immediateInstallationBlock install:@escaping () -> Void)->Bool{
    recordInstall("ready",item.versionString)
    guard Local.port==4749 else{return false}
    RunLoop.main.perform { install() }
    return true
  }
  #endif
}
#if INSTALLTEST
func recordInstall(_ label:String,_ details:String){
  let dir=Local.evidence
  try? FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
  try? details.write(to:dir.appendingPathComponent(label+"-"+Local.version+".txt"),atomically:true,encoding:.utf8)
}
@MainActor func installationCheck(_ w:FilWindow,_ updates:Updates) async{
  do{
    guard Local.port==4749 else{throw Issue("Unexpected port")}
    for _ in 0..<120{
      if w.verified && !w.web.isLoading && !w.web.isHidden{break}
      try await Task.sleep(nanoseconds:250_000_000)
    }
    guard w.verified else{throw Issue("The editor did not open")}
    try await Task.sleep(nanoseconds:2_000_000_000)
    let js = """
      return JSON.stringify({origin:location.origin,title:document.title,
        start:!!document.querySelector('[aria-label="New canvas"],[aria-label="Neue Arbeitsfläche"]'),
        webgl:!!document.createElement('canvas').getContext('webgl2'),first:document.body.innerText.slice(0,120)})
      """
    let response=try await w.web.callAsyncJavaScript(js,arguments:[:],in:nil,contentWorld:.page) as? String ?? "{}"
    recordInstall("loaded",response)
    let image=try await w.web.takeSnapshot(configuration:nil)
    try NSBitmapImageRep(data:image.tiffRepresentation!)!.representation(using:.png,properties:[:])!
      .write(to:Local.evidence.appendingPathComponent("Fil-\(Local.version).png"))
    if CommandLine.arguments.contains("--check-update"){
      let prior=Local.evidence.appendingPathComponent("abort-"+Local.version+".txt")
      try? FileManager.default.removeItem(at:prior)
      updates.probe()
      for _ in 0..<100 {
        try await Task.sleep(nanoseconds:1_000_000_000)
        if FileManager.default.fileExists(atPath:Local.evidence.appendingPathComponent("abort-"+Local.version+".txt").path){break}
      }
    }
    if CommandLine.arguments.contains("--create-probe"){
      let fixture=Local.root.appendingPathComponent("Probe.pen")
      guard FileManager.default.fileExists(atPath:fixture.path) else{throw Issue("Test file missing")}
      w.pending=[fixture]
      await w.importFiles()
      try await Task.sleep(nanoseconds:5_000_000_000)
      let s=try await w.web.callAsyncJavaScript("return document.body.innerText.includes('Probe-') && document.body.innerText.includes('Saved')",arguments:[:],in:nil,contentWorld:.page)
      guard (s as? Bool)==true else{throw Issue("Import missing")}
      recordInstall("saved",w.web.url?.fragment ?? "none")
    }
    guard NSApp.activationPolicy() == .prohibited, !w.window.isVisible, !NSApp.isActive else {
      throw Issue("Install test should have no visible windows")
    }
    recordInstall("background","ok")
    recordInstall("finished","ok")
    RunLoop.main.perform { NSApp.terminate(nil) }
  }catch{recordInstall("error",error.localizedDescription);exit(1)}
}
#endif
#endif
