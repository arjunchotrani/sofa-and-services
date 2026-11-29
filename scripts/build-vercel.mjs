// Produces a Vercel Build Output API (v3) bundle in .vercel/output:
//   static/            ← the Vite site (dist/)
//   functions/api.func ← the Express API bundled into one file
// Run by Vercel via `npm run vercel-build` (see vercel.json).
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const out = '.vercel/output';
fs.rmSync(out, { recursive: true, force: true });

// 1) static site
fs.cpSync('dist', path.join(out, 'static'), { recursive: true });

// 2) API function (all dependencies bundled, so no node_modules are needed)
const funcDir = path.join(out, 'functions', 'api.func');
await build({
  entryPoints: ['server/vercel.ts'],
  outfile: path.join(funcDir, 'index.mjs'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  minify: true,
  // express & friends are CommonJS and call require() for Node built-ins
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: 'info',
});
fs.writeFileSync(
  path.join(funcDir, '.vc-config.json'),
  JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', maxDuration: 10 }, null, 2)
);

// 3) routing: real files first, /api/* to the function, everything else to the SPA
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "img-src 'self' data:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};
fs.writeFileSync(
  path.join(out, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '/assets/(.*)', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
        { src: '/(.*)', headers: securityHeaders, continue: true },
        { handle: 'filesystem' },
        { src: '/api/(.*)', dest: '/api' },
        { src: '/(.*)', dest: '/index.html' },
      ],
    },
    null,
    2
  )
);
console.log('Vercel output ready in', out);
