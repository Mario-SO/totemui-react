import { fileURLToPath } from 'node:url'
import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  resolve: {
    alias: [
      { find: /^totemui-react$/, replacement: fileURLToPath(new URL('./src/lib/index.ts', import.meta.url)) },
      { find: 'totemui-react/theme.css', replacement: fileURLToPath(new URL('./src/lib/theme.css', import.meta.url)) }
    ]
  }
})
