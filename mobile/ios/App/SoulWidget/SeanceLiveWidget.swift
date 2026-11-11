import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

/// Écran verrouillé et Dynamic Island pendant une séance : étape, chrono et bouton façon Thermomix.
struct SeanceLiveWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SeanceAttributes.self) { context in
            SeanceLockView(title: context.attributes.title, state: context.state)
                .activityBackgroundTint(Color(red: 0.03, green: 0.05, blue: 0.12))
                .activitySystemActionForegroundColor(Palette.text)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(context.state.phase == "rest" ? "REPOS" : "ÉTAPE \(context.state.index + 1)/\(context.state.count)")
                        .font(.caption2.weight(.heavy)).foregroundStyle(Palette.cyan)
                }
                DynamicIslandExpandedRegion(.trailing) { SeanceClock(state: context.state).font(.title3.monospacedDigit().weight(.bold)) }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(context.state.step).font(.headline).foregroundStyle(Palette.text).lineLimit(2)
                        if !context.state.sub.isEmpty { Text(context.state.sub).font(.caption.weight(.bold)).foregroundStyle(Palette.cyan).lineLimit(1) }
                        SeanceSegments(state: context.state)
                        SeanceButton(state: context.state)
                    }
                }
            } compactLeading: {
                Text("\(min(context.state.index + 1, context.state.count))/\(context.state.count)").font(.caption.weight(.bold)).foregroundStyle(Palette.cyan)
            } compactTrailing: {
                SeanceClock(state: context.state).font(.caption.monospacedDigit().weight(.bold)).frame(maxWidth: 52)
            } minimal: {
                Image(systemName: context.state.phase == "rest" ? "hourglass" : "bolt.fill").foregroundStyle(Palette.cyan)
            }
        }
    }
}

struct SeanceClock: View {
    let state: SeanceAttributes.ContentState
    var body: some View {
        if let end = state.end, end > Date() {
            Text(timerInterval: Date()...end, countsDown: true).foregroundStyle(state.phase == "rest" ? Palette.ember : Palette.cyan)
        } else if state.phase == "fin" {
            Image(systemName: "checkmark").foregroundStyle(Palette.cyan)
        } else {
            Image(systemName: state.phase == "rest" ? "play.fill" : "bolt.fill").foregroundStyle(Palette.cyan)
        }
    }
}

struct SeanceButton: View {
    let state: SeanceAttributes.ContentState
    var body: some View {
        if state.phase == "fin" {
            Text("Ouvre l'appli pour valider ta récompense").font(.caption).foregroundStyle(Palette.muted)
        } else {
            Button(intent: SeanceNextIntent()) {
                Text(state.phase == "rest" ? "Passer le repos" : "Terminé")
                    .font(.subheadline.weight(.heavy)).foregroundStyle(.white).frame(maxWidth: .infinity).padding(.vertical, 6)
            }
            .buttonStyle(.borderedProminent)
            .tint(state.phase == "rest" ? Palette.ember : Palette.blue)
        }
    }
}

/// Une case par étape : ce qui est fait passe en couleur, l'étape en cours est soulignée.
struct SeanceSegments: View {
    let state: SeanceAttributes.ContentState
    var body: some View {
        if state.count <= 30 {
            HStack(spacing: 2) {
                ForEach(0..<max(state.count, 1), id: \.self) { i in
                    Capsule().fill(i < state.done ? Color(red: 0.29, green: 0.87, blue: 0.5) : i == state.done ? Palette.cyan : Palette.muted.opacity(0.25))
                        .frame(height: 5)
                }
            }
        } else {
            ProgressView(value: Double(state.done), total: Double(max(state.count, 1))).tint(Color(red: 0.29, green: 0.87, blue: 0.5))
        }
    }
}

struct SeanceLockView: View {
    let title: String
    let state: SeanceAttributes.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("[SYSTÈME] \(title.uppercased())").font(.caption2.weight(.heavy)).foregroundStyle(Palette.cyan).lineLimit(1)
                Spacer()
                Text(state.phase == "fin" ? "TERMINÉ" : state.phase == "rest" ? "REPOS" : "\(state.index + 1)/\(state.count)")
                    .font(.caption2.weight(.heavy)).foregroundStyle(Palette.muted)
            }
            HStack(alignment: .center, spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(state.phase == "fin" ? "Séance terminée" : (state.phase == "rest" ? "Ensuite : " : "") + state.step)
                        .font(.headline).foregroundStyle(Palette.text).lineLimit(state.breath.isEmpty ? 2 : 1)
                    if !state.sub.isEmpty && state.phase != "fin" { Text(state.sub).font(.subheadline.weight(.bold)).foregroundStyle(Palette.cyan).lineLimit(1) }
                }
                Spacer(minLength: 0)
                SeanceClock(state: state).font(.title.monospacedDigit().weight(.heavy)).frame(maxWidth: 110, alignment: .trailing)
            }
            if state.phase != "fin" && (!state.cue.isEmpty || !state.breath.isEmpty) {
                VStack(alignment: .leading, spacing: 1) {
                    if !state.cue.isEmpty { Label(state.cue, systemImage: "figure.strengthtraining.traditional").lineLimit(1) }
                    if !state.breath.isEmpty { Label(state.breath, systemImage: "wind").lineLimit(1) }
                }
                .font(.caption2).foregroundStyle(Palette.muted).labelStyle(.titleAndIcon)
            }
            SeanceSegments(state: state)
            SeanceButton(state: state)
        }
        .padding(12)
    }
}
