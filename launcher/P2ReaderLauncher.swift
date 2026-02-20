import Foundation

// MARK: - Configuration

/// Project directory is embedded in Info.plist at build time,
/// or falls back to the directory containing this binary's bundle.
func resolveProjectDir() -> String {
    // When running as .app bundle, read from Info.plist
    if let bundlePath = Bundle.main.object(forInfoDictionaryKey: "P2ProjectDir") as? String {
        return bundlePath
    }
    // CLI fallback: walk up from the binary location
    let binaryURL = URL(fileURLWithPath: CommandLine.arguments[0]).resolvingSymlinksInPath()
    // binary is at launcher/p2reader or P2 Reader.app/Contents/MacOS/P2ReaderLauncher
    var dir = binaryURL.deletingLastPathComponent()
    // Walk up until we find package.json
    for _ in 0..<5 {
        if FileManager.default.fileExists(atPath: dir.appendingPathComponent("package.json").path) {
            return dir.path
        }
        dir = dir.deletingLastPathComponent()
    }
    // Last resort: current working directory
    return FileManager.default.currentDirectoryPath
}

let projectDir = resolveProjectDir()
let port = 5174
let serverURL = "http://localhost:\(port)/"
let pwaAppsDir = FileManager.default.homeDirectoryForCurrentUser
    .appendingPathComponent("Applications/Chrome Apps.localized")

// MARK: - Argument parsing

let args = CommandLine.arguments
let isProduction = args.contains("--production") || args.contains("-p")
let skipOpen = args.contains("--no-open")

if args.contains("--help") || args.contains("-h") {
    print("""
    P2 Reader Launcher

    Usage: p2reader [options]

    Options:
      --production, -p   Build and run production preview server
      --no-open          Start the server without opening the browser/PWA
      --help, -h         Show this help message

    By default, starts the Vite dev server on port \(port) and opens the
    installed PWA (if found) or your default browser.
    """)
    exit(0)
}

// MARK: - PWA detection

func findInstalledPWA() -> String? {
    let fm = FileManager.default
    guard fm.fileExists(atPath: pwaAppsDir.path) else { return nil }

    guard let apps = try? fm.contentsOfDirectory(
        at: pwaAppsDir,
        includingPropertiesForKeys: nil
    ) else { return nil }

    for app in apps where app.pathExtension == "app" {
        let plist = app.appendingPathComponent("Contents/Info.plist")
        guard let data = try? Data(contentsOf: plist),
              let dict = try? PropertyListSerialization.propertyList(
                  from: data, format: nil
              ) as? [String: Any],
              let shortcutURL = dict["CrAppModeShortcutURL"] as? String
        else { continue }

        // Match on origin — handles trailing slash differences
        if shortcutURL.hasPrefix(serverURL) || serverURL.hasPrefix(shortcutURL) {
            return app.path
        }
    }
    return nil
}

// MARK: - Server health check

func waitForServer(timeout: TimeInterval = 30) -> Bool {
    let deadline = Date().addingTimeInterval(timeout)
    let url = URL(string: serverURL)!

    while Date() < deadline {
        let semaphore = DispatchSemaphore(value: 0)
        var success = false

        var request = URLRequest(url: url)
        request.timeoutInterval = 2

        let task = URLSession.shared.dataTask(with: request) { _, response, _ in
            if let http = response as? HTTPURLResponse, http.statusCode == 200 {
                success = true
            }
            semaphore.signal()
        }
        task.resume()
        semaphore.wait()

        if success { return true }
        Thread.sleep(forTimeInterval: 0.5)
    }
    return false
}

// MARK: - Open browser or PWA

func openApp() {
    if let pwaPath = findInstalledPWA() {
        print("✦ Found installed PWA: \(URL(fileURLWithPath: pwaPath).lastPathComponent)")
        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/usr/bin/open")
        task.arguments = [pwaPath]
        try? task.run()
    } else {
        print("✦ Opening in default browser…")
        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/usr/bin/open")
        task.arguments = [serverURL]
        try? task.run()
    }
}

// MARK: - Resolve node/npm PATH

func buildEnvironment() -> [String: String] {
    var env = ProcessInfo.processInfo.environment
    let home = FileManager.default.homeDirectoryForCurrentUser.path

    // Common node manager paths
    var extraPaths = [
        "/usr/local/bin",
        "/opt/homebrew/bin",
        "\(home)/.volta/bin",
    ]

    // Discover active nvm node version
    let nvmDir = "\(home)/.nvm/versions/node"
    if let versions = try? FileManager.default.contentsOfDirectory(atPath: nvmDir) {
        // Use the most recent version directory
        let sorted = versions.sorted { $0.compare($1, options: .numeric) == .orderedDescending }
        if let latest = sorted.first {
            extraPaths.append("\(nvmDir)/\(latest)/bin")
        }
    }

    if let existingPath = env["PATH"] {
        let additions = extraPaths.filter { !existingPath.contains($0) }
        if !additions.isEmpty {
            env["PATH"] = additions.joined(separator: ":") + ":" + existingPath
        }
    }
    return env
}

// MARK: - Kill existing server on same port

func killExistingServer() {
    let lsof = Process()
    lsof.executableURL = URL(fileURLWithPath: "/usr/sbin/lsof")
    lsof.arguments = ["-ti", "tcp:\(port)"]
    let outPipe = Pipe()
    lsof.standardOutput = outPipe
    lsof.standardError = FileHandle.nullDevice
    try? lsof.run()
    lsof.waitUntilExit()

    let data = outPipe.fileHandleForReading.readDataToEndOfFile()
    let output = String(data: data, encoding: .utf8)?
        .trimmingCharacters(in: .whitespacesAndNewlines) ?? ""

    // lsof may return multiple PIDs, one per line
    let pids = output.split(separator: "\n")
        .compactMap { Int32($0.trimmingCharacters(in: .whitespaces)) }

    for pid in pids {
        print("✦ Stopping existing server (PID \(pid))…")
        kill(pid, SIGTERM)
    }

    if !pids.isEmpty {
        // Give the old server a moment to release the port
        Thread.sleep(forTimeInterval: 1.0)
    }
}

// MARK: - Main

print("P2 Reader Launcher")
print("─────────────────────────────────")
print("Project: \(projectDir)")

// Verify project directory
guard FileManager.default.fileExists(atPath: "\(projectDir)/package.json") else {
    fputs("Error: package.json not found in \(projectDir)\n", stderr)
    fputs("Run this launcher from the p2-reader project directory.\n", stderr)
    exit(1)
}

let env = buildEnvironment()

// Check that node_modules exists
if !FileManager.default.fileExists(atPath: "\(projectDir)/node_modules") {
    print("✦ Installing dependencies…")
    let install = Process()
    install.executableURL = URL(fileURLWithPath: "/usr/bin/env")
    install.arguments = ["npm", "install"]
    install.currentDirectoryURL = URL(fileURLWithPath: projectDir)
    install.environment = env
    try install.run()
    install.waitUntilExit()
    guard install.terminationStatus == 0 else {
        fputs("Error: npm install failed.\n", stderr)
        exit(1)
    }
}

// Build in production mode
if isProduction {
    print("✦ Building for production…")
    let build = Process()
    build.executableURL = URL(fileURLWithPath: "/usr/bin/env")
    build.arguments = ["npm", "run", "build"]
    build.currentDirectoryURL = URL(fileURLWithPath: projectDir)
    build.environment = env
    try build.run()
    build.waitUntilExit()
    guard build.terminationStatus == 0 else {
        fputs("Error: build failed.\n", stderr)
        exit(1)
    }
}

let mode = isProduction ? "production preview" : "development"
print("✦ Starting \(mode) server on port \(port)…")

let server = Process()
server.executableURL = URL(fileURLWithPath: "/usr/bin/env")
if isProduction {
    server.arguments = ["npx", "vite", "preview", "--port", "\(port)"]
} else {
    server.arguments = ["npx", "vite", "--port", "\(port)"]
}
server.currentDirectoryURL = URL(fileURLWithPath: projectDir)
server.environment = env

// Forward server output
let pipe = Pipe()
server.standardOutput = pipe
server.standardError = pipe

pipe.fileHandleForReading.readabilityHandler = { handle in
    let data = handle.availableData
    if !data.isEmpty {
        FileHandle.standardOutput.write(data)
    }
}

// Handle Ctrl+C: kill the server and exit
let serverRef = server
signal(SIGINT, SIG_IGN)
let sigintSource = DispatchSource.makeSignalSource(signal: SIGINT, queue: .main)
sigintSource.setEventHandler {
    print("\n✦ Shutting down…")
    serverRef.terminate()
    DispatchQueue.global().asyncAfter(deadline: .now() + 1) {
        if serverRef.isRunning { serverRef.interrupt() }
        exit(0)
    }
}
sigintSource.resume()

// Also handle SIGTERM
signal(SIGTERM, SIG_IGN)
let sigtermSource = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main)
sigtermSource.setEventHandler {
    print("\n✦ Shutting down…")
    serverRef.terminate()
    DispatchQueue.global().asyncAfter(deadline: .now() + 1) {
        if serverRef.isRunning { serverRef.interrupt() }
        exit(0)
    }
}
sigtermSource.resume()

// If a server is already running on this port, kill it first
killExistingServer()

try server.run()

// Wait for server to be ready, then open
if !skipOpen {
    DispatchQueue.global().async {
        print("✦ Waiting for server…")
        if waitForServer(timeout: 30) {
            print("✦ Server is ready at \(serverURL)")
            openApp()
        } else {
            fputs("Warning: Server didn't respond within 30s. You can open \(serverURL) manually.\n", stderr)
        }
    }
}

// Keep running until the server exits
server.waitUntilExit()
let status = server.terminationStatus
if status != 0 && status != 15 { // 15 = SIGTERM
    fputs("Server exited with status \(status)\n", stderr)
}
exit(status)
