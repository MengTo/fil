import Foundation

// Bundle honours both the system language list and an app-specific override.
let filLanguage = Bundle.main.preferredLocalizations.first?.hasPrefix("de") == true ? "de" : "en"
func L(_ german: String, _ english: String) -> String {
  filLanguage == "de" ? german : english
}
