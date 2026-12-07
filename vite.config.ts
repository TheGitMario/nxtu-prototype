import { copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/nxtu-prototype/' : '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'pages-spa-fallback',
      apply: 'build',
      async writeBundle({ dir }) {
        if (dir) await copyFile(join(dir, 'index.html'), join(dir, '404.html'))
      },
    },
  ],
  server: { host: '127.0.0.1' },
}))
