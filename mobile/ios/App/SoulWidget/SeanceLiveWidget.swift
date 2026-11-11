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

struct SeanceLockView: View {
    let title: String
    let state: SeanceAttributes.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("[SYSTÈME] \(title.uppercased())").font(.caption2.weight(.heavy)).foregroundStyle(Palette.cyan).lineLimit(1)
                Spacer()
                Text(state.phase == "fin" ? "TERMINÉ" : state.phase == "rest" ? "REPOS" : "\(state.index + 1)/\(state.count)")
                    .font(.caption2.weight(.heavy)).foregroundStyle(Palette.muted)
            }
            HStack(alignment: .center, spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    if state.phase == "rest" { Text("Ensuite").font(.caption2).foregroundStyle(Palette.muted) }
                    Text(state.phase == "fin" ? "Séance terminée" : state.step).font(.headline).foregroundStyle(Palette.text).lineLimit(3)
                    if !state.sub.isEmpty && state.phase != "fin" { Text(state.sub).font(.caption).foregroundStyle(Palette.muted).lineLimit(1) }
                }
                Spacer(minLength: 0)
                SeanceClock(state: state).font(.title.monospacedDigit().weight(.heavy)).frame(maxWidth: 110, alignment: .trailing)
            }
            ProgressView(value: Double(min(state.index + (state.phase == "fin" ? 1 : 0), state.count)), total: Double(max(state.count, 1)))
                .tint(Palette.cyan)
            SeanceButton(state: state)
        }
        .padding(14)
    }
}
