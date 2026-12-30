import Foundation

// Local, single-user front end to the original clients. No shared endpoint,
// environment credentials, provider tokens, project files or shell commands.
enum PersonalClient: String, CaseIterable, Identifiable {
  case codex, claude, google
  var id: String { rawValue }
  var name: String {
    switch self {
    case .codex: return "ChatGPT · Codex"
    case .claude: return "Claude · Claude Code"
    case .google: return "Gemini · Antigravity"
    }
  }
  var executable: URL? {
    let folders = [Local.home.appendingPathComponent(".local/bin").path, "/opt/homebrew/bin", "/usr/local/bin"]
    let bin: String
    switch self { case .codex: bin = "codex"; case .claude: bin = "claude"; case .google: bin = "agy" }
    for dir in folders {
      let url = URL(fileURLWithPath: dir).appendingPathComponent(bin)
      if FileManager.default.isExecutableFile(atPath: url.path) { return url }
    }
    return nil
  }
  var check: [String] {
    switch self {
    case .codex: return ["login","status"]
    case .claude: return ["auth","status","--json"]
    case .google: return ["login","--status"]
    }
  }
  var flags: [String] {
    switch self {
    case .codex:
      return ["exec","--ignore-user-config","--ignore-rules","--ephemeral","--sandbox","read-only",
        "--skip-git-repo-check","-c","forced_login_method=\"chatgpt\"","-c","features.shell_tool=false",
        "-c","web_search=\"disabled\"","-"]
    case .claude:
      return ["-p","--permission-mode","plan","--tools","","--strict-mcp-config",
              "--no-session-persistence","--disable-slash-commands","--output-format","json"]
    case .google:
      return ["--mode","plan","--sandbox","--no-server","--disable-slash-commands",
        "--settings",#"{"useG1Credits":false,"permissions":{"deny":["read_file(*)","write_file(*)","command(*)","mcp(*)","read_url(*)","execute_url(*)","unsandboxed(*)"]}}"#,
        "--print-timeout","90s","--input-format","stream-json","--output-format","stream-json"]
    }
  }
  func accepts(_ response: Data, _ code: Int32) -> Bool {
    if code != 0 { return false }
    switch self {
    case .codex: return String(decoding: response,as:UTF8.self).contains("using ChatGPT")
    case .claude:
      let info = try? JSONSerialization.jsonObject(with: response) as? [String:Any]
      return info?["loggedIn"] as? Bool == true && info?["apiProvider"] as? String == "firstParty"
        && info?["authMethod"] as? String == "claude.ai" && info?["subscriptionType"] as? String == "max"
    case .google: return true
    }
  }
  func input(_ prompt: String) throws -> Data {
    guard !prompt.isEmpty, prompt.utf8.count <= 60000 else {
      throw Issue(L("Nachricht zu lang. Bitte kürzen.", "Please shorten your message."))
    }
    if self == .google {
      return try JSONSerialization.data(withJSONObject: ["event":"user", "message":["content":prompt]]) + Data([10])
    }
    return Data((prompt+"\n").utf8)
  }
  func answer(_ data: Data) -> String? {
    switch self {
    case .codex: return String(data: data, encoding: .utf8)
    case .claude:
      guard let result = try? JSONSerialization.jsonObject(with: data) as? [String:Any],
            result["is_error"] as? Bool == false else { return nil }
      return result["result"] as? String
    case .google:
      for row in data.split(separator:10).reversed() {
        guard let event = try? JSONSerialization.jsonObject(with: row) as? [String:Any],
              event["event"] as? String == "result", let result = event["result"] as? [String:Any],
              result["status"] as? String != "ERROR" else { continue }
        return result["response"] as? String
      }
      return nil
    }
  }
}

// Each request runs from a private empty directory. Keep only the answer in memory.
final class ClientRequest: @unchecked Sendable {
  // Events carry only the transport state. Never forward output chunks,
  // authentication details, command lines or private reasoning to the UI.
  enum Event {case checking,waiting,receiving}
  private let activity: @Sendable (Event)->Void
  private let attachment:Data?
  init(attachment:Data?=nil, activity:@escaping @Sendable (Event)->Void = {_ in}) {
    self.attachment=attachment
    self.activity=activity
  }
  private let lock = NSLock()
  private var running: Process?
  private var stopped = false
  func cancel() {
    lock.lock()
    stopped = true
    let child = running
    lock.unlock()
    if let child, child.isRunning { child.terminate() }
  }
  func send(_ client: PersonalClient, _ message: String, choice:ChatChoice = ChatChoice(), catalog:[ChatModel] = []) throws -> String {
    try run(client,message,choice:choice,catalog:catalog)
  }
  func googleModels() throws -> [ChatModel] {
    ChatModel.google(try run(.google,nil,choice:ChatChoice(),catalog:[]))
  }
  func image(_ prompt:String, choice:ChatChoice, catalog:[ChatModel], source:Data?=nil) throws -> Data {
    let instructions="Use the built-in image_generation tool once. No other tools or file access. "+(source == nil ? "Generate this image: " : "Edit the attached original image. Preserve unrelated details and framing. ")+prompt
    let events=try run(.codex,instructions,choice:choice,catalog:catalog,image:true,source:source)
    return try Self.generatedPNG(events,root:Local.home.appendingPathComponent(".codex/generated_images"))
  }
  static func generatedPNG(_ events:String,root:URL) throws -> Data {
    let rows=events.split(separator:"\n").compactMap{try? JSONSerialization.jsonObject(with:Data($0.utf8)) as? [String:Any]}
    let failure=Issue(L("Kein Bild vom Codex-Abo erhalten. Kein API-Wechsel.","No image returned by Codex. No API fallback."))
    guard let first=rows.first(where:{$0["type"] as? String=="thread.started"}),
          let id=first["thread_id"] as? String,UUID(uuidString:id) != nil,
          rows.contains(where:{ ($0["item"] as? [String:Any])?["tool"] as? String=="image_generation" && $0["type"] as? String=="item.completed" }) else{throw failure}
    let dir=root.appendingPathComponent(id)
    guard dir.resolvingSymlinksInPath().path==dir.standardizedFileURL.path,
          let files=try? FileManager.default.contentsOfDirectory(at:dir,includingPropertiesForKeys:[.fileSizeKey]).filter({$0.pathExtension=="png"}),
          files.count==1,let url=files.first, url.resolvingSymlinksInPath()==url,
          let info=try? url.resourceValues(forKeys:[.fileSizeKey,.isRegularFileKey]),info.isRegularFile==true,
          (info.fileSize ?? Int.max)<=16*1024*1024 else {throw failure}
    let bytes=try Data(contentsOf:url)
    guard bytes.starts(with:[137,80,78,71,13,10,26,10]) else{throw failure}
    return bytes
  }
  private func run(_ client: PersonalClient, _ message:String?, choice:ChatChoice, catalog:[ChatModel], image:Bool=false, source:Data?=nil) throws -> String {
    guard let url = client.executable else {
      throw Issue(L("Das Programm fehlt. Öffne KI-Programme mit ⌘3.", "Client missing. Open AI Apps with ⌘3."))
    }
    let dir = FileManager.default.temporaryDirectory.appendingPathComponent("FilChat-"+UUID().uuidString)
    try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
    defer { try? FileManager.default.removeItem(at:dir) }
    func perform(_ args:[String], _ input:Data?, _ timeout:Int) throws -> (Data,Int32) {
      let task=Process(), stdout=Pipe(), stdin=Pipe()
      task.executableURL=url
      task.currentDirectoryURL=dir
      task.environment=["HOME":Local.home.path, "USER":NSUserName(), "LOGNAME":NSUserName(), "LANG":"en_US.UTF-8",
                        "TMPDIR":FileManager.default.temporaryDirectory.path,
                        "PATH":Local.home.path+"/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"]
      task.arguments=args
      task.standardOutput=stdout
      task.standardError=input == nil ? stdout : FileHandle.nullDevice
      task.standardInput=input == nil ? FileHandle.nullDevice : stdin
      lock.lock()
      if stopped { lock.unlock(); throw CancellationError() }
      do { try task.run() } catch {lock.unlock(); throw error}
      running=task
      lock.unlock()
      let expiration=DispatchWorkItem { [weak self,weak task] in
        if let task,task.isRunning {self?.cancel()}
      }
      DispatchQueue.global().asyncAfter(deadline:.now()+Double(timeout),execute:expiration)
      defer {
        expiration.cancel()
        lock.lock();running=nil;lock.unlock()
        if task.isRunning {task.terminate()}
      }
      if let input {
        defer {try? stdin.fileHandleForWriting.close()}
        try stdin.fileHandleForWriting.write(contentsOf: input)
      }
      if input != nil {activity(.waiting)}
      var data=Data()
      while let read = try stdout.fileHandleForReading.read(upToCount:65536), !read.isEmpty {
        guard data.count+read.count<=4_194_304 else { throw Issue(L("Antwort zu groß.", "Response too large.")) }
        if input != nil && data.isEmpty {activity(.receiving)}
        data.append(read)
      }
      task.waitUntilExit()
      lock.lock(); let cancelled=stopped; lock.unlock()
      if cancelled { throw Issue(L("Chat gestoppt oder Zeitlimit erreicht.", "Chat stopped or timed out.")) }
      return (data,task.terminationStatus)
    }
    guard attachment==nil || client == .codex else{throw Issue(L("Bildreferenzen benötigen Codex.","Image references require Codex."))}
    activity(.checking)
    let (state,code) = try perform(client.check,nil,15)
    guard client.accepts(state,code) else {
      throw Issue(L("Bitte zuerst in ⌘3 mit dem Abo anmelden.", "Sign in with your subscription in ⌘3 first."))
    }
    guard let message else {
      let (data,status)=try perform(["models"],nil,15)
      return status==0 ? String(decoding:data,as:UTF8.self) : ""
    }
    var args=try choice.arguments(client,catalog:catalog)
    if client == .codex {
      if let source = source ?? attachment {
        let path=dir.appendingPathComponent("source.png")
        try source.write(to:path)
        args.insert(contentsOf:["--image",path.path],at:args.count-1)
      }
      args.insert(contentsOf:image ? ["--json"] : ["-c","features.image_generation=false"],at:args.count-1)
    }
    let (out,exit) = try perform(args,client.input(message),image ? 240 : 105)
    if image,exit==0 {return String(decoding:out,as:UTF8.self)}
    guard exit==0, let text=client.answer(out)?.trimmingCharacters(in:.whitespacesAndNewlines),
          !text.isEmpty else {
      throw Issue(L("Keine Antwort. Prüfe Anmeldung und Kontingent in ⌘3. Kein API-Wechsel.", "No reply. Check sign-in and allowance in ⌘3. No API fallback."))
    }
    return text
  }
}

struct ChatModel: Identifiable, Equatable, Codable {
  let id:String
  let label:String
  let efforts:[String]
  var variants:[String:String] = [:]
  static let levels=["none","minimal","low","medium","high","xhigh","max","ultra"]
  static func codex(_ data:Data) -> [ChatModel] {
    guard let items=(try? JSONSerialization.jsonObject(with:data) as? [String:Any])?["models"] as? [[String:Any]] else{return []}
    return items.compactMap { item in
      guard item["visibility"] as? String == "list", let id=item["slug"] as? String, valid(id) else{return nil}
      let options=(item["supported_reasoning_levels"] as? [[String:Any]])?.compactMap{$0["effort"] as? String} ?? []
      return ChatModel(id:id,label:item["display_name"] as? String ?? id,efforts:levels.filter(options.contains))
    }
  }
  static func valid(_ value:String)->Bool {
    value.range(of:"^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}$",options:.regularExpression) != nil
  }
  static func google(_ text:String)->[ChatModel] {
    var rows=[ChatModel]()
    for row in text.split(separator:"\n") {
      let fields=row.split(separator:"\t")
      guard fields.count==2 else{continue}
      let id=String(fields[0]), label=String(fields[1])
      guard valid(id),id.hasPrefix("gemini-") else{continue}
      if let e=levels.first(where:{id.hasSuffix("-"+$0) && label.lowercased().hasSuffix("("+$0+")")}) {
        let base=String(id.dropLast(e.count+1))
        if let i=rows.firstIndex(where:{$0.id==base}) {rows[i].variants[e]=id}
        else { rows.append(ChatModel(id:base,label:String(label.dropLast(e.count+3)),efforts:[],variants:[e:id])) }
      } else if !rows.contains(where:{$0.id==id}) {rows.append(ChatModel(id:id,label:label,efforts:[]))}
    }
    return rows.map { m in ChatModel(id:m.id,label:m.label,efforts:levels.filter{m.variants[$0] != nil},variants:m.variants) }
  }
  static let claude=[ChatModel(id:"opus",label:"Opus",efforts:["low","medium","high","xhigh","max"]),
                     ChatModel(id:"sonnet",label:"Sonnet",efforts:["low","medium","high"]),
                     ChatModel(id:"haiku",label:"Haiku",efforts:[])]
}

struct ChatChoice: Codable, Equatable {
  var model=""
  var effort=""
  func arguments(_ client:PersonalClient, catalog:[ChatModel]) throws -> [String] {
    var args=client.flags
    if model.isEmpty && effort.isEmpty {return args}
    guard let selected=catalog.first(where:{$0.id==model}),ChatModel.valid(model),
          effort.isEmpty ? selected.variants.isEmpty : selected.efforts.contains(effort) else {
      throw Issue(L("Modell oder Denkstufe nicht verfügbar. Bitte neu auswählen.","Model or effort unavailable. Reselect it."))
    }
    let id=selected.variants[effort] ?? model
    guard ChatModel.valid(id) else{throw Issue("Invalid model")}
    if client == .codex {args.removeLast()}
    args += ["--model",id]
    if !effort.isEmpty && selected.variants.isEmpty {args += ["--effort",effort]}
    if client == .codex {args.append("-")}
    return args
  }
}
