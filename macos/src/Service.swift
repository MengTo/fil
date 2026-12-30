import AppKit
import WebKit

enum Local {
  #if INSTALLTEST
    static let port = 4749
    static let service = "org.fil.editor.installcheck"
  #else
    static let port = 4747
    static let service = "org.fil.editor.manual"
  #endif
  static let home = FileManager.default.homeDirectoryForCurrentUser
  #if INSTALLTEST
    static let root = home.appendingPathComponent("Library/Application Support/FilInstallationTest")
  #else
    static let root = home.appendingPathComponent("Library/Application Support/Fil")
  #endif
  static var runtimeRoot:URL { Bundle.main.resourceURL!.appendingPathComponent("Runtime") }
  static let data = root.appendingPathComponent("Daten")
  static let evidence = root.appendingPathComponent("evidence")
  static let node = runtimeRoot.appendingPathComponent("runtime/bin/node")
  static let cache = root.appendingPathComponent("PenImport/snapshots05")
  static let version = Bundle.main.object(forInfoDictionaryKey:"CFBundleVersion") as? String ?? "0"
  static var ownMarker:URL {evidence.appendingPathComponent("managed-runtime-\(port).json")}
  static let base = "http://127.0.0.1:\(port)"
  static func inside(_ url: URL?) -> Bool {
    guard let u = url else { return false }
    return u.scheme == "http" && u.host == "127.0.0.1" && u.port == port && u.user == nil
      && u.password == nil
  }
  static func editor(_ url: URL?) -> Bool { inside(url) && url?.path == "/" && url?.query == nil }
  static func page(_ path: String) -> URL {
    let u = URL(string: base + "/#" + path)
    return editor(u) ? u! : URL(string: base + "/")!
  }
  private static func launch(_ args: [String]) throws -> Int32 {
    let process = Process()
    process.executableURL = URL(fileURLWithPath: "/bin/launchctl")
    process.arguments = args
    process.standardOutput = FileHandle.nullDevice
    process.standardError = FileHandle.nullDevice
    try process.run()
    process.waitUntilExit()
    return process.terminationStatus
  }
  #if SELFCONTAINED
    static func runtimePID(script:String) throws -> pid_t? {
      let proc = Process(), pipe=Pipe()
      proc.executableURL=URL(fileURLWithPath:"/bin/launchctl")
      proc.arguments=["list",service]
      proc.standardOutput=pipe
      proc.standardError=FileHandle.nullDevice
      try proc.run()
      let desc=String(decoding:pipe.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
      proc.waitUntilExit()
      let fields=desc.components(separatedBy:.newlines).map{$0.trimmingCharacters(in:.whitespaces)}
      guard proc.terminationStatus==0, fields.contains("\"\(script)\";"),
        fields.contains("\"FIL_DATA=\(data.path)\";"),
        let line=fields.first(where:{$0.hasPrefix("\"PID\" = ")}),
        let pid=pid_t(line.dropFirst(8).dropLast()),pid>1 else{return nil}
      return pid
    }
    static func stopOwned(script:String) throws {
      guard let pid=try runtimePID(script:script) else {throw Issue(L("Fil konnte den vorhandenen Dienst nicht eindeutig zuordnen.", "Fil could not verify the running service."))}
      guard try launch(["remove",service])==0 else {throw Issue(L("Lokaler Dienst ist noch aktiv.", "The local service is still running."))}
      for _ in 0..<80 {
        if kill(pid,0) != 0 && errno == ESRCH, try launch(["list",service]) != 0 {return}
        Thread.sleep(forTimeInterval:0.1)
      }
      throw Issue(L("Lokaler Dienst ist noch aktiv.", "The local service is still running."))
    }
    static func backupLibrary() throws {
      let fm=FileManager.default
      guard fm.fileExists(atPath:data.appendingPathComponent("db").path) else {return}
      let backup=root.appendingPathComponent("Sicherungen")
      try fm.createDirectory(at:backup,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
      let target=backup.appendingPathComponent("vor-Build-\(version)-\(Int(Date().timeIntervalSince1970))")
      // Copy on write on APFS. A failed backup prevents a new database opening.
      try fm.copyItem(at:data,to:target)
    }
  #endif
  static func ensure() async throws {
    let fm = FileManager.default
    try fm.createDirectory(at: evidence, withIntermediateDirectories: true, attributes:[.posixPermissions:0o700])
    let logs = evidence.appendingPathComponent("Mac-\(port)").path
    let start: [String]
    #if SELFCONTAINED
      let script = runtimeRoot.appendingPathComponent("App/server/start.js").path
      let profile = runtimeRoot.appendingPathComponent("Runtime.sb").path
      let app = Bundle.main.bundleURL.resolvingSymlinksInPath().path
      guard fm.isExecutableFile(atPath:node.path),
        [script,profile,runtimeRoot.appendingPathComponent("App/dist/index.html").path].allSatisfy({fm.fileExists(atPath:$0)})
      else { throw Issue(L("Das App-Paket ist unvollständig. Bitte Fil erneut installieren.", "The app bundle is incomplete. Reinstall Fil.")) }
      try fm.createDirectory(at: data, withIntermediateDirectories: true, attributes:[.posixPermissions:0o700])
      guard data.resolvingSymlinksInPath().path == data.standardizedFileURL.path else {
        throw Issue(L("Der Fil-Datenordner wurde umgeleitet. Bitte den Speicherort prüfen.", "The Fil data folder was redirected. Check its location."))
      }
      // A newer signed build may replace only a runtime this installation
      // started itself. Never kill a process just because a port is busy.
      if let b = try? Data(contentsOf:ownMarker),
         let old = try? JSONDecoder().decode([String:String].self,from:b),
         old["app"] == app, old["data"] == data.path,
         old["build"] != version {
        if try launch(["list",service]) == 0 {try stopOwned(script:script)}
        // A restart after a macOS reboot has no running job, but the
        // previous version's database still needs a recovery point.
        try backupLibrary()
      }
      start = ["/usr/bin/env","-i","HOME="+data.path,"PATH=/usr/bin:/bin",
        "PORT=\(port)","FIL_DATA="+data.path,"FIL_OFFLINE=1","FIL_BUNDLED=1",
        "FIL_PEN_SNAPSHOTS="+cache.path,
        "/usr/bin/sandbox-exec","-D","PRIVATE="+home.path,"-D","RUNTIME="+runtimeRoot.path,
        "-D","DATA="+data.path,"-D","CACHE="+cache.path,"-f",profile,node.path,script]
    #else
      #error("Build with macos/build.sh")
    #endif
    let config = URLSessionConfiguration.ephemeral
    config.timeoutIntervalForRequest = 2
    config.timeoutIntervalForResource = 3
    config.connectionProxyDictionary = [:]
    let session = URLSession(configuration: config, delegate: NoRedirect(), delegateQueue: nil)
    defer { session.invalidateAndCancel() }
    var submitted = false
    // Probe more often while the service starts, keeping the ~27s retry budget.
    for pass in 0..<93 {
      try Task.checkCancellation()
      do {
        let (data, response) = try await session.data(
          from: URL(string: base + "/.well-known/oauth-authorization-server")!)
        guard let r = response as? HTTPURLResponse, r.statusCode == 200,
          inside(r.url), let info = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
          info["issuer"] as? String == base,
          info["authorization_endpoint"] as? String == base + "/oauth/authorize"
        else {
          throw Issue(L("Ein anderer Dienst verwendet Port \(port). Fil hat keine Daten geöffnet.", "Port \(port) is already in use. No data was opened."))
        }
        let (page, resp) = try await session.data(from: URL(string: base + "/")!)
        guard inside(resp.url),
          let built = try? Data(contentsOf: runtimeRoot.appendingPathComponent("App/dist/index.html")),
          page == built
        else {
          throw Issue(
            L("Die Startseite gehört nicht zu dieser Fil-Version. Bitte den lokalen Dienst prüfen.", "The start page does not match this version of Fil. Check the local service."))
        }
        #if SELFCONTAINED
          if submitted, (try? runtimePID(script:script)) != nil {
            try JSONEncoder().encode(["build":version,"app":app,"data":Local.data.path])
              .write(to:ownMarker,options:.atomic)
          }
        #endif
        #if !QA && !INSTALLTEST
          let bridge = runtimeRoot.appendingPathComponent("Agents/launcher.mjs")
          if fm.fileExists(atPath:bridge.path),
            try launch(["list", "org.fil.editor.agents"]) != 0 {
            _ = try launch([
              "submit", "-l", "org.fil.editor.agents", "--",
              node.path, bridge.path,
            ])
          }
        #endif
        return
      } catch let err as Issue { throw err } catch {
        if pass == 0 && !submitted {
          submitted = true
          if try launch(["list", service]) != 0 {
            guard try launch(["submit","-l",service,"-o",logs+".log","-e",logs+".err","--"]+start) == 0 else {
              throw Issue(L("Der lokale Fil-Dienst ließ sich nicht starten.", "The local Fil service could not start."))
            }
          }
        }
        try await Task.sleep(nanoseconds: UInt64(min(pass + 1, 6)) * 50_000_000)
      }
    }
    throw Issue(
      L("Fil antwortet nicht auf Port \(port). Prüfe den lokalen Dienst unter \(evidence.path).", "No response on port \(port). Check the local service in \(evidence.path)."))
  }
}
final class NoRedirect: NSObject, URLSessionTaskDelegate {
  func urlSession(
    _ session: URLSession, task: URLSessionTask,
    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
    completionHandler: @escaping (URLRequest?) -> Void
  ) { completionHandler(nil) }
}
struct Issue: LocalizedError {
  let errorDescription: String?
  init(_ message: String) { errorDescription = message }
}
