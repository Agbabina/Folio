# Folio frontend

The Folio client is a React 19 + TypeScript + Vite application.

## Local development

From this directory:

\`\`\`powershell
pnpm install --prefer-offline
pnpm dev
\`\`\`

Vite starts the development server. The existing Vite proxy forwards requests under \`/api\` to the ASP.NET Core API at \`https://localhost:7079\`.

Create a production build with:

\`\`\`powershell
pnpm build
\`\`\`

Run the linter with:

\`\`\`powershell
pnpm lint
\`\`\`

The \`dev\` and \`build\` scripts copy the MathJax browser components from the installed package into \`public/mathjax\`. This keeps equation rendering local instead of loading it from a CDN.

## Frontend dependencies

| Package | Purpose |
| --- | --- |
| \`@uiw/react-codemirror\` | React wrapper for CodeMirror 6 |
| \`@codemirror/view\` | Editor view and theme extensions used by the code editor |
| \`@codemirror/lang-javascript\` | JavaScript and TypeScript syntax |
| \`@codemirror/lang-python\` | Python syntax |
| \`@codemirror/lang-cpp\` | C and C++ syntax |
| \`@codemirror/lang-json\` | JSON syntax |
| \`@codemirror/lang-sql\` | SQL syntax |
| \`mathjax\` | Local TeX/LaTeX mathematics rendering |
| \`lucide-react\` | Consistent application icons |

No Tailwind, animation library, or UI component framework is required. The design system is expressed in the application's CSS.

## UI structure

- \`src/App.tsx\`: application shell and landing/workspace/settings navigation
- \`src/components/LandingPage.tsx\`: product landing page
- \`src/components/WorkspaceSidebar.tsx\`: workspace navigation and page list
- \`src/components/BlockEditor.tsx\`: page canvas and slash-command handling
- \`src/components/CodeBlock.tsx\`: CodeMirror editor, language selector and editor controls
- \`src/components/MathBlock.tsx\`: LaTeX source and MathJax preview
- \`src/components/SettingsPanel.tsx\`: appearance and editor preferences
- \`src/App.css\`: Folio visual system, layouts and responsive rules

## Slash commands

- \`/code\`: insert a CodeMirror block
- \`/x3\`: expand a variable power to \`x^{3}\`
- \`/sigma= range:n, index:i\`: expand to a summation from 1 to \(n\)
- \`/\\frac{a}{b}\`: insert the entered TeX into a display-equation block
- \`/math\` or \`/latex\`: create an empty display-equation block
- \`/h1 Title\` and \`/quote Text\`: create a heading or quote

The short commands are conveniences. The equation block accepts general TeX math source, not only the examples above. MathJax supports a broad set of TeX math commands and environments; arbitrary custom macros and every package from a full LaTeX desktop distribution are not automatically available.

## Current integration boundary

This branch establishes the frontend UI and local editor behavior. The workspace and block data in this first UI pass are sample client state; authentication, API-backed workspace/page/block persistence, durable offline storage, sync conflict handling, file uploads and sharing are not wired into these screens yet. Those should be integrated against the existing ASP.NET Core endpoints in a separate pass, without replacing the API.
