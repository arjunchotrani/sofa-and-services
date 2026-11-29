// Bundles the Express server into dist-server/index.mjs for `npm start`.
import { build } from 'esbuild';

await build({
  entryPoints: ['server/index.ts'],
  outfile: 'dist-server/index.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  packages: 'external',
  define: { __PRODUCTION__: 'true' },
  logLevel: 'info',
});
