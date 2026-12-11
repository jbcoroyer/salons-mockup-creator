import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // Barrels : match exact seulement (ne casse pas @/ui/EditorLayout)
      {
        find: /^@\/ui$/,
        replacement: path.resolve(rootDir, 'src/ui/index.ts'),
      },
      {
        find: /^@\/scene$/,
        replacement: path.resolve(rootDir, 'src/scene/index.ts'),
      },
      {
        find: '@',
        replacement: path.resolve(rootDir, 'src'),
      },
    ],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
