import AppKit
import UniformTypeIdentifiers
import WebKit

@main @MainActor
final class FilApp: NSObject, NSApplicationDelegate {
  static let shared = FilApp()
  static func main() {
    let app = NSApplication.shared
    #if QA || INSTALLTEST
      // QA has no Dock item, focus, menu bar or on-screen windows.
      guard app.setActivationPolicy(.prohibited) || app.activationPolicy() == .prohibited else { exit(2) }
    #else
      app.setActivationPolicy(.regular)
    #endif
    app.delegate = shared
    app.run()
  }
  #if SELFCONTAINED
    private lazy var updates = Updates()
  #endif
  var windows = [FilWindow]()
  var front: FilWindow? { windows.first { $0.window === NSApp.keyWindow } ?? windows.last }
  private var quitting = false
  private var ready = false
  private var opening = [URL]()
  func applicationDidFinishLaunching(_ notification: Notification) {
    menus()
    ready = true
    let first = makeWindow()
    if !opening.isEmpty {
      first.pending = opening
      opening = []
    }
    #if INSTALLTEST
      Task { await installationCheck(first,updates) }
    #elseif QA
      Task { await runChecks(first) }
    #else
      NSApp.activate()
    #endif
  }
  @discardableResult func makeWindow(
    route: String = "", importing: [URL] = [], create: Bool = false
  ) -> FilWindow {
    let f = FilWindow(route: route)
    f.pending = importing
    f.newCanvas = create
    windows.append(f)
    f.present()
    return f
  }
  func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool
  {
    #if !QA && !INSTALLTEST
      if windows.isEmpty { makeWindow() } else { front?.window.makeKeyAndOrderFront(nil) }
    #endif
    return true
  }
  func application(_ application: NSApplication, open urls: [URL]) {
    let valid = urls.filter { $0.isFileURL && $0.pathExtension.lowercased() == "pen" }
    guard !valid.isEmpty else { return }
    if ready { makeWindow(importing: valid) } else { opening += valid }
  }
  func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
    if windows.isEmpty { return .terminateNow }
    if quitting { return .terminateLater }
    quitting = true
    Task {
      for w in windows {
        if !(await w.canLeave()) {
          quitting = false
          sender.reply(toApplicationShouldTerminate: false)
          return
        }
      }
      sender.reply(toApplicationShouldTerminate: true)
    }
    return .terminateLater
  }
  @objc func handleMenu(_ sender: NSMenuItem) {
    guard let command = sender.representedObject as? String else { return }
    switch command {
    #if SELFCONTAINED
    case "update": updates.check()
    case "autoupdate":
      updates.toggle()
      sender.state=updates.automatic() ? .on : .off
    #endif
    case "new": makeWindow()
    case "canvas": makeWindow(create: true)
    case "open":
      let panel = NSOpenPanel()
      panel.title = L("Pen-Dateien in Fil öffnen", "Open Pen Files in Fil")
      panel.message =
        L("Die Designs werden auf eine neue Arbeitsfläche kopiert. Die Originale bleiben unverändert.", "Fil will copy your designs into a new canvas and keep the original files unchanged.")
      panel.allowedContentTypes = [UTType(filenameExtension: "pen") ?? .data]
      panel.allowsMultipleSelection = true
      panel.canChooseDirectories = false
      if panel.runModal() == .OK { application(NSApp, open: panel.urls) }
    case "reveal": NSWorkspace.shared.open(Local.root)
    case "browser":
      if let url = front?.web.url, Local.editor(url) { NSWorkspace.shared.open(url) }
    case "more": front?.zoom(0.1)
    case "less": front?.zoom(-0.1)
    case "original": front?.web.pageZoom = 1
    case "reload": front?.reload()
    case "settings/agents": makeWindow(route:"settings/agents")
    case "home", "library", "settings":
      (front ?? makeWindow()).go(command == "home" ? "studio" : command)
    case "chatSettings": let w=front ?? makeWindow();w.showChat();w.chat.showSettings=true
    case "chat": (front ?? makeWindow()).toggleChat()
    case "back": front?.history(back: true)
    case "forward": front?.history(back: false)
    case "save": if let w = front { Task { _ = await w.canLeave(manual: true) } }
    default: break
    }
  }
  private func menus() {
    let bar = NSMenu()
    func menu(_ label: String) -> NSMenu {
      let item = NSMenuItem(title: label, action: nil, keyEquivalent: "")
      let menu = NSMenu(title: label)
      item.submenu = menu
      bar.addItem(item)
      return menu
    }
    func add(
      _ menu: NSMenu, _ text: String, _ cmd: String, _ key: String = "",
      _ mods: NSEvent.ModifierFlags = .command
    ) {
      let native = cmd.hasSuffix(":")
      let item = NSMenuItem(
        title: text, action: native ? NSSelectorFromString(cmd) : #selector(handleMenu(_:)),
        keyEquivalent: key)
      if !native {
        item.target = self
        item.representedObject = cmd
      }
      item.keyEquivalentModifierMask = mods
      menu.addItem(item)
    }
    let app = menu("Fil")
    add(app, L("Über Fil", "About Fil"), "orderFrontStandardAboutPanel:")
    #if SELFCONTAINED
      if Bundle.main.object(forInfoDictionaryKey:"SUFeedURL") != nil {
      add(app, L("Nach Updates suchen …", "Check for Updates…"), "update")
      add(app, L("Updates automatisch installieren", "Install Updates Automatically"), "autoupdate")
      app.items.last?.state = updates.automatic() ? .on : .off
      }
    #endif
    add(app, L("Einstellungen …", "Settings…"), "settings", ",")
    add(app, L("Chat-Einstellungen …", "Chat Settings…"), "chatSettings", ",", [.command,.shift])
    app.addItem(.separator())
    add(app, L("Fil ausblenden", "Hide Fil"), "hide:", "h")
    add(app, L("Andere ausblenden", "Hide Others"), "hideOtherApplications:", "h", [.option, .command])
    add(app, L("Alle einblenden", "Show All"), "unhideAllApplications:")
    app.addItem(.separator())
    add(app, L("Fil beenden", "Quit Fil"), "terminate:", "q")
    let file = menu(L("Ablage", "File"))
    add(file, L("Neue Arbeitsfläche", "New Canvas"), "canvas", "n")
    add(file, L("Neues Fenster", "New Window"), "new", "n", [.shift, .command])
    add(file, L("Pen-Datei öffnen …", "Open Pen File…"), "open", "o")
    add(file, L("Design sichern", "Save Design"), "save", "s")
    file.addItem(.separator())
    add(file, L("In Standardbrowser öffnen", "Open in Default Browser"), "browser")
    add(file, L("Fil-Ordner im Finder zeigen", "Show Fil Folder in Finder"), "reveal")
    add(file, L("Fenster schließen", "Close Window"), "performClose:", "w")
    let edit = menu(L("Bearbeiten", "Edit"))
    add(edit, L("Rückgängig", "Undo"), "undo:", "z")
    add(edit, L("Wiederholen", "Redo"), "redo:", "z", [.shift, .command])
    edit.addItem(.separator())
    add(edit, L("Ausschneiden", "Cut"), "cut:", "x")
    add(edit, L("Kopieren", "Copy"), "copy:", "c")
    add(edit, L("Einsetzen", "Paste"), "paste:", "v")
    add(edit, L("Alles auswählen", "Select All"), "selectAll:", "a")
    let view = menu(L("Darstellung", "View"))
    add(view, L("Start", "Home"), "home", "1")
    add(view, L("Bibliothek", "Library"), "library", "2")
    add(view, L("KI-Programme", "AI Apps"), "settings/agents", "3")
    add(view, L("Abo-Chat", "Subscription Chat"), "chat", "4")
    view.addItem(.separator())
    add(view, L("Zurück", "Back"), "back", "[")
    add(view, L("Vorwärts", "Forward"), "forward", "]")
    add(view, L("Neu laden", "Reload"), "reload", "r")
    view.addItem(.separator())
    add(view, L("Oberfläche größer", "Zoom In"), "more", "+", [.command, .option])
    add(view, L("Oberfläche kleiner", "Zoom Out"), "less", "-", [.command, .option])
    add(view, L("Originalgröße", "Actual Size"), "original", "0", [.command, .option])
    add(view, L("Vollbild", "Full Screen"), "toggleFullScreen:", "f", [.command, .control])
    let win = menu(L("Fenster", "Window"))
    add(win, L("Im Dock ablegen", "Minimize"), "performMiniaturize:", "m")
    add(win, L("Zoomen", "Zoom"), "performZoom:")
    add(win, L("Alle nach vorne bringen", "Bring All to Front"), "arrangeInFront:")
    NSApp.windowsMenu = win
    NSApp.mainMenu = bar
  }
}

@MainActor
final class FilWindow: NSObject, NSWindowDelegate, NSToolbarDelegate {
  let window: NSWindow
  let web: WKWebView
  let chat = FilConversation()
  var webTrailing: NSLayoutConstraint?
  var chatView: NSView?
  let route: String
  var pending = [URL]()
  var newCanvas = false
  var waiting = false
  var running = false
  var verified = false
  var isClosing = false
  var checking = false
  var downloads = [ObjectIdentifier: (URL, URL)]()
  var startup: Task<Void, Never>?
  private var backItem, forwardItem: NSToolbarItem?
  private var watches = [NSKeyValueObservation]()
  private let progress = NSProgressIndicator()
  private let message = NSTextField(labelWithString: L("Fil wird geöffnet …", "Opening Fil…"))
  private let overlay = NSStackView()
  private lazy var retry = NSButton(
    title: L("Erneut versuchen", "Try Again"), target: self, action: #selector(boot))
  init(route: String) {
    self.route = route
    let config = WKWebViewConfiguration()
    #if QA || INSTALLTEST
      // Keep tests running without ordering the WKWebView's window on screen.
      config.preferences.inactiveSchedulingPolicy = .none
    #endif
    #if QA
      if CommandLine.arguments.contains("pages"),
        let measure=try? String(contentsOf:Local.root.appendingPathComponent("Mac/QA/measure.js"), encoding:.utf8){
        config.userContentController.addUserScript(WKUserScript(source:measure,injectionTime:.atDocumentStart,forMainFrameOnly:false))
      }
    #endif
    config.websiteDataStore = .default()
    config.mediaTypesRequiringUserActionForPlayback = []
    config.defaultWebpagePreferences.allowsContentJavaScript = true
    config.preferences.isElementFullscreenEnabled = true
    config.applicationNameForUserAgent = "FilMac/1.0"
    config.userContentController.addUserScript(WKUserScript(
      source: "if(location.origin === '\(Local.base)' && location.pathname === '/') window.filMacLanguage = '\(filLanguage)';",
      injectionTime: .atDocumentStart, forMainFrameOnly: true))
    // An inactive WKWebView can suspend opacity transitions at the first
    // frame. Keep the editor's deliberate hidden states, skip that fade.
    config.userContentController.addUserScript(
      WKUserScript(
        source: """
          if (location.origin === '\(Local.base)' && location.pathname === "/") {
            const style = document.createElement('style');
            document.documentElement.dataset.filMac = '1';
            style.textContent = '.dz-pv-frame.is-ready,.dz-stage.is-rows .dz-frame,.scrim,.scrim .modal { transition: none !important }';
            document.head.appendChild(style);
          }
          """, injectionTime: .atDocumentEnd, forMainFrameOnly: true))

    self.web = WKWebView(frame: .zero, configuration: config)
    let visible = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1400, height: 940)
    let rect = NSRect(
      x: 0, y: 0, width: min(1520, visible.width * 0.92), height: min(990, visible.height * 0.88))
    self.window = NSWindow(
      contentRect: rect,
      styleMask: [.titled, .resizable, .closable, .miniaturizable, .fullSizeContentView],
      backing: .buffered, defer: false)
    super.init()
    chat.owner=self
    web.configuration.userContentController.add(ChatOpener(self), name: "filChat")
    window.delegate = self
    window.isReleasedWhenClosed = false
    window.isRestorable = false
    window.minSize = NSSize(width: 800, height: 540)
    window.title = "Fil"
    window.appearance = NSAppearance(named: .darkAqua)
    window.backgroundColor = NSColor(srgbRed: 0.045, green: 0.049, blue: 0.057, alpha: 1)
    window.titlebarSeparatorStyle = .automatic
    window.toolbarStyle = .unifiedCompact
    let toolbar = NSToolbar(identifier: "FilActions")
    toolbar.delegate = self
    toolbar.allowsUserCustomization = false
    toolbar.displayMode = .iconOnly
    window.toolbar = toolbar
    if !window.setFrameUsingName("FilWindow") { window.center() }
    window.setFrameAutosaveName("FilWindow")
    if let prior = FilApp.shared.front?.window {
      _ = window.cascadeTopLeft(from: NSPoint(x: prior.frame.minX + 17, y: prior.frame.maxY - 20))
    }
    web.navigationDelegate = self
    web.uiDelegate = self
    web.underPageBackgroundColor = window.backgroundColor
    web.allowsBackForwardNavigationGestures = false
    web.translatesAutoresizingMaskIntoConstraints = false
    let host = window.contentView!
    let layout = window.contentLayoutGuide as! NSLayoutGuide
    host.addSubview(web)
    webTrailing = web.trailingAnchor.constraint(equalTo: host.trailingAnchor)
    NSLayoutConstraint.activate([
      web.topAnchor.constraint(equalTo: layout.topAnchor),
      web.bottomAnchor.constraint(equalTo: host.bottomAnchor),
      web.leadingAnchor.constraint(equalTo: host.leadingAnchor),
      webTrailing!,
    ])
    overlay.orientation = .vertical
    overlay.spacing = 14
    overlay.translatesAutoresizingMaskIntoConstraints = false
    progress.style = .spinning
    progress.controlSize = .regular
    message.font = .systemFont(ofSize: 14, weight: .medium)
    message.alignment = .center
    message.maximumNumberOfLines = 4
    message.lineBreakMode = .byWordWrapping
    message.preferredMaxLayoutWidth = 460
    for v in [progress, message, retry] { overlay.addArrangedSubview(v) }
    host.addSubview(overlay)
    NSLayoutConstraint.activate([
      overlay.centerXAnchor.constraint(equalTo: layout.centerXAnchor),
      overlay.centerYAnchor.constraint(equalTo: layout.centerYAnchor),
    ])
    watches = [
      web.observe(\.url, options: [.new]) { [weak self] _, _ in
        DispatchQueue.main.async { self?.sync() }
      },
      web.observe(\.title, options: [.new]) { [weak self] _, _ in
        DispatchQueue.main.async { self?.sync() }
      },
    ]
  }
  func present() {
    #if QA || INSTALLTEST
      precondition(NSApp.activationPolicy() == .prohibited && !window.isVisible)
      window.contentView?.layoutSubtreeIfNeeded()
    #else
      window.makeKeyAndOrderFront(nil)
    #endif
    boot()
  }
  @objc func boot() {
    startup?.cancel()
    web.isHidden = true
    progress.isHidden = false
    progress.startAnimation(nil)
    retry.isHidden = true
    overlay.isHidden = false
    message.stringValue = L("Fil wird geöffnet …", "Opening Fil…")
    startup = Task {
      do {
        try await Local.ensure()
        try Task.checkCancellation()
        verified = true
        web.load(URLRequest(url: Local.page(route), cachePolicy: .reloadIgnoringLocalCacheData))
      } catch {
        if !Task.isCancelled { failed(error.localizedDescription) }
      }
    }
  }
  func failed(_ text: String) {
    web.isHidden = true
    progress.stopAnimation(nil)
    progress.isHidden = true
    overlay.isHidden = false
    retry.isHidden = false
    message.stringValue = text
    verified = false
  }
  func opened() {
    progress.stopAnimation(nil)
    overlay.isHidden = true
    web.isHidden = false
    window.makeFirstResponder(web)
    sync()
    if !pending.isEmpty || newCanvas { Task { await importFiles() } }
  }
  func sync() {
    chat.context(web.url)
    let hash = web.url?.fragment ?? ""
    let title =
      hash.hasPrefix("canvas/")
      ? L("Arbeitsfläche", "Canvas")
      : hash.hasPrefix("settings/agents")
        ? L("KI-Programme", "AI Apps")
        : hash.hasPrefix("library")
          ? L("Bibliothek", "Library") : hash.hasPrefix("settings") ? L("Einstellungen", "Settings") : ""
    let name = (web.title ?? "").components(separatedBy: " · ").first ?? ""
    window.title =
      hash.hasPrefix("canvas/") && !name.isEmpty && name != "Fil"
      ? String(name.prefix(110)) : (title.isEmpty ? "Fil" : "Fil  ·  " + title)
    backItem?.isEnabled = web.canGoBack
    forwardItem?.isEnabled = web.canGoForward
  }
  func zoom(_ by: CGFloat) { web.pageZoom = min(2, max(0.65, web.pageZoom + by)) }
  func go(_ hash: String) {
    guard verified && Local.editor(web.url) else { return }
    Task {
      guard await canLeave() else { return }
      let _: Any? = try? await web.callAsyncJavaScript(
        "location.hash=dest", arguments: ["dest": hash], in: nil, contentWorld: .page)
    }
  }
  func history(back: Bool) {
    Task { if await canLeave() { if back { web.goBack() } else { web.goForward() } } }
  }
  func reload() { Task { if await canLeave() { if verified { web.reload() } else { boot() } } } }
  func windowShouldClose(_ sender: NSWindow) -> Bool {
    if isClosing { return true }
    if !checking {
      checking = true
      Task {
        if await canLeave() {
          isClosing = true
          window.close()
        }
        checking = false
      }
    }
    return false
  }
  func windowWillClose(_ note: Notification) {
    startup?.cancel()
    chat.stop()
    web.stopLoading()
    watches = []
    FilApp.shared.windows.removeAll { $0 === self }
  }
  func toolbarAllowedItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
    toolbarDefaultItemIdentifiers(toolbar)
  }
  func toolbarDefaultItemIdentifiers(_ toolbar: NSToolbar) -> [NSToolbarItem.Identifier] {
    [
      .init("back"), .init("forward"), .flexibleSpace, .init("home"), .init("library"),
      .init("agents"), .init("chat"), .init("new"),
    ]
  }
  func toolbar(
    _ toolbar: NSToolbar, itemForItemIdentifier id: NSToolbarItem.Identifier,
    willBeInsertedIntoToolbar flag: Bool
  ) -> NSToolbarItem? {
    if id.rawValue == "chat" {
      let item = NSToolbarItem(itemIdentifier:id)
      let button = NSButton(title:"Chat",target:self,action:#selector(toggleChat))
      button.image = NSImage(systemSymbolName:"bubble.left.and.bubble.right",accessibilityDescription:nil)
      button.imagePosition = .imageLeading
      button.bezelStyle = .toolbar
      button.toolTip = L("Abo-Chat öffnen (⌘4)", "Open Subscription Chat (⌘4)")
      button.setAccessibilityLabel(L("Abo-Chat", "Subscription Chat"))
      item.label = "Chat"
      item.view = button
      item.autovalidates = false
      return item
    }
    let icons = [
      "back": ("chevron.left", L("Zurück", "Back")), "forward": ("chevron.right", L("Vorwärts", "Forward")),
      "home": ("house", L("Start", "Home")), "library": ("square.grid.2x2", L("Bibliothek", "Library")),
      "agents": ("terminal", L("KI-Programme", "AI Apps")), "new": ("plus", L("Neue Arbeitsfläche", "New Canvas")),
    ]
    guard let (icon, label) = icons[id.rawValue] else { return nil }
    let item = NSToolbarItem(itemIdentifier: id)
    item.image = NSImage(systemSymbolName: icon, accessibilityDescription: label)
    item.label = label
    item.toolTip = label
    item.target = self
    item.action = #selector(action(_:))
    item.autovalidates = false
    if id.rawValue == "back" {
      backItem = item
      item.isEnabled = false
    }
    if id.rawValue == "forward" {
      forwardItem = item
      item.isEnabled = false
    }
    return item
  }
  @objc func action(_ sender: NSToolbarItem) {
    switch sender.itemIdentifier.rawValue {
    case "back": history(back: true)
    case "forward": history(back: false)
    case "home": go("studio")
    case "library": go("library")
    case "agents": FilApp.shared.makeWindow(route:"settings/agents")
    case "new": FilApp.shared.makeWindow(create: true)
    default: break
    }
  }
}
