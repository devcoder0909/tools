import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://zixtool.online',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    inlineStylesheets: 'never'
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404')
    })
  ],
  vite: {
    worker: {
      format: 'es'
    },
    build: {
      target: 'es2022',
      assetsInlineLimit: 0
    }
  }
});
