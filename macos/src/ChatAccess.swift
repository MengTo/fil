import Foundation
import SwiftUI

enum FilAccess: String, CaseIterable {
  case chat, review, automatic

  static var stored: Self {
    let store = UserDefaults.standard
    if let key = store.string(forKey: "chat.access") { return Self(rawValue:key) ?? .review }
    return store.bool(forKey:"chat.autoDesign") ? .automatic : .review
  }

  var title: String {
    switch self {
    case .chat: return L("Nur Chat", "Chat only")
    case .review: return L("Mit Freigabe", "Ask first")
    case .automatic: return L("Automatisch", "Automatic")
    }
  }

  var summary: String {
    switch self {
    case .chat: return L("Antwortet ohne Zugriff auf Fil-Werkzeuge.", "Answers without using Fil tools.")
    case .review: return L("Du bestätigst jede Aktion vor der Ausführung.", "You approve each action before it runs.")
    case .automatic: return L("Bearbeitet direkt nach deinen Zugriffseinstellungen.", "Edits directly using your permissions.")
    }
  }

  var detail: String {
    switch self {
    case .chat: return L("Sendet den Chat und angehängten Text. Ändert dein Projekt nicht.", "Sends chat and attached text. Leaves your project unchanged.")
    case .review: return L("Zeigt dir vor jeder Aktion, was Fil tun möchte. Du kannst zulassen oder ablehnen.", "See each proposed action and decide whether to allow it.")
    case .automatic: return L("Liest die aktive Arbeitsfläche, erstellt Projekte und bearbeitet Grafiken direkt.", "Reads the active canvas, creates projects and edits graphics directly.")
    }
  }

  var icon: String {
    switch self {
    case .chat: return "bubble.left"
    case .review: return "hand.raised"
    case .automatic: return "bolt.fill"
    }
  }

  var tint: Color {
    switch self {
    case .chat: return .secondary
    case .review: return .accentColor
    case .automatic: return .teal
    }
  }
}

struct FilProposal:Identifiable {
  let id=UUID()
  let name:String
  let args:[String:Any]
  let scope:String
  var eligibleForAuto:Bool { name=="edit_current_image" || canRunAutomatically }
  var canRunAutomatically:Bool {
    if name=="get_canvas" {
      let fields=scope.components(separatedBy:"|")
      guard fields.count>=3,fields[1]=="canvas",let id=args["canvas_id"] as? String,
            UUID(uuidString:id) != nil,fields[2]==id else{return false}
      return true
    }
    return autoDesign
  }
  var autoDesign:Bool {
    // Default to review for unknown tools, UI clicks, destructive operations, external services and paid generation.
    ["list_canvases","codex_image","create_project","create_vector","create_canvas","add_prompt","add_document","add_section","add_canvas_page","add_drawing","draw","connect","arrange","add_file","mesh_gradient","add_page","save_design"].contains(name)
  }
  var title:String {
    switch name {
    case "edit_current_image": return L("Bild bearbeiten","Edit image")
    case "remove_node": return L("Objekt in den Papierkorb legen","Move item to Trash")
    case "update_canvas_page": return L("Seite ändern","Change page")
    case "get_canvas":return L("Arbeitsfläche lesen","Inspect canvas")
    case "new_project","create_project":return L("Projekt anlegen","Create project")
    case "create_canvas":return L("Arbeitsfläche anlegen","Create canvas")
    case "place_variants":return L("SVGs nebeneinander einfügen","Place SVGs side by side")
    case "create_vector":return L("Vektorgrafik erstellen","Create vector graphic")
    case "codex_image":return L("Bild mit Codex erstellen","Generate with Codex")
    case "inspect_controls":return L("Bedienelemente anzeigen","Inspect controls")
    default:return name.replacingOccurrences(of:"_",with:" ").capitalized
    }
  }
  var preview:String {
    if name=="edit_current_image",let text=args["instruction"] as? String {return text}

    guard let data=try? JSONSerialization.data(withJSONObject:args,options:[.prettyPrinted,.sortedKeys]) else{return ""}
    return String(decoding:data,as:UTF8.self)
  }
  static func parse(_ reply:String,scope:String,names:Set<String>)->FilProposal? {
    var raw=reply.trimmingCharacters(in:.whitespacesAndNewlines)
    if raw.hasPrefix("```"),raw.hasSuffix("```") {
      raw=raw.split(separator:"\n").dropFirst().dropLast().joined(separator:"\n")
    }
    guard !scope.isEmpty,let obj=try? JSONSerialization.jsonObject(with:Data(raw.utf8)) as? [String:Any],
      let name=obj["tool"] as? String,names.contains(name),let args=obj["arguments"] as? [String:Any] else{return nil}
    return FilProposal(name:name,args:args,scope:scope)
  }
}
