import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const allowlist = JSON.parse(
  readFileSync(new URL('./src/packages/overlaylex-domain-allowlist.json', import.meta.url), 'utf8'),
);

function buildUserscriptMatches(rules) {
  const matches = new Set();
  for (const rule of rules) {
    const value = String(rule?.value || '').trim().toLowerCase();
    if (!value) continue;
    if (rule.type === 'exact') {
      matches.add(`*://${value}/*`);
      continue;
    }
    if (rule.type === 'suffix' && value.startsWith('.') && value.length > 1) {
      matches.add(`*://*${value}/*`);
    }
  }
  return [...matches].sort();
}

const userscriptMatches = buildUserscriptMatches(allowlist.rules ?? []);

export default defineConfig({
  build: {
    outDir: 'dist/userscript',
    emptyOutDir: true,
    minify: false,
  },
  plugins: [
    monkey({
      entry: 'src/userscript/overlaylex.entry.js',
      userscript: {
        name: 'OverlayLex Translator',
        namespace: 'https://github.com/ZJHSteven/OverlayLex',
        version: pkg.version,
        description: 'OverlayLex 主翻译脚本：按域名加载翻译包并执行页面文本覆盖翻译。',
        author: 'OverlayLex',
        icon: 'https://overlaylex-api.zjhstudio.com/icon.png',
        match: userscriptMatches,
        grant: ['GM_getValue', 'GM_setValue'],
        runAt: 'document-end',
        updateURL: 'https://overlaylex-api.zjhstudio.com/overlaylex.user.js',
        downloadURL: 'https://overlaylex-api.zjhstudio.com/overlaylex.user.js',
      },
      build: {
        fileName: 'overlaylex.user.js',
        metaFileName: 'overlaylex.meta.js',
      },
    }),
  ],
});
