import AppKit
import SwiftUI
import UniformTypeIdentifiers
import ImageIO

struct ChatReference {
  let name:String
  var text:String?
  var png:Data?

  static func read(_ url:URL) throws -> Self {
    let bad=Issue(L("Wähle eine lokale Textdatei bis 12 KB oder ein PNG/JPEG bis 8 MB.","Choose local text up to 12 KB or a PNG/JPEG up to 8 MB."))
    guard url.isFileURL else{throw bad}
    let scoped=url.startAccessingSecurityScopedResource()
    defer {if scoped{url.stopAccessingSecurityScopedResource()}}
    let info=try url.resourceValues(forKeys:[.fileSizeKey,.isRegularFileKey,.isSymbolicLinkKey])
    guard info.isRegularFile==true,info.isSymbolicLink != true,let size=info.fileSize,size>0,size<=8_000_000 else{throw bad}
    let ext=url.pathExtension.lowercased()
    if ["txt","md","json","csv","css","js","ts","swift","html"].contains(ext),size<=12000 {
      let text=try String(contentsOf:url,encoding:.utf8)
      guard text.utf8.count<=12000,!text.contains("\0") else{throw bad}
      return Self(name:url.lastPathComponent,text:text)
    }
    guard ["png","jpg","jpeg"].contains(ext),
          let input=CGImageSourceCreateWithURL(url as CFURL,nil),
          let kind=CGImageSourceGetType(input),["public.png","public.jpeg"].contains(kind as String),
          let image=CGImageSourceCreateThumbnailAtIndex(input,0,[
            kCGImageSourceThumbnailMaxPixelSize:1600,kCGImageSourceCreateThumbnailFromImageAlways:true,
            kCGImageSourceCreateThumbnailWithTransform:true] as CFDictionary),
          let png=NSBitmapImageRep(cgImage:image).representation(using:.png,properties:[:]) else{throw bad}
    return Self(name:url.lastPathComponent,png:png)
  }
}

struct AgentChoice:Equatable {
  let provider:PersonalClient
  let choice:ChatChoice
  func label(_ catalog:[ChatModel])->String {
    catalog.first(where:{$0.id==choice.model})?.label ?? (choice.model.isEmpty ? provider.shortName : choice.model)
  }
}

extension PersonalClient {
  var shortName:String {String(name.split(separator:"·")[0]).trimmingCharacters(in:.whitespaces)}
}
struct WorkTrace:Identifiable {
  let id=UUID()
  let started=Date()
  var steps=[String]()
  var agents=[Worker]()
  var ended:Date?
  struct Worker:Identifiable {
    let id:Int
    let model:String
    var assignment:String
    var state:String
    var answer=""
    var finished=false
    var failed=false
  }
  var last:String {steps.last ?? ""}
  mutating func record(_ title:String) {
    guard !title.isEmpty,title != last else{return}
    steps.append(title)
  }
  func duration(_ date:Date)->String {
    let seconds=max(0,Int((ended ?? date).timeIntervalSince(started)))
    return String(format:"%d:%02d",seconds/60,seconds%60)
  }
}

@MainActor extension FilConversation {
  var mainChoice:AgentChoice {AgentChoice(provider:provider,choice:choice)}
  func attach(_ url:URL) {
    guard canChangeAccess else{return}
    do {
      let file=try ChatReference.read(url)
      if file.png != nil && provider != .codex {
        error=L("Für Bildreferenzen zuerst Codex wählen. Textdateien funktionieren mit allen Modellen.","Choose Codex first for image references. All models accept text files.")
        return
      }
      attachment=file;error=""
    } catch {self.error=error.localizedDescription}
  }
  func chooseFile(){
    guard let window=owner?.window,canChangeAccess else{return}
    let picker=NSOpenPanel()
    picker.allowedContentTypes=[.plainText,.sourceCode,.json,.commaSeparatedText,.html,.png,.jpeg,UTType(filenameExtension:"md") ?? .plainText]
    picker.canChooseDirectories=false;picker.allowsMultipleSelection=false
    picker.beginSheetModal(for:window){[weak self] result in
      if result == .OK,let url=picker.url{self?.attach(url)}
    }
  }
  func beginWork(_ title:String,owner:UUID?=nil) {
    work=WorkTrace()
    workLine=owner
    step(title)
  }
  func step(_ title:String){
    guard work.ended==nil,work.last != title else{return}
    work.record(title)
    reflectWork()
  }
  func reflectWork(){
    guard let w=owner,w.verified,Local.editor(w.web.url),agent else{return}
    let text=work.ended==nil && (busy || executing) ? work.last+" · "+targetLabel : ""
    let hash=w.web.url?.fragment.map{"#"+$0} ?? ""
    w.web.callAsyncJavaScript("window.dispatchEvent(new CustomEvent('fil:activity',{detail:{label,hash}}));",arguments:["label":text,"hash":hash],in:nil,in:.page,completionHandler:nil)
  }
  func endWork(_ final:String?=nil){
    guard work.ended==nil else{return}
    if let final{work.record(final)}
    else if !error.isEmpty {work.record(L("Fehler","Failed"))}
    else if pending != nil {work.record(L("Freigabe ausstehend","Awaiting review"))}
    else {work.record(L("Abgeschlossen","Finished"))}
    work.ended=Date()
    if let id=workLine,let i=lines.firstIndex(where:{$0.id==id}){lines[i].trace=work}
    reflectWork()
  }
  func clientJob(_ client:PersonalClient,index:Int?=nil,png:Data?=nil)->ClientRequest {
    let run=work.id
    return ClientRequest(attachment:png){[weak self] event in
      Task { @MainActor in
        guard let self, self.work.id==run,self.work.ended==nil else{return}
        let state:String
        switch event {
        case .checking:state=L("Abo prüfen","Checking subscription")
        case .waiting:state=L("Warte auf ","Waiting for ")+client.shortName
        case .receiving:state=client.shortName+L(" sendet Daten"," is sending data")
        }
        if let index {
          if self.work.agents.indices.contains(index),!self.work.agents[index].finished {self.work.agents[index].state=state}
        }else{self.step(state)}
      }
    }
  }
}

// The receipt is kept on the requesting message. No model scratchpad or
// credential-bearing tool output is rendered by the activity view.
struct WorkStatus:View {
  let trace:WorkTrace
  @State private var expanded=false
  var body:some View {
    let live=trace.ended==nil
    VStack(alignment:.leading,spacing:6) {
      Button {expanded.toggle()} label:{
        HStack(spacing:6){
          if live {ProgressView().controlSize(.small)}
          else {Image(systemName:"list.bullet")}
          Text(live ? trace.last : L("Ablauf","Activity")+" · \(trace.steps.count)").fontWeight(.medium).lineLimit(2)
          Spacer(minLength:0)
          if live {TimelineView(.periodic(from:trace.started,by:1)){ctx in Text(trace.duration(ctx.date)).monospacedDigit()}}
          else {Text(trace.duration(Date())).monospacedDigit()}
          Image(systemName:expanded ? "chevron.up":"chevron.down").font(.caption2)
        }.contentShape(Rectangle())
      }.buttonStyle(.plain)
      if expanded || (live && !trace.agents.isEmpty) {
        ScrollView {
          VStack(alignment:.leading,spacing:7){
            if expanded {
              ForEach(Array(trace.steps.enumerated()),id:\.offset){ step in
                HStack {Text(String(step.offset+1)).monospacedDigit().foregroundStyle(.secondary);Text(verbatim:step.element)}
              }
            }
            ForEach(trace.agents) { worker in
              HStack(alignment:.top,spacing:7){
                Image(systemName:worker.failed ? "exclamationmark.triangle":worker.finished ? "checkmark.circle.fill":"circle.dotted")
                  .foregroundStyle(worker.failed ? Color.orange : worker.finished ? Color.teal : Color.secondary)
                VStack(alignment:.leading,spacing:2) {
                  Text("\(worker.id+1) · "+worker.model).fontWeight(.medium).lineLimit(1)
                  Text(verbatim:worker.state).foregroundStyle(.secondary)
                  if expanded {
                    Text(verbatim:worker.assignment)
                    if !worker.answer.isEmpty{Text(verbatim:worker.answer).textSelection(.enabled)}
                  }
                }
              }
            }
          }.frame(maxWidth:.infinity,alignment:.leading).padding(.vertical,4)
        }.frame(maxHeight:live ? 155:220)
      }
    }.font(.callout).padding(live ? 9:2)
      .background(live ? Color.primary.opacity(0.045):Color.clear,in:RoundedRectangle(cornerRadius:12))
  }
}

@MainActor extension FilConversation {
  // A plan can propose only text or one new SVG. A worker cannot click a
  // control, approve a charge, delete, or change the shared selection.
  func team(_ job:ClientRequest, prompt:String, instructions:String, scope:String, attached:Data?) async {
    let count=agentCount
    let split=divideWork
    let picks=(0..<count).map{overrides[$0] ?? mainChoice}
    let catalogs=picks.map{self.catalogs[$0.provider.id] ?? []}
    let run=work.id
    defer {
      if work.id==run {
        workers=[]
        if request===job {request=nil; busy=false}
        endWork()
      }
    }
    do {
      guard (2...6).contains(count), !hasMarks,markedImage==nil else{throw Issue(L("Zum Vergleichen die Markierung entfernen.","Clear marks to compare variants."))}
      guard attached==nil || picks.allSatisfy({$0.provider == .codex}) else{throw Issue(L("Bildreferenzen erfordern Codex für alle Agenten.","Image references require Codex for every agent."))}
      for (i,p) in picks.enumerated(){_=try p.choice.arguments(p.provider,catalog:catalogs[i])}
      let assignments:[String]
      if split {
        let client=provider, pick=choice, list=models
        step(L("Teilaufgaben planen","Planning subtasks"))
        let plan="Divide the following task into \(count) different independent parts. Each part should be a complete \(agent ? "original standalone SVG for the same canvas" : "answer to one aspect"). Do not use tools. Return only a JSON array with \(count) short strings in the user's language. No markdown.\n"+prompt
        let text=try await Task.detached {try job.send(client,plan,choice:pick,catalog:list)}.value
        guard request===job else{return}
        guard let tasks=try? JSONDecoder().decode([String].self,from:Data(text.utf8)),tasks.count==count,
              tasks.allSatisfy({!$0.isEmpty && $0.count<=400}), Set(tasks).count==count else {
          throw Issue(L("Kein gültiger Aufgabenplan. Erneut versuchen oder Varianten wählen.","No valid task plan. Retry or choose variants."))
        }
        assignments=tasks
      }else{
        assignments=(1...count).map{L("Variante ","Variant ")+String($0)}
      }
      work.agents=picks.enumerated().map { i,p in WorkTrace.Worker(id:i,model:p.label(catalogs[i]),assignment:assignments[i],state:L("Startet","Starting")) }
      let jobs=picks.enumerated().map{clientJob($0.element.provider,index:$0.offset,png:attached)}
      workers=jobs
      let format=agent ? """
      For this parallel run the only allowed operation is create_vector. Return one complete new SVG plan with original paths. Never edit the original, run other tools or request paid actions. For an incompatible request return a short explanation in plain text.
      """ : "Return one plain text answer. No tools."
      var drafts=Array<[String:Any]?>(repeating:nil,count:count)
      var received=0
      step("\(count) "+L("Agenten gestartet","agents started"))
      await withTaskGroup(of:(Int,Result<String,Error>).self) { group in
        for (i,p) in picks.enumerated(){
          let direction=split ? "Complete this part only: "+assignments[i] : "Make a distinctive independent alternative \(i+1) of \(count)."
          let message=instructions+"\n"+format+"\n"+direction+"\n"+prompt
          group.addTask {
            (i,Result {try jobs[i].send(p.provider,message,choice:p.choice,catalog:catalogs[i])})
          }
        }
        for await (i,result) in group {
          guard request===job,run==work.id else{group.cancelAll();continue}
          received+=1
          work.agents[i].finished=true
          switch result {
          case .success(let answer):
            if !agent {
              work.agents[i].answer=answer
              work.agents[i].state=L("Geantwortet","Answered")
            }else if let plan=FilProposal.parse(answer,scope:scope,names:["create_vector"]),
                     let name=plan.args["name"] as? String,!name.isEmpty,
                     let paths=plan.args["paths"] as? [[String:Any]],(1...64).contains(paths.count){
              drafts[i]=plan.args
              work.agents[i].answer=String(name.prefix(90))+" · \(paths.count) "+L("Pfade","paths")
              work.agents[i].state=L("SVG-Entwurf erhalten","SVG draft received")
            }else{
              work.agents[i].failed=true
              work.agents[i].state=L("Kein SVG-Entwurf","No SVG draft")
            }
          case .failure(let issue):
            work.agents[i].failed=true
            work.agents[i].state=issue.localizedDescription
          }
          step("\(received) / \(count) "+L("Agenten fertig","agents finished"))
        }
      }
      guard request===job,run==work.id else{return}
      if !agent {
        let replies=work.agents.filter{!$0.failed}.map{"\($0.id+1) · \($0.model)\n"+$0.answer}
        if replies.isEmpty {throw Issue(L("Keine Antworten. Prüfe den Ablauf.","No replies. Check activity."))}
        lines.append(FilChatLine(mine:false,text:replies.joined(separator:"\n\n")))
        if replies.count != count {error=L("Einzelne Agenten fehlgeschlagen.","Some agents failed.")}
      }else{
        guard drafts.compactMap({$0}).count==count else {
          throw Issue(L("Entwürfe unvollständig. Nichts eingefügt. Prüfe den Ablauf.","Incomplete drafts. Nothing inserted. Check activity."))
        }
        var args:[String:Any]=["variants":drafts.compactMap{$0}]
        if let folder=drafts[0]?["new_project"] as? String,!folder.isEmpty{args["new_project"]=folder}
        let proposal=FilProposal(name:"place_variants",args:args,scope:scope)
        request=nil;busy=false
        proposedText=sendingText
        pending=proposal
        if automatic {await self.run(proposal)}
      }
      agentCount=1
      overrides=[:]
      sendingText=""
    } catch {
      guard request===job else{return}
      self.error=error.localizedDescription
      if draft.isEmpty {draft=sendingText}
    }
  }
}
