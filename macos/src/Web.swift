import AppKit
import WebKit

extension FilWindow: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
  private func notice(_ title: String, _ detail: String = "") {
    #if QA || INSTALLTEST
    print("Suppressed dialog during background check",title)
    #else
    let a = NSAlert()
    a.messageText = title
    a.informativeText = detail
    a.addButton(withTitle: "OK")
    a.beginSheetModal(for: window)
    #endif
  }
  func canLeave(manual: Bool = false) async -> Bool {
    guard downloads.isEmpty && !waiting && !running && window.attachedSheet == nil else {
      #if !QA && !INSTALLTEST
      window.makeKeyAndOrderFront(nil)
      NSSound.beep()
      #endif
      return false
    }
    guard verified && Local.editor(web.url) && !web.isLoading else { return true }
    waiting = true
    defer { waiting = false }
    do {
      let ok = try await web.callAsyncJavaScript(
        """
        const detail={manual,saves:[]};
        window.dispatchEvent(new CustomEvent('fil:save-designs',{detail}));
        if ((await Promise.all(detail.saves)).some(ok=>!ok)) return false;
        if (manual && !detail.saves.length) {
          document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',code:'KeyS',metaKey:true,bubbles:true,cancelable:true}));
        }
        return manual || window.dispatchEvent(new Event('beforeunload',{cancelable:true}));
        """, arguments: ["manual": manual], in: nil, contentWorld: .page)
      if ok as? Bool == true { return true }
    } catch {}
    #if QA || INSTALLTEST
    return false
    #else
    window.makeKeyAndOrderFront(nil)
    let a = NSAlert()
    a.messageText = L("Die Änderungen sind noch nicht gesichert.", "Your changes have not been saved.")
    a.informativeText =
      L("Beende die Bearbeitung und sichere die Datei in Fil, bevor du diese Ansicht verlässt.", "Finish editing and save the file in Fil before leaving this view.")
    a.addButton(withTitle: L("Zurück zum Editor", "Return to Editor"))
    if !manual { a.addButton(withTitle: L("Änderungen verwerfen", "Discard Changes")) }
    return await a.beginSheetModal(for: window) == .alertSecondButtonReturn
    #endif
  }
  func importFiles() async {
    guard !running && verified && Local.editor(web.url) else { return }
    running = true
    defer { running = false }
    do {
      var files = [[String: String]]()
      var total = 0
      let urls = pending
      for u in urls {
        let info = try u.resourceValues(forKeys: [
          .isRegularFileKey, .fileSizeKey, .isSymbolicLinkKey,
        ])
        guard info.isRegularFile == true, info.isSymbolicLink != true,
          u.pathExtension.lowercased() == "pen",
          let size = info.fileSize, size > 0, size <= 32 * 1024 * 1024,
          total <= 64 * 1024 * 1024 - size
        else {
          throw Issue(
            L("Wähle reguläre .pen-Dateien mit jeweils höchstens 32 MB und zusammen höchstens 64 MB.", "Choose .pen files up to 32 MB each and 64 MB in total."))
        }
        let data = try Data(contentsOf: u, options: .mappedIfSafe)
        guard let content = try JSONSerialization.jsonObject(with: data) as? [String: Any],
          content["children"] is [Any]
        else { throw Issue(L("Die ausgewählte Datei enthält kein Pen-Design.", "The selected file does not contain a Pen design.")) }
        total += data.count
        files.append(["name": u.lastPathComponent, "data": data.base64EncodedString()])
      }
      guard Local.editor(web.url) else { throw Issue(L("Fil ist noch nicht bereit.", "Fil is still loading.")) }
      let result = try await web.callAsyncJavaScript(
        """
        const wait=()=>new Promise(r=>setTimeout(r,100));
        const detail={};
        for(let i=0;i<150 && !detail.started;i++){
          if (location.origin !== origin || location.pathname !== '/') return false;
          if (document.querySelector('[aria-label="New canvas"],[aria-label="Neue Arbeitsfläche"]')) window.dispatchEvent(new CustomEvent('fil:new-canvas',{detail}));
          if(!detail.started) await wait();
        }
        const board = await detail.started;
        if(!board?.id) return false;
        for(let i=0;i<150;i++){
            const el=document.querySelector('input[type=file][data-fil-upload=canvas]');
            if(el && location.hash==='#canvas/'+board.id){
                if(files.length){
                  const transfer = new DataTransfer();
                  for(const f of files){
                    const text=atob(f.data);
                    const bytes=new Uint8Array(text.length);
                    for(let t=0;t<bytes.length;t++)bytes[t]=text.charCodeAt(t);
                    transfer.items.add(new File([bytes],f.name,{type:'application/octet-stream'}));
                  }
                  el.files = transfer.files;
                  const upload = {filOpen:true};
                  el.dispatchEvent(new CustomEvent('change',{detail:upload,bubbles:true}));
                  await upload.ready;
                }
                return true;
            }
            await wait();
        }
        return false;
        """, arguments: ["files": files, "origin": Local.base], in: nil, contentWorld: .page)
      guard result as? Bool == true else {
        throw Issue(
          L("Die Arbeitsfläche war nicht verfügbar. Öffne eine Arbeitsfläche und wähle „Dateien hochladen“.", "The canvas was unavailable. Open a canvas and choose Upload files."))
      }
      pending = []
      newCanvas = false
    } catch {
      pending = []
      newCanvas = false
      notice(L("Fil konnte die Arbeitsfläche nicht öffnen.", "Fil could not open the canvas."), error.localizedDescription)
    }
  }
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    if Local.editor(webView.url) && verified { opened() }
  }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    failed(L("Der Editor wurde beendet. Öffne die letzte gespeicherte Version erneut.", "The editor stopped. Reopen the last saved version."))
  }
  func webView(
    _ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
    withError error: any Error
  ) {
    if (error as NSError).code != NSURLErrorCancelled { failed(error.localizedDescription) }
  }
  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: any Error)
  {
    if (error as NSError).code != NSURLErrorCancelled { failed(error.localizedDescription) }
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    let url = action.request.url
    let outer = action.targetFrame?.isMainFrame ?? true
    if action.shouldPerformDownload, action.sourceFrame.isMainFrame,
      let u = url,
      Local.inside(u) || u.absoluteString.hasPrefix("blob:" + Local.base + "/")
        || u.scheme == "data"
    {
      decisionHandler(.download)
      return
    }
    if !outer {
      decisionHandler(.allow)
      return
    }
    if Local.editor(url) && action.targetFrame != nil {
      decisionHandler(.allow)
      return
    }
    decisionHandler(.cancel)
    #if !QA && !INSTALLTEST
    guard action.sourceFrame.isMainFrame, let u = url else { return }
    if Local.editor(u) && action.targetFrame == nil {
      FilApp.shared.makeWindow(route: u.fragment ?? "")
    } else if (u.scheme == "https" || u.scheme == "mailto" || Local.inside(u))
      && (action.navigationType == .linkActivated || action.targetFrame == nil)
    {
      NSWorkspace.shared.open(u)
    }
    #endif
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
    decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
  ) {
    if response.isForMainFrame && !response.canShowMIMEType {
      decisionHandler(Local.inside(response.response.url) ? .download : .cancel)
    } else {
      decisionHandler(.allow)
    }
  }
  func webView(
    _ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload
  ) { download.delegate = self }
  func webView(
    _ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload
  ) { download.delegate = self }
  func download(
    _ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
    completionHandler: @escaping (URL?) -> Void
  ) {
    let name = (suggestedFilename as NSString).lastPathComponent
    func accept(_ url: URL?) {
      guard let url else {
        completionHandler(nil)
        return
      }
      let stage = url.deletingLastPathComponent().appendingPathComponent(
        ".fil-" + UUID().uuidString + ".part")
      self.downloads[ObjectIdentifier(download)] = (stage, url)
      completionHandler(stage)
    }
    #if QA
      accept(Local.root.appendingPathComponent("Mac/QA/" + name))
    #else
      let panel = NSSavePanel()
      panel.nameFieldStringValue = name
      panel.canCreateDirectories = true
      panel.beginSheetModal(for: window) { result in accept(result == .OK ? panel.url : nil) }
    #endif
  }
  func downloadDidFinish(_ download: WKDownload) {
    guard let (tmp, out) = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
    do {
      let fm = FileManager.default
      guard (try tmp.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0) > 0 else {
        throw Issue(L("Der Export war leer.", "The export was empty."))
      }
      if fm.fileExists(atPath: out.path) {
        _ = try fm.replaceItemAt(out, withItemAt: tmp)
      } else {
        try fm.moveItem(at: tmp, to: out)
      }
      NSWorkspace.shared.noteFileSystemChanged(out.path)
    } catch { notice(L("Export fehlgeschlagen", "Export failed"), error.localizedDescription) }
  }
  func download(_ download: WKDownload, didFailWithError error: any Error, resumeData: Data?) {
    if let (tmp, _) = downloads.removeValue(forKey: ObjectIdentifier(download)) {
      try? FileManager.default.removeItem(at: tmp)
    }
    if (error as NSError).code != NSURLErrorCancelled {
      notice(L("Export fehlgeschlagen", "Export failed"), error.localizedDescription)
    }
  }
  func webView(
    _ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void
  ) {
    #if QA || INSTALLTEST
    completionHandler(nil)
    #else
    guard frame.isMainFrame, Local.editor(webView.url) else {
      completionHandler(nil)
      return
    }
    let panel = NSOpenPanel()
    panel.allowsMultipleSelection = parameters.allowsMultipleSelection
    panel.canChooseDirectories = parameters.allowsDirectories
    panel.canChooseFiles = !parameters.allowsDirectories
    panel.beginSheetModal(for: window) { r in completionHandler(r == .OK ? panel.urls : nil) }
    #endif
  }
  func webView(
    _ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void
  ) {
    #if QA || INSTALLTEST
    completionHandler(false)
    #else
    guard frame.isMainFrame, Local.editor(webView.url) else {
      completionHandler(false)
      return
    }
    let a = NSAlert()
    a.messageText = message
    a.addButton(withTitle: "OK")
    a.addButton(withTitle: L("Abbrechen", "Cancel"))
    a.beginSheetModal(for: window) { r in completionHandler(r == .alertFirstButtonReturn) }
    #endif
  }
  func webView(
    _ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void
  ) {
    #if QA || INSTALLTEST
    completionHandler()
    #else
    guard frame.isMainFrame, Local.editor(webView.url) else {
      completionHandler()
      return
    }
    let a = NSAlert()
    a.messageText = message
    a.addButton(withTitle: "OK")
    a.beginSheetModal(for: window) { _ in completionHandler() }
    #endif
  }
  func webView(
    _ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
    defaultText: String?, initiatedByFrame frame: WKFrameInfo,
    completionHandler: @escaping (String?) -> Void
  ) {
    #if QA || INSTALLTEST
    completionHandler(nil)
    #else
    guard frame.isMainFrame, Local.editor(webView.url) else {
      completionHandler(nil)
      return
    }
    let a = NSAlert()
    a.messageText = prompt
    let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 326, height: 24))
    field.stringValue = defaultText ?? ""
    a.accessoryView = field
    a.window.initialFirstResponder = field
    a.addButton(withTitle: "OK")
    a.addButton(withTitle: L("Abbrechen", "Cancel"))
    a.beginSheetModal(for: window) { r in
      completionHandler(r == .alertFirstButtonReturn ? field.stringValue : nil)
    }
    #endif
  }
}
