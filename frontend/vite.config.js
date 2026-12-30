import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    // Sandbox preview hostnames (sb-<id>.vercel.run) change per session, so allow the domain's subdomains.
    allowedHosts: ['sb-1ols8usnvkf4.vercel.run', '.vercel.run'],
  },
})
