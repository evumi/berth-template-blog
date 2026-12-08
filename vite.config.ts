import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [tailwindcss(), tanstackStart(), react()], server: { port: 3121 }, environments: { ssr: { build: { rollupOptions: { output: { entryFileNames: 'server.js' } } } } } });
