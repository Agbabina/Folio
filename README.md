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


## Folio Desktop (Windows)

Folio Desktop hosts the existing React editor in a native WPF window using Microsoft WebView2. It does not use Rust or Tauri.

Install the .NET 10 SDK, Node.js, pnpm, and the Microsoft Edge WebView2 Runtime. Run `pnpm install` in `folio.server`, then run this from the repository root:

```powershell
dotnet run --project Folio.Desktop
```

Desktop mode opens a local workspace without signing in. Pages are stored in this WebView2 profile's IndexedDB. Desktop mode does not send workspace changes to the API or queue them for cloud sync. The regular browser sign-in and sync flow is unchanged.

Choose Space Grotesk, Arial, Inter, Jakarta Sans, or JetBrains Mono from the editor top bar. The selection is saved on this device.
