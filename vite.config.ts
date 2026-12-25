import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Writes sw.js with a list of every built file. The version changes when any file changes. */
function offline(): Plugin {
  let out = 'dist';
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      out = config.build.outDir;
    },
    closeBundle() {
      const files = (readdirSync(out, { recursive: true }) as string[]).map((f) => join(out, f)).filter((f) => statSync(f).isFile() && !/sw\.js$|\/\.[^/]*$/.test(f)).sort();
      const hash = createHash('sha256');
      const worker = readFileSync('tools/sw.js', 'utf8');
      for (const file of files) hash.update(relative(out, file)).update(readFileSync(file));
      const list = ['./', ...files.map((f) => relative(out, f))];
      writeFileSync(join(out, 'sw.js'), worker.replace('__FILES__', JSON.stringify(list)).replace('__VERSION__', hash.update(worker).digest('hex').slice(0, 12)));
    },
  };
}

export default defineConfig({
  base: './', // relative paths, so a build can be hosted in any folder
  build: { chunkSizeWarningLimit: 2000 }, // Phaser is large
  plugins: [offline()],
});
