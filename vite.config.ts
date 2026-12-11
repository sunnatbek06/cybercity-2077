import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 620,
    license: { fileName: 'THIRD_PARTY_LICENSES.md' },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /node_modules[/\\]three[/\\]build[/\\]three\.core/, priority: 20 },
            { name: 'three-webgl', test: /node_modules[/\\]three[/\\]build[/\\]three\.module/, priority: 10 },
          ],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
