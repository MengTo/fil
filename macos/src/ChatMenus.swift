import SwiftUI

extension ChatChoice {
  static func effortTitle(_ value:String)->String {
    switch value {
    case "": return L("Standard","Default")
    case "none":return L("Aus","None")
    case "low":return L("Niedrig","Low")
    case "medium":return L("Mittel","Medium")
    case "high":return L("Hoch","High")
    case "xhigh":return L("Sehr hoch","Extra high")
    default:return value.capitalized
    }
  }
}

struct ProviderMark:View {
  let client:PersonalClient
  var body:some View {
    Image(systemName:client == .google ? "sparkle" : client == .claude ? "sun.max.fill":"hexagon.fill")
      .foregroundStyle(client == .google ? Color.indigo : client == .claude ? Color.orange : Color.teal)
      .font(.system(size:13,weight:.semibold)).accessibilityHidden(true)
  }
}

struct ModelList:View {
  @ObservedObject var model:FilConversation
  var index:Int?=nil
  let finish:()->Void
  @State private var hovered:AgentChoice?
  @State private var query=""
  private var chosen:AgentChoice {index.flatMap{model.overrides[$0]} ?? model.mainChoice}
  private var focused:AgentChoice {hovered ?? chosen}
  private var focusedModel:ChatModel? {model.catalogs[focused.provider.id]?.first{$0.id==focused.choice.model}}
  private func select(_ next:AgentChoice, keepOpen:Bool=false){
    guard model.canChangeAccess else{return}
    if let index {model.overrides[index]=next}
    else {
      if next.provider != model.provider {model.context(model.owner?.web.url,change:next.provider)}
      model.choices[next.provider.id]=next.choice
    }
    if keepOpen {hovered=next} else {finish()}
  }
  private func entry(_ client:PersonalClient,_ item:ChatModel?)->some View {
    let saved=model.choices[client.id]
    let id=item?.id ?? ""
    let current=chosen.provider==client && chosen.choice.model==id
    let effort=current ? chosen.choice.effort : saved?.model==id ? saved?.effort ?? "" : item?.variants.isEmpty==false ? (item?.efforts.contains("medium")==true ? "medium":item?.efforts.first ?? "") : ""
    let option=AgentChoice(provider:client,choice:ChatChoice(model:id,effort:effort))
    let label=item?.label ?? client.shortName+" · "+L("Standard","Default")
    let hasLevels=item?.efforts.isEmpty==false
    let active=focused==option
    return HStack(spacing:0){
      Button {select(option,keepOpen:hasLevels)} label:{
        HStack(spacing:7) {
          ProviderMark(client:client).frame(width:17)
          Text(verbatim:label).lineLimit(1).truncationMode(.middle)
          if hasLevels {Text(ChatChoice.effortTitle(effort)).foregroundStyle(.secondary).font(.callout).fixedSize()}
          Spacer(minLength:0)
          if current {Image(systemName:"checkmark").font(.caption.bold())}
        }.frame(height:30).padding(.leading,7).padding(.trailing,4).contentShape(Rectangle())
      }.accessibilityAddTraits(current ? .isSelected:[]).help(label)
      if hasLevels {
        Button {hovered=option} label:{
          Image(systemName:"chevron.right").foregroundStyle(.secondary).font(.caption).frame(width:25,height:30).contentShape(Rectangle())
        }.accessibilityLabel(label+" · "+L("Denkstufe","Thinking effort"))
      }
    }.buttonStyle(.plain)
      .background(active ? Color.primary.opacity(0.085):.clear,in:RoundedRectangle(cornerRadius:7))
      .onHover{if $0 {hovered=option}}
      .onKeyPress(.rightArrow){hovered=option;return .handled}
  }
  private func group(_ provider:PersonalClient)->some View {
    let needle=query.trimmingCharacters(in:.whitespaces)
    let matches=needle.isEmpty || provider.name.localizedCaseInsensitiveContains(needle)
    let list=(model.catalogs[provider.id] ?? []).filter{matches || $0.label.localizedCaseInsensitiveContains(needle)}
    return VStack(alignment:.leading,spacing:1){
      if matches || !list.isEmpty {
        Text(provider.name).font(.caption.weight(.medium)).foregroundStyle(.secondary).padding(.horizontal,8).padding(.top,6)
        ForEach(list) {m in entry(provider,m)}
        if matches {entry(provider,nil)}
      }
    }
  }
  private var efforts:some View {
    VStack(alignment:.leading,spacing:3){
      Text(L("Denkstufe","Thinking effort")).font(.callout.weight(.semibold)).foregroundStyle(.secondary)
      Text(focusedModel?.label ?? focused.provider.shortName).lineLimit(2).font(.caption).foregroundStyle(.secondary).padding(.bottom,5)
      if let m=focusedModel,!m.efforts.isEmpty {
        ForEach((m.variants.isEmpty ? [""]:[])+m.efforts,id:\.self){value in
          let current=focused.choice.effort==value
          Button {select(AgentChoice(provider:focused.provider,choice:ChatChoice(model:m.id,effort:value)))} label:{
            HStack{
              Text(ChatChoice.effortTitle(value))
              Spacer()
              if current {Image(systemName:"checkmark").font(.caption.bold())}
            }.padding(.horizontal,7).frame(height:28).contentShape(Rectangle())
              .background(current ? Color.primary.opacity(0.08):Color.clear,in:RoundedRectangle(cornerRadius:6))
          }.buttonStyle(.plain).accessibilityAddTraits(current ? .isSelected:[])
        }
      } else {
        Text(L("Der Anbieter legt die Denkstufe fest.","The provider sets the effort.")).font(.callout).foregroundStyle(.secondary).fixedSize(horizontal:false,vertical:true)
      }
    }.frame(width:126,alignment:.leading)
  }
  var body:some View {
    VStack(spacing:9) {
      HStack {
        Text(L("Modell","Model")).font(.headline)
        TextField(L("Suchen","Search"),text:$query).textFieldStyle(.roundedBorder).onChange(of:query){_,_ in hovered=nil}
        if model.loadingModels {ProgressView().controlSize(.small)}
        else {
          Button{Task{await model.reloadModels(includeGoogle:true)}} label:{Image(systemName:"arrow.clockwise")}
            .buttonStyle(.borderless).accessibilityLabel(L("Modelle aktualisieren","Refresh models"))
        }
      }
      HStack(alignment:.top,spacing:10) {
        ScrollView{
          VStack(spacing:4) {
            ForEach([chosen.provider]+PersonalClient.allCases.filter{$0 != chosen.provider}) {p in group(p)}
            if !query.isEmpty && !PersonalClient.allCases.contains(where:{provider in
              provider.name.localizedCaseInsensitiveContains(query) || model.catalogs[provider.id]?.contains(where:{$0.label.localizedCaseInsensitiveContains(query)})==true
            }){Text(L("Keine Treffer","No matches")).foregroundStyle(.secondary)}
          }
        }.frame(width:277,height:298)
        Divider().frame(height:298)
        efforts
      }
      Divider()
      HStack {
        Image(systemName:"person.crop.circle.badge.checkmark")
        Text(index != nil ? L("Gilt nur für diesen Agenten.","For this agent only.") : L("Abo · Jeder Anbieter hat seinen eigenen Verlauf.","Subscription · Each provider has its own history."))
        Spacer()
        Button(L("Fertig","Done"),action:finish).buttonStyle(.borderless)
      }.font(.caption).foregroundStyle(.secondary)
    }.padding(13).frame(width:454).background(Color(nsColor:.windowBackgroundColor))
      .task {if model.catalogs["google"]==nil && model.provider != .google {await model.reloadModels(includeGoogle:true)}}
  }
}

struct ChatControls:View {
  @ObservedObject var model:FilConversation
  var body:some View {
    let label=model.mainChoice.label(model.models)
    let effort=ChatChoice.effortTitle(model.choice.effort)
    Button{model.showModels.toggle()} label:{
      HStack(spacing:4){
        ProviderMark(client:model.provider)
        Text(verbatim:label).fontWeight(.medium).truncationMode(.middle)
        if !model.choice.effort.isEmpty && model.current?.efforts.isEmpty==false {Text(effort).foregroundStyle(.secondary).fixedSize()}
        Image(systemName:"chevron.down").font(.caption2.weight(.bold)).foregroundStyle(.secondary)
      }.font(.callout).lineLimit(1).frame(height:28).contentShape(Rectangle())
    }.buttonStyle(.plain).help(label+" · "+effort)
      .accessibilityLabel(L("Modell und Denkstufe","Model and effort")).accessibilityValue(label+" · "+effort)
      .popover(isPresented:$model.showModels,arrowEdge:.bottom){ModelList(model:model){model.showModels=false}}
  }
}

struct AccessMenu: View {
  @ObservedObject var model:FilConversation
  var body:some View {
    VStack(alignment:.leading,spacing:4){
      Text(L("Zugriff in Fil","Fil permissions")).font(.headline).padding(.horizontal,8).padding(.bottom,3)
      ForEach(FilAccess.allCases,id:\.self){ mode in
        let on=model.access==mode
        Button{model.selectAccess(mode);model.showAccess=false} label:{
          HStack(spacing:9){
            Image(systemName:mode.icon).frame(width:17).foregroundStyle(on ? mode.tint:Color.secondary)
            VStack(alignment:.leading,spacing:2) {
              Text(mode.title).fontWeight(.medium)
              Text(mode.summary).foregroundStyle(.secondary).font(.callout).fixedSize(horizontal:false,vertical:true)
            }
            Spacer(minLength:0)
            if on{Image(systemName:"checkmark").foregroundStyle(mode.tint)}
          }.frame(maxWidth:.infinity,alignment:.leading).padding(8)
            .background(on ? mode.tint.opacity(0.10):Color.clear,in:RoundedRectangle(cornerRadius:8)).contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected:[])
      }
      if model.automatic {AutomaticOptions(model:model).padding(.horizontal,8)}
      Divider()
      Label(model.paidTools ? L("Abo-Chat · API-Werkzeuge aktiv","Subscription chat · Paid tools on") : L("Abo · Keine API-Kosten","Subscription · No API charges"),systemImage:"checkmark.shield").font(.callout).foregroundStyle(.secondary).padding(7)
    }.padding(10).frame(width:324).background(Color(nsColor:.windowBackgroundColor))
      .task{_=await model.readContext()}
  }
}

struct ChatAccessBar:View {
  @ObservedObject var model:FilConversation
  var body:some View {
    let name=model.automatic ? L("Auto","Auto"):model.access == .review ? L("Mit Freigabe","Ask first"):"Chat"
    Button{model.showAccess.toggle()} label:{
      HStack(spacing:4){
        Image(systemName:"checkmark.shield").foregroundStyle(model.access.tint)
        Text(name).font(.callout.weight(.medium))
        Image(systemName:"chevron.down").font(.caption2.weight(.bold)).foregroundStyle(.secondary)
      }.fixedSize().frame(height:28).contentShape(Rectangle())
    }.buttonStyle(.plain).accessibilityLabel(L("Zugriff","Access level")).accessibilityValue(model.access.title)
      .accessibilityIdentifier("chat.access").help(model.accessSummary)
      .popover(isPresented:$model.showAccess,arrowEdge:.bottom){AccessMenu(model:model)}
  }
}

struct AgentMenu:View {
  @ObservedObject var model:FilConversation
  @State private var picking:Int?
  var body:some View {
    VStack(alignment:.leading,spacing:10) {
      Text(L("Parallele Agenten","Parallel agents")).font(.headline)
      HStack(spacing:4){
        ForEach(1...6,id:\.self){n in
          Button{model.agentCount=n;model.overrides=model.overrides.filter{$0.key<n}} label:{
            Text(String(n)).fontWeight(.medium).frame(maxWidth:.infinity).frame(height:26)
              .background(n==model.agentCount ? Color.accentColor.opacity(0.2):Color.primary.opacity(0.06),in:RoundedRectangle(cornerRadius:6))
              .contentShape(Rectangle())
          }.buttonStyle(.plain).accessibilityAddTraits(n==model.agentCount ? .isSelected:[])
        }
      }
      if model.agentCount>1 {
        Picker(L("Arbeitsweise","Mode"),selection:$model.divideWork){
          Text(L("Varianten","Variants")).tag(false)
          Text(L("Aufteilen","Split task")).tag(true)
        }.pickerStyle(.segmented).labelsHidden()
        Text(model.agent ? (model.divideWork ? L("Ein Planungsauftrag verteilt die Arbeit. Jeder Agent erstellt ein eigenes SVG.","A planning request assigns a separate SVG to each agent.") : L("\(model.agentCount) neue SVGs nebeneinander. Das Original bleibt erhalten.","\(model.agentCount) new SVGs side by side. The original stays unchanged.")) : L("Vergleiche unabhängige Antworten im Chat.","Compare independent replies in the chat."))
          .font(.callout).fixedSize(horizontal:false,vertical:true)
        ForEach(0..<model.agentCount,id:\.self){index in
          HStack {
            Text("Agent \(index+1)").foregroundStyle(.secondary)
            Spacer()
            let chosen=model.overrides[index] ?? model.mainChoice
            Button{picking=index} label:{
              HStack {
                ProviderMark(client:chosen.provider)
                Text(chosen.label(model.catalogs[chosen.provider.id] ?? [])).lineLimit(1)
                Image(systemName:"chevron.down").font(.caption)
              }
            }.buttonStyle(.borderless)
              .popover(isPresented:Binding(get:{picking==index},set:{if !$0{picking=nil}}),arrowEdge:.leading) {
                ModelList(model:model,index:index){picking=nil}
              }
          }
        }
        if !model.overrides.isEmpty {Button(L("Hauptmodell für alle","Use main model for all")){model.overrides=[:]}.buttonStyle(.link)}
      }else{
        Text(L("Wähle mehrere Agenten für neue SVGs oder für Antworten im Modus „Nur Chat“.","Choose more agents for new SVGs, or for answers in Chat only.")).font(.callout).fixedSize(horizontal:false,vertical:true)
      }
      Divider()
      HStack{
        Text(model.agentCount>1 ? "\(model.agentCount+(model.divideWork ? 1:0)) "+L("Abo-Anfragen · einmalig","subscription requests · one run") : L("Ein Agent","One agent")).font(.callout).foregroundStyle(.secondary)
        Spacer()
        Button(L("Fertig","Done")){model.showAgents=false}
      }
    }.padding(14).frame(width:316).background(Color(nsColor:.windowBackgroundColor))
  }
}

struct AgentButton:View {
  @ObservedObject var model:FilConversation
  var body:some View {
    Button{model.showAgents.toggle()} label:{
      HStack(spacing:3) {
        Text("\(model.agentCount) " + (model.agentCount==1 ? "Agent" : L("Agenten","Agents"))).monospacedDigit().fixedSize()
        Image(systemName:"chevron.down").font(.caption2.weight(.bold))
      }.font(.callout.weight(.medium)).foregroundStyle(model.agentCount>1 ? Color.accentColor : Color.secondary)
        .padding(.horizontal,6).frame(height:25)
        .background(Color.primary.opacity(0.06),in:Capsule()).contentShape(Capsule())
    }.buttonStyle(.plain).accessibilityLabel(L("Parallele Agenten","Parallel agents")).accessibilityValue(String(model.agentCount))
      .help(L("Agenten und Varianten","Agents and variants"))
      .popover(isPresented:$model.showAgents,arrowEdge:.bottom){AgentMenu(model:model)}
  }
}
