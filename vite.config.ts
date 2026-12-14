import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// No GitHub Pages o site fica em gamedevbreno.github.io/Valodle/.
// Com domínio próprio, troque o base do build para '/'.
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  base: command === 'build' || isPreview ? '/Valodle/' : '/',
}))
