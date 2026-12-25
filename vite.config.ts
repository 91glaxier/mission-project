import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import Icons from 'unplugin-icons/vite';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react(),
        // Build-time Iconify icons: import from '~icons/<set>/<name>'.
        // compiler and jsx must be set explicitly: the auto-detection failed
        // during build and left JSX untransformed. autoInstall is off so a
        // typo in an icon name fails the build instead of downloading a set.
        Icons({ compiler: 'jsx', jsx: 'react', autoInstall: false }),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    server: {
        port: 5173,
        // Fail clearly when 5173 is already taken instead of moving to 5174,
        // which makes the browser or a UI test open the old server on 5173.
        strictPort: true,
        // Bind both IPv4 and IPv6 so localhost, 127.0.0.1 and LAN addresses all work,
        // and open the browser so `npm run dev` shows the UI right away.
        host: true,
        open: true,
    },

});
