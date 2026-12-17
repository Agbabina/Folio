# Folio

## Windows desktop app

Folio's desktop client is packaged with Tauri 2 and uses the same React editor and local IndexedDB data as the web client.

### Prerequisites
- Windows 10/11
- Node.js 22 or later and npm
- Rust stable toolchain (install with rustup)
- Microsoft C++ Build Tools with the Desktop development with C++ workload
- Microsoft Edge WebView2 Runtime

### Run the desktop app
From the `folio.server` directory:

```powershell
npm install
npm run desktop:dev
```

### Build Windows installers
```powershell
npm install
npm run desktop:build
```

Tauri writes the Windows installer packages under `folio.server/src-tauri/target/release/bundle/`. The app can be opened offline after its first successful sign-in; local pages remain in IndexedDB and queued edits sync when connectivity returns. Refresh sessions are configured for a maximum of 60 days.
