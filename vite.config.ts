/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');
  // Used for canonical / og:image URLs in index.html. Empty → relative URLs.
  const siteUrl = (env.VITE_SITE_URL ?? '').trim().replace(/\/+$/, '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'inject-site-url',
        transformIndexHtml: {
          order: 'pre',
          handler: (html: string) =>
            siteUrl
              ? html.replaceAll('%SITE_URL%', siteUrl)
              : html
                  // canonical / og:url need an absolute URL — omit them until it is configured
                  .replace(/^.*(rel="canonical"|property="og:url").*\r?\n/gm, '')
                  .replaceAll('%SITE_URL%', ''),
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // Set DISABLE_HMR=true to turn off hot reload / file watching (e.g. in AI Studio).
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : { ignored: ['**/data/**'] },
    },
    test: {
      include: ['tests/**/*.test.{ts,tsx}'],
      environment: 'node',
    },
  };
});
