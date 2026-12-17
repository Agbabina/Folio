import { defineConfig } from 'vite';
import plugin from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [plugin()],
    server: {
        port: 44215,
        proxy: {
            // Forward API calls to the ASP.NET Core app (run its "https" profile).
            '/api': { target: 'https://localhost:7079', secure: false },
        },
    }
})
