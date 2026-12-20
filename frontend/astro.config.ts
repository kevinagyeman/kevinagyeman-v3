// @ts-check

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, envField } from 'astro/config';

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
  },
  build: {
    inlineStylesheets: 'always',
  },
  // Pages are prerendered; API routes and admin pages opt out with `prerender = false`.
  output: 'static',
  adapter: vercel({
    webAnalytics: {
      enabled: true,
    },
  }),
  env: {
    schema: {
      DATABASE_URL: envField.string({ context: 'server', access: 'secret' }),
      AUTH_SECRET: envField.string({ context: 'server', access: 'secret', min: 32 }),
      VERCEL_WEBHOOK_URL: envField.string({ context: 'server', access: 'secret', optional: true }),
    },
  },
  site: 'https://www.kevinagyeman.com',
  integrations: [react(), sitemap()],
});
