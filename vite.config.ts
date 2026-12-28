import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds one self-contained dist/index.html that opens anywhere.
export default defineConfig({ base: './', plugins: [react(), tailwind(), viteSingleFile()], build: { chunkSizeWarningLimit: 3000 } });
