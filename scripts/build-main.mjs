import { copyFileSync, mkdirSync } from 'node:fs';
import { build } from 'esbuild';

mkdirSync('dist/main', { recursive: true });
for (const icon of ['trayTemplate.png', 'trayTemplate@2x.png']) copyFileSync(`public/${icon}`, `dist/main/${icon}`);

// RT_UPDATE_FEED and RT_AUTO_INSTALL exist only to test the updater locally.
// They are read at build time, so a released app cannot be redirected.
const feed = process.env.RT_UPDATE_FEED ?? 'https://api.github.com/repos/astronomic0/right-on-time/releases/latest';

await build({
  entryPoints: ['apps/desktop/main.ts', 'apps/desktop/preload.ts'],
  outdir: 'dist/main',
  outExtension: { '.js': '.cjs' },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  external: ['electron'],
  define: {
    __UPDATE_FEED__: JSON.stringify(feed),
    __AUTO_INSTALL__: String(process.env.RT_AUTO_INSTALL === '1'),
  },
});
