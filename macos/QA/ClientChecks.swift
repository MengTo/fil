// Compile with PersonalClients.swift, Language.swift and ChatAccess.swift. No network.
// Temporary client fixtures implement the command-line contract.
import Foundation
enum Local {
  static let home = FileManager.default.temporaryDirectory.appendingPathComponent("FilTests-" + UUID().uuidString)
}
struct Issue: LocalizedError {
  let errorDescription: String?
  init(_ m: String) {errorDescription=m}
}
final class Events: @unchecked Sendable {
  private let lock = NSLock()
  private var seen = [ClientRequest.Event]()
  func add(_ value:ClientRequest.Event) {
    lock.lock(); defer {lock.unlock()}
    seen.append(value)
  }
  func verify() {
    lock.lock(); defer {lock.unlock()}
    precondition(seen == [.checking, .waiting, .receiving])
  }
}

@main struct ClientChecks {
 static func main() throws {
  let canvas = UUID().uuidString
  let scope = "workspace|canvas|" + canvas + "||#canvas/" + canvas
  func proposal(_ name:String,_ args:[String:Any]=[:]) -> FilProposal {
    FilProposal(name:name,args:args,scope:scope)
  }
  precondition(FilAccess.allCases.map(\.rawValue) == ["chat","review","automatic"])
  precondition(proposal("get_canvas",["canvas_id":canvas]).canRunAutomatically)
  precondition(!proposal("get_canvas",["canvas_id":UUID().uuidString]).canRunAutomatically)
  precondition(!proposal("get_canvas").canRunAutomatically)
  for name in ["delete_canvas","use_control","generate","edit_image","unknown"] {
    precondition(!proposal(name).canRunAutomatically)
  }
  precondition(proposal("create_vector").canRunAutomatically)
  precondition(proposal("edit_current_image").eligibleForAuto)
  let fm=FileManager.default, root=Local.home, bin=root.appendingPathComponent(".local/bin")
  try fm.createDirectory(at:bin,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
  defer {try? fm.removeItem(at:root)}
  let fixture = #"""
#!/bin/bash
set -eu
[ -z "${OPENAI_API_KEY-}${ANTHROPIC_API_KEY-}${GEMINI_API_KEY-}" ] || exit 17
if [[ "$1" == auth || "$1" == login ]];then
 if [[ -e "$HOME/offline" ]];then exit 1;fi
 case "${0##*/}" in
 codex) echo 'Logged in using ChatGPT';;
 claude) echo '{"loggedIn":true,"apiProvider":"firstParty","authMethod":"claude.ai","subscriptionType":"max"}';;
 agy) echo OK;;
 esac
 exit 0
fi
echo begin >> "$HOME/start"
if [[ -f "$HOME/long" ]];then exec /bin/sleep 8;fi
/usr/bin/grep -q -F 'sample message' || exit 27
case "${0##*/}" in
 codex) echo 'local reply';;
 claude) echo '{"is_error":false,"result":"local reply"}';;
 agy) echo '{"event":"result","result":{"response":"local reply","status":"OK"}}';;
esac
"""#
  for command in ["codex","claude","agy"] {
    let url = bin.appendingPathComponent(command)
    try fixture.write(to:url,atomically:true,encoding:.utf8)
    try fm.setAttributes([.posixPermissions:0o700],ofItemAtPath:url.path)
  }
  for client in PersonalClient.allCases {
    guard client.executable?.deletingLastPathComponent().standardizedFileURL.path == bin.standardizedFileURL.path else {fatalError("Mock missing")}
  }
  let google=ChatModel.google("gemini-demo-high\tGemini Demo (High)\ngemini-demo-low\tGemini Demo (Low)\ngemini-demo-low\tGemini Demo (Low)")
  precondition(google.count==1 && google[0].efforts==["low","high"])
  let g=try ChatChoice(model:"gemini-demo",effort:"high").arguments(.google,catalog:google)
  precondition(g.suffix(2)==["--model","gemini-demo-high"])
  let catalog=ChatModel.codex(Data(#"{"models":[{"slug":"demo","visibility":"list","supported_reasoning_levels":[{"effort":"medium"}]},{"slug":"hidden","visibility":"hide"}]}"#.utf8))
  precondition(catalog.count==1)
  let c=try ChatChoice(model:"demo",effort:"medium").arguments(.codex,catalog:catalog)
  precondition(c.suffix(5)==["--model","demo","--effort","medium","-"])
  let a=try ChatChoice(model:"opus",effort:"low").arguments(.claude,catalog:ChatModel.claude)
  precondition(a.suffix(4)==["--model","opus","--effort","low"])
  for bad in [ChatChoice(model:"demo",effort:"max"),ChatChoice(model:"--override"),ChatChoice(model:"hidden")] {
    do { _=try bad.arguments(.codex,catalog:catalog);fatalError("Invalid choice accepted") } catch is Issue {}
  }
  do { _=try ClientRequest.generatedPNG(#"{"type":"thread.started","thread_id":"../outside"}"#,root:root);fatalError("Bad image source") } catch is Issue {}
  print("PASS per-model effort, hidden models, invalid arguments and image origin")
  let noLogin=root.appendingPathComponent("offline"), started=root.appendingPathComponent("start")
  try Data().write(to:noLogin)
  for client in PersonalClient.allCases {
    do { _ = try ClientRequest().send(client,"sample message");fatalError("Missing login accepted") }
    catch let e as Issue { precondition(e.localizedDescription.contains("⌘3")) }
    precondition(!fm.fileExists(atPath:started.path))
  }
  try fm.removeItem(at:noLogin)
  for client in PersonalClient.allCases {
    let result=try ClientRequest().send(client,"sample message")
    precondition(result=="local reply")
    do { _=try client.input(String(repeating:"A",count:60001));fatalError("Oversized input") } catch is Issue {}
  }
  DispatchQueue.concurrentPerform(iterations:3) { i in
    let events=Events()
    let job=ClientRequest(activity:{events.add($0)})
    let answer=try? job.send(PersonalClient.allCases[i], "sample message")
    precondition(answer=="local reply")
    events.verify()
  }
  print("PASS concurrent clients with independent sign-in, wait and response events")
  try fm.removeItem(at:started)
  print("PASS local responses and missing logins on all three clients, oversize guard and isolated environment")
  try Data().write(to:root.appendingPathComponent("long"))
  let req=ClientRequest(), t=Date()
  DispatchQueue.global().async {
    for _ in 0..<120 {
      if FileManager.default.fileExists(atPath:started.path) {req.cancel();return}
      Thread.sleep(forTimeInterval:0.01)
    }
  }
  do{_=try req.send(.codex,"sample message");fatalError("Sent after cancellation")}catch is Issue{}
  precondition(Date().timeIntervalSince(t)<5)
  print("PASS cancelled running process")
 }
}
