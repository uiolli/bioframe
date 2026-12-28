import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  // Stesso indirizzo per interfaccia e API, come nell'app installata
  server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  resolve: {
    alias: { '@shared': path.resolve(__dirname, '../shared') }
  }
})
