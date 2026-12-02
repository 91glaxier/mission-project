import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    server: {
        port: 5173,
        // Bind both IPv4 and IPv6 so localhost, 127.0.0.1 and LAN addresses all work,
        // and open the browser so `npm run dev` shows the UI right away.
        host: true,
        open: true,
    },
    optimizeDeps: {
        exclude: ['lucide-react'],
    },
});
