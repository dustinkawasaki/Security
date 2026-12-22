import SwiftUI
import FamilyControls
import ManagedSettings
import DeviceActivity

@MainActor
final class ScreenTimeLabModel: ObservableObject {
    @Published var authorizationStatus = AuthorizationCenter.shared.authorizationStatus
    @Published var message = "Noch keine Bildschirmzeit-Autorisierung angefragt."
    @Published var selection = FamilyActivitySelection()
    private let store = ManagedSettingsStore()

    func requestAuthorization() async {
        do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
            authorizationStatus = AuthorizationCenter.shared.authorizationStatus
            message = "Autorisierung wurde von iOS verarbeitet. Teste nur Apps, für die du berechtigt bist."
        } catch {
            message = "Autorisierung nicht erteilt: \(error.localizedDescription)"
        }
    }

    func applyDemoShield() {
        guard authorizationStatus == .approved else {
            message = "Aktion abgelehnt: iOS-Autorisierung fehlt."
            return
        }
        // Nur eine vom Nutzer ausgewählte, autorisierte Demo-Auswahl einschränken.
        store.shield.applicationCategories = .specific(selection.categoryTokens)
        store.shield.applications = selection.applicationTokens
        message = "Autorisierte Demo-Einschränkung wurde an ManagedSettings übergeben."
    }

    func clearLabShield() {
        // Entfernt ausschließlich die Einschränkungen, die diese Lab-Instanz verwaltet.
        store.clearAllSettings()
        message = "Die von diesem Lab verwalteten Demo-Einstellungen wurden zurückgesetzt."
    }
}

struct ContentView: View {
    @StateObject private var model = ScreenTimeLabModel()
    @State private var showPicker = false

    var body: some View {
        NavigationStack {
            List {
                Section("VEXORA iOS Security Lab") {
                    Label("Autorisierte Testumgebung", systemImage: "checkmark.shield")
                    Text("Diese App verändert nur Einstellungen nach ausdrücklicher iOS-Autorisierung. Sie bietet keine Umgehung von Bildschirmzeit.")
                        .font(.footnote).foregroundStyle(.secondary)
                }
                Section("Berechtigung") {
                    Text("Status: \(String(describing: model.authorizationStatus))")
                    Button("Bildschirmzeit-Autorisierung anfragen") {
                        Task { await model.requestAuthorization() }
                    }
                }
                Section("Kontrollierter Test") {
                    Button("Apps für den Test auswählen") { showPicker = true }
                    Button("Ausgewählte Apps im Lab einschränken") { model.applyDemoShield() }
                        .disabled(model.authorizationStatus != .approved)
                    Button("Lab-Einstellungen zurücksetzen", role: .destructive) { model.clearLabShield() }
                }
                Section("Protokoll") { Text(model.message).font(.footnote) }
            }
            .navigationTitle("VEXORA Lab")
            .familyActivityPicker(isPresented: $showPicker, selection: $model.selection)
        }
    }
}
