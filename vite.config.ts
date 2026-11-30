import { defineConfig } from 'vite'
import conf from './src-tauri/tauri.conf.json'
import react from '@vitejs/plugin-react'
export default defineConfig({ base: './', define: { __APP_VERSION__: JSON.stringify(conf.version) }, plugins: [react()], build: { outDir: 'dist', chunkSizeWarningLimit: 1500 }, test: { environment: 'node', include: ['src/**/*.test.ts'] } })
