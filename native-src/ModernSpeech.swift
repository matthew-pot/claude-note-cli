import Foundation
import AVFoundation
import Speech

@main
struct LocalTranscription {
    static func main() async {
        guard CommandLine.arguments.count == 3 else { exit(2) }
        let directory = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        let requested = Locale(identifier: CommandLine.arguments[2])
        var reply: [String: String]
        do {
            guard SpeechTranscriber.isAvailable,
                  let locale = await SpeechTranscriber.supportedLocale(equivalentTo: requested)
            else { throw Failure.unsupported }
            let module = SpeechTranscriber(locale: locale, preset: .transcription)
            if let install = try await AssetInventory.assetInstallationRequest(supporting: [module]) {
                try await install.downloadAndInstall()
            }
            let input = try AVAudioFile(forReading: directory.appendingPathComponent("audio.wav"))
            let analyzer = SpeechAnalyzer(modules: [module])
            let output = Task {
                var text = ""
                for try await result in module.results where result.isFinal {
                    text += String(result.text.characters)
                }
                return text
            }
            do {
                try await analyzer.start(inputAudioFile: input, finishAfterFile: true)
                reply = ["text": try await output.value]
            } catch {
                output.cancel()
                throw error
            }
        } catch Failure.unsupported {
            reply = ["error": "offline"]
        } catch {
            reply = ["error": error.localizedDescription]
        }
        do {
            try JSONEncoder().encode(reply).write(to: directory.appendingPathComponent("result.json"), options: .atomic)
        } catch { exit(3) }
    }

    enum Failure: Error { case unsupported }
}
