import { defineConfig } from 'vite';

// On GitHub Pages the site is served from /<repo-name>/, so built asset URLs
// must be prefixed with that path. The dev server stays at the root.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/bad-volume-controller/' : '/',
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
  },
}));
