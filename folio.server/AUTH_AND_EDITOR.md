# Folio authentication and editor integration

## Existing API contract

The client reuses the existing ASP.NET Core authentication endpoints:
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/refresh
- POST /api/auth/logout

Login and registration return the existing AuthResponseDto. The API owns password hashing, access-token issuance, refresh-token rotation, refresh-token family revocation, and expiry. The frontend does not implement password storage or token signing.

## Web token handling

Access tokens stay in React memory. The browser refresh token is held in sessionStorage and rotated by the API when a session is restored or an authenticated request receives a 401. Passwords are never persisted. The current browser vault is intentionally session-scoped; closing the browser session signs the user out.

## Desktop and mobile readiness

src/auth/tokenVault.ts defines a TokenVault boundary. Before enabling persistent native sessions in Tauri or MAUI Blazor Hybrid, implement that interface using the OS credential vault:
- Windows desktop: Windows Credential Manager / DPAPI-backed storage.
- macOS and iOS: Keychain.
- Android: Android Keystore-backed secure storage.

Never put refresh tokens in localStorage, IndexedDB, plain files, or ordinary app preferences. Native clients should call the same API endpoints and DTO contract, but use their native secure-storage facilities. This repository change provides the responsive authentication experience and shared API contract; it does not yet add a Tauri shell or a MAUI project.

## API base URL and CORS

For production web or desktop builds, set VITE_API_BASE_URL to the HTTPS origin of the deployed Folio API. Local Vite development continues to use the existing /api proxy.

Configure the API allow-list using environment variables, for example:
- Cors__AllowedOrigins__0=https://your-folio-web-domain.example
- Cors__AllowedOrigins__1=http://tauri.localhost
- Cors__AllowedOrigins__2=tauri://localhost

Only add origins you control. MAUI HttpClient requests are native requests and are not governed by browser CORS.

## Block editor

src/types/block.ts mirrors the numeric values of Folio.Models.BlockType. The block picker exposes all 22 current block types. Rich paragraphs support bold, italic, underline, inline code, and inline LaTeX. Slash shortcuts include /h1 through /h6, /todo, /bullet, /number, /toggle, /quote, /divider, /code, /inlinecode, /image, /info, /danger, /warning, /example, /inline-math, /math, /sigma range:n index:i, and /x3-style powers.

The current editor still uses local component state and sample content. Connecting each edit to the existing block API and IndexedDB outbox is the next persistence integration; do not treat this UI milestone as completed cloud sync.
