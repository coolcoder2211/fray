import Foundation
import AppKit
import Speech
import AVFoundation
import Darwin

// Native macOS Apple Speech Recognition helper (WaliListen.app) for Fray / Wali
// Connects to Fray's ephemeral local TCP port and streams newline-delimited JSON:
//   {"token":"...","pid":123,"status":"starting"}
//   {"status":"permission"}
//   {"status":"ready"}
//   {"level":0.42}
//   {"interim":"..."}
//   {"final":"..."}
//   {"error":"..."}

var gSockFd: Int32 = -1
let gWriteQueue = DispatchQueue(label: "com.fray.walilisten.write")

func connectLocal(port: UInt16) -> Int32 {
    let fd = Darwin.socket(AF_INET, SOCK_STREAM, 0)
    guard fd >= 0 else { return -1 }
    var addr = sockaddr_in()
    addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
    addr.sin_family = sa_family_t(AF_INET)
    addr.sin_port = port.bigEndian
    addr.sin_addr.s_addr = inet_addr("127.0.0.1")
    let ok = withUnsafePointer(to: &addr) {
        $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
            Darwin.connect(fd, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
        }
    }
    if ok != 0 {
        Darwin.close(fd)
        return -1
    }
    return fd
}

func emit(_ dict: [String: Any]) {
    guard let data = try? JSONSerialization.data(withJSONObject: dict),
          var line = String(data: data, encoding: .utf8) else { return }
    line.append("\n")
    gWriteQueue.sync {
        if gSockFd >= 0 {
            line.withCString { ptr in
                var left = strlen(ptr)
                var offset = 0
                while left > 0 {
                    let n = Darwin.write(gSockFd, ptr.advanced(by: offset), left)
                    if n <= 0 { break }
                    offset += n
                    left -= n
                }
            }
        } else {
            fputs(line, stdout)
            fflush(stdout)
        }
    }
}

func closeSocket() {
    gWriteQueue.sync {
        if gSockFd >= 0 {
            Darwin.close(gSockFd)
            gSockFd = -1
        }
    }
}

final class WaliListener {
    private let audioEngine = AVAudioEngine()
    private var recognitionRequest: SFSpeechAudioBufferRecognitionRequest?
    private var recognitionTask: SFSpeechRecognitionTask?
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-US")) ?? SFSpeechRecognizer()
    private var lastTranscript = ""
    private var silenceTimer: Timer?
    private var maxTimer: Timer?
    private var finished = false
    private var lastLevelTime: CFAbsoluteTime = 0

    func start(token: String) {
        emit(["token": token, "pid": Int(getpid()), "status": "starting"])

        let speechStatus = SFSpeechRecognizer.authorizationStatus()
        let micStatus = AVCaptureDevice.authorizationStatus(for: .audio)
        if speechStatus == .notDetermined || micStatus == .notDetermined {
            emit(["status": "permission"])
            DispatchQueue.main.async {
                NSApplication.shared.setActivationPolicy(.accessory)
                NSApplication.shared.activate(ignoringOtherApps: true)
            }
        }

        SFSpeechRecognizer.requestAuthorization { status in
            DispatchQueue.main.async {
                guard status == .authorized else {
                    let msg: String
                    switch status {
                    case .denied:
                        msg = "Allow Speech Recognition for WaliListen in System Settings → Privacy & Security → Speech Recognition."
                    case .restricted:
                        msg = "Speech Recognition is restricted on this Mac."
                    default:
                        msg = "Speech Recognition permission is required in System Settings → Privacy & Security → Speech Recognition."
                    }
                    emit(["error": msg])
                    closeSocket()
                    exit(1)
                }

                AVCaptureDevice.requestAccess(for: .audio) { granted in
                    DispatchQueue.main.async {
                        guard granted else {
                            emit(["error": "Allow Microphone access for WaliListen in System Settings → Privacy & Security → Microphone."])
                            closeSocket()
                            exit(1)
                        }
                        self.beginRecording()
                    }
                }
            }
        }
    }

    func finishAndExit() {
        guard !finished else { return }
        finished = true
        silenceTimer?.invalidate()
        maxTimer?.invalidate()
        if audioEngine.isRunning {
            audioEngine.stop()
            audioEngine.inputNode.removeTap(onBus: 0)
        }
        recognitionRequest?.endAudio()
        recognitionTask?.cancel()
        emit(["final": lastTranscript.trimmingCharacters(in: .whitespacesAndNewlines)])
        closeSocket()
        exit(0)
    }

    private func resetSilenceTimer(seconds: TimeInterval) {
        silenceTimer?.invalidate()
        silenceTimer = Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { [weak self] _ in
            self?.finishAndExit()
        }
    }

    private func beginRecording() {
        guard let recognizer = recognizer, recognizer.isAvailable else {
            emit(["error": "Apple Speech Recognizer is temporarily unavailable."])
            closeSocket()
            exit(1)
        }
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        if #available(macOS 13.0, *) {
            req.addsPunctuation = true
        }
        self.recognitionRequest = req

        let inputNode = audioEngine.inputNode
        let format = inputNode.outputFormat(forBus: 0)
        guard format.sampleRate > 0 && format.channelCount > 0 else {
            emit(["error": "No active microphone input detected."])
            closeSocket()
            exit(1)
        }

        inputNode.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
            req.append(buffer)
            guard let self = self, !self.finished else { return }
            let now = CFAbsoluteTimeGetCurrent()
            if now - self.lastLevelTime >= 0.08 {
                self.lastLevelTime = now
                if let ch = buffer.floatChannelData?[0] {
                    let count = Int(buffer.frameLength)
                    if count > 0 {
                        var sum: Float = 0
                        let step = max(1, count / 128)
                        var n = 0
                        var i = 0
                        while i < count {
                            let v = ch[i]
                            sum += v * v
                            n += 1
                            i += step
                        }
                        let rms = sqrt(sum / Float(max(1, n)))
                        let lvl = min(1.0, Double(rms) * 12.0)
                        emit(["level": (lvl * 100).rounded() / 100])
                    }
                }
            }
        }

        audioEngine.prepare()
        do {
            try audioEngine.start()
        } catch {
            emit(["error": "Could not start microphone: \(error.localizedDescription)"])
            closeSocket()
            exit(1)
        }

        emit(["status": "ready"])

        // Wait up to 12s for speech to start, auto-send 1.6s after speech pauses, max 45s
        resetSilenceTimer(seconds: 12.0)
        maxTimer = Timer.scheduledTimer(withTimeInterval: 45.0, repeats: false) { [weak self] _ in
            self?.finishAndExit()
        }

        recognitionTask = recognizer.recognitionTask(with: req) { [weak self] result, error in
            guard let self = self, !self.finished else { return }
            if let result = result {
                let txt = result.bestTranscription.formattedString
                if !txt.isEmpty && txt != self.lastTranscript {
                    self.lastTranscript = txt
                    emit(["interim": txt])
                    self.resetSilenceTimer(seconds: 1.6)
                }
                if result.isFinal {
                    self.finishAndExit()
                }
            }
            if let error = error {
                if !self.lastTranscript.isEmpty {
                    self.finishAndExit()
                } else {
                    emit(["error": error.localizedDescription])
                    closeSocket()
                    exit(1)
                }
            }
        }
    }
}

let args = CommandLine.arguments
let port: UInt16 = args.count > 1 ? (UInt16(args[1]) ?? 0) : 0
let token: String = args.count > 2 ? args[2] : ""

if port > 0 {
    gSockFd = connectLocal(port: port)
    if gSockFd < 0 { exit(2) }
}

let listener = WaliListener()

if gSockFd >= 0 {
    let readFd = gSockFd
    DispatchQueue.global(qos: .userInteractive).async {
        var buf = [UInt8](repeating: 0, count: 64)
        while true {
            let n = Darwin.read(readFd, &buf, buf.count)
            if n <= 0 {
                DispatchQueue.main.async { listener.finishAndExit() }
                break
            }
            if let s = String(bytes: buf[0..<n], encoding: .utf8), s.contains("STOP") {
                DispatchQueue.main.async { listener.finishAndExit() }
                break
            }
        }
    }
}

signal(SIGTERM) { _ in exit(0) }
signal(SIGINT) { _ in exit(0) }

listener.start(token: token)
RunLoop.main.run()
