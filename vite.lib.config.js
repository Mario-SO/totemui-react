import babel from '@rolldown/plugin-babel'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// One output module per source module keeps the package tree-shakeable. SVG art is inlined,
// so consumers need no asset pipeline beyond importing theme.css.
export default defineConfig({
  publicDir: false,
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: false,
    lib: { entry: 'src/lib/index.ts', formats: ['es'] },
    rolldownOptions: {
      external: [/^react(\/|$)/, /^react-dom(\/|$)/],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src/lib',
        entryFileNames: '[name].js',
        banner: "'use client';"
      }
    }
  }
})
