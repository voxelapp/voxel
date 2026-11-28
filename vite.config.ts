import { defineConfig } from 'vite'
import pkg from './package.json'
import react from '@vitejs/plugin-react'
export default defineConfig({ base: './', define: { __APP_VERSION__: JSON.stringify(pkg.version) }, plugins: [react()], build: { outDir: 'dist', chunkSizeWarningLimit: 1500 }, test: { environment: 'node', include: ['src/**/*.test.ts'] } })
