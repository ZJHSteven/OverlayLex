import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildManifest } from "../src/worker/src/data.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "src/worker/public");
const pkgDir = path.join(root, "src/packages");
const outPkgDir = path.join(outDir, "packages");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outPkgDir, { recursive: true });

const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const userScript = fs.readFileSync(path.join(root, "dist/userscript/overlaylex.user.js"), "utf8");
const metaScript = fs.readFileSync(path.join(root, "dist/userscript/overlaylex.meta.js"), "utf8");
const iconSvg = fs.readFileSync(path.join(root, "assets/store/overlaylex-store-icon.svg"), "utf8");
const iconPng = fs.readFileSync(path.join(root, "assets/store/overlaylex-store-icon-128.png"));

// 1. Copy all publishable translation & domain-allowlist packages directly to Workers Static Assets
let copiedPackages = 0;
for (const file of fs.readdirSync(pkgDir)) {
  if (!file.endsWith(".json")) continue;
  const full = path.join(pkgDir, file);
  const parsed = JSON.parse(fs.readFileSync(full, "utf8"));
  if (!parsed || (!parsed.translations && !parsed.rules)) continue;
  fs.copyFileSync(full, path.join(outPkgDir, file));
  copiedPackages += 1;
}

// 2. Copy domain-package.json alias
fs.copyFileSync(
  path.join(pkgDir, "overlaylex-domain-allowlist.json"),
  path.join(outDir, "domain-package.json")
);

// 3. Emit static manifest.json
const manifest = buildManifest("https://overlaylex-api.zjhstudio.com");
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");

// 4. Emit userscript, meta, vector SVG & PNG icons
fs.writeFileSync(path.join(outDir, "overlaylex.user.js"), userScript, "utf8");
fs.writeFileSync(path.join(outDir, "overlaylex.meta.js"), metaScript, "utf8");
fs.writeFileSync(path.join(outDir, "icon.svg"), iconSvg, "utf8");
fs.writeFileSync(path.join(outDir, "icon.png"), iconPng);

// 5. Emit Cloudflare Workers Static Assets _headers (CORS + Edge Cache)
const headersFile = `/*
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, POST, OPTIONS
  Access-Control-Allow-Headers: Content-Type, X-OverlayLex-Invite-Code

/packages/*
  Cache-Control: public, max-age=300

/manifest.json
  Cache-Control: public, max-age=60

/domain-package.json
  Cache-Control: public, max-age=300

/overlaylex.user.js
  Cache-Control: public, max-age=300

/overlaylex.meta.js
  Cache-Control: public, max-age=300

/icon.svg
  Cache-Control: public, max-age=86400

/icon.png
  Cache-Control: public, max-age=86400
`;
fs.writeFileSync(path.join(outDir, "_headers"), headersFile, "utf8");

// 6. Emit static install & tutorial landing page
const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>OverlayLex 枭熊汉化 — 安装与使用指南</title>
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <link rel="alternate icon" type="image/png" href="/icon.png" />
  <style>
    :root { --bg:#0f172a; --card:#1e293b; --border:#334155; --text:#f1f5f9; --muted:#94a3b8; --accent:#a78bfa; --accent2:#7c3aed; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif; background:var(--bg); color:var(--text); line-height:1.65; }
    .wrap { max-width:860px; margin:0 auto; padding:36px 20px 64px; }
    .hero { display:flex; align-items:center; gap:18px; margin-bottom:28px; }
    .hero img { width:68px; height:68px; border-radius:16px; box-shadow:0 8px 24px rgba(0,0,0,.45); }
    .hero h1 { margin:0; font-size:1.75rem; }
    .hero p { margin:4px 0 0; color:var(--muted); font-size:.95rem; }
    .badge { display:inline-block; padding:2px 10px; border-radius:999px; font-size:.78rem; background:rgba(167,139,250,.18); color:var(--accent); margin-left:8px; vertical-align:middle; }
    .recommend { background:linear-gradient(135deg,rgba(124,58,237,.24),rgba(245,158,11,.12)); border:1px solid rgba(167,139,250,.45); border-radius:16px; padding:22px 24px; margin-bottom:24px; }
    .recommend h2 { margin:0 0 8px; font-size:1.15rem; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:16px; margin-bottom:28px; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:20px; display:flex; flex-direction:column; justify-content:space-between; }
    .card h3 { margin:0 0 8px; font-size:1.05rem; }
    .card p { margin:0 0 16px; color:var(--muted); font-size:.9rem; }
    .btn { display:inline-block; text-align:center; text-decoration:none; padding:10px 16px; border-radius:10px; font-weight:600; font-size:.92rem; transition:.15s; }
    .btn-primary { background:var(--accent2); color:#fff; }
    .btn-primary:hover { background:#6d28d9; }
    .btn-ghost { background:rgba(148,163,184,.12); color:var(--text); border:1px solid var(--border); }
    .btn-ghost:hover { background:rgba(148,163,184,.22); }
    .steps { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:22px 24px; margin-bottom:20px; }
    .steps h2 { margin:0 0 12px; font-size:1.1rem; }
    .steps ol { margin:0; padding-left:20px; color:#cbd5e1; }
    .steps li { margin-bottom:8px; }
    .warn { border-left:3px solid #f59e0b; padding:10px 14px; background:rgba(245,158,11,.1); border-radius:8px; color:#fde68a; font-size:.9rem; margin-top:14px; }
    .footer { text-align:center; color:var(--muted); font-size:.82rem; margin-top:32px; }
    .footer a { color:var(--accent); text-decoration:none; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <img src="/icon.svg" alt="OverlayLex Logo" />
      <div>
        <h1>OverlayLex 枭熊汉化 <span class="badge">v${pkg.version}</span></h1>
        <p>为 Owlbear Rodeo 主站、房间及常用第三方扩展（含 Smoke &amp; Spectre 5.x）提供中文覆盖翻译。</p>
      </div>
    </div>

    <div class="recommend" id="rec-box">
      <h2 id="rec-title">正在识别您的浏览器...</h2>
      <p id="rec-desc" style="margin:0 0 14px;color:#cbd5e1;"></p>
      <a id="rec-btn" class="btn btn-primary" href="/overlaylex.user.js">一键安装油猴脚本</a>
    </div>

    <div class="grid">
      <div class="card">
        <div>
          <h3>Microsoft Edge（推荐）</h3>
          <p>官方 Edge 扩展商店一键安装，无需油猴，自动更新且支持跨域扩展 iframe。</p>
        </div>
        <a class="btn btn-primary" href="https://microsoftedge.microsoft.com/addons/detail/dpahikojbecgfmpiokgieikahiadlbkd" target="_blank" rel="noopener">前往 Edge 商店安装</a>
      </div>
      <div class="card">
        <div>
          <h3>Firefox（推荐）</h3>
          <p>官方 Firefox AMO 商店一键安装，支持桌面端与 Firefox for Android。</p>
        </div>
        <a class="btn btn-primary" href="https://addons.mozilla.org/en-US/firefox/addon/overlaylex-%E6%9E%AD%E7%86%8A%E6%B1%89%E5%8C%96/" target="_blank" rel="noopener">前往 Firefox 商店安装</a>
      </div>
      <div class="card">
        <div>
          <h3>Chrome / 其他浏览器（油猴版）</h3>
          <p>先安装 Tampermonkey 或 ScriptCat（脚本猫），再点击下方按钮自动弹窗安装并自动更新。</p>
        </div>
        <a class="btn btn-ghost" href="/overlaylex.user.js">一键安装油猴脚本 (.user.js)</a>
      </div>
    </div>

    <div class="steps">
      <h2>Chrome 油猴版 3 步安装说明</h2>
      <ol>
        <li>在 Chrome 中安装脚本管理器：<a style="color:var(--accent)" href="https://www.tampermonkey.net/" target="_blank" rel="noopener">Tampermonkey（篡改猴）</a> 或 <a style="color:var(--accent)" href="https://docs.scriptcat.org/" target="_blank" rel="noopener">ScriptCat（脚本猫）</a>（Chrome 120+ 请在扩展详情页开启“允许运行用户脚本”或开发者模式）。</li>
        <li>点击本页的 <strong>一键安装油猴脚本</strong>，在弹出的脚本管理器页面点击“安装”。</li>
        <li>打开 <a style="color:var(--accent)" href="https://www.owlbear.rodeo/" target="_blank" rel="noopener">Owlbear Rodeo</a>，页面右下角出现 <strong>译</strong> 悬浮球即生效；词典包由云端静态节点自动同步，无需重装脚本。</li>
      </ol>
      <div class="warn">
        <strong>重要提示：</strong>使用 OverlayLex 时，请务必<strong>关闭浏览器自带的“网页自动翻译”</strong>，否则可能导致页面报错或布局错乱。首次冷启动如遇网络波动，点击右下角“译”悬浮球中的“更新云端词典”即可重试。
      </div>
    </div>

    <div class="footer">
      OverlayLex · <a href="https://github.com/ZJHSteven/OverlayLex" target="_blank" rel="noopener">GitHub 仓库</a> · <a href="/manifest" target="_blank" rel="noopener">云端词典状态 (/manifest)</a>
    </div>
  </div>
  <script>
    (function () {
      var ua = navigator.userAgent || "";
      var title = document.getElementById("rec-title");
      var desc = document.getElementById("rec-desc");
      var btn = document.getElementById("rec-btn");
      if (/Edg\//i.test(ua)) {
        title.textContent = "检测到您正在使用 Microsoft Edge";
        desc.textContent = "推荐直接从 Microsoft Edge 官方扩展商店一键安装，免装油猴，自动更新。";
        btn.textContent = "立即前往 Edge 商店安装";
        btn.href = "https://microsoftedge.microsoft.com/addons/detail/dpahikojbecgfmpiokgieikahiadlbkd";
        btn.target = "_blank";
      } else if (/Firefox\//i.test(ua)) {
        title.textContent = "检测到您正在使用 Firefox";
        desc.textContent = "推荐直接从 Firefox 官方 AMO 商店一键安装，免装油猴，自动更新。";
        btn.textContent = "立即前往 Firefox 商店安装";
        btn.href = "https://addons.mozilla.org/en-US/firefox/addon/overlaylex-%E6%9E%AD%E7%86%8A%E6%B1%89%E5%8C%96/";
        btn.target = "_blank";
      } else {
        title.textContent = "检测到您正在使用 Chrome 或其他 Chromium 浏览器";
        desc.textContent = "推荐通过 Tampermonkey（篡改猴）或 ScriptCat（脚本猫）一键安装自托管油猴版，国内直连并自动更新。";
        btn.textContent = "一键安装油猴脚本 (.user.js)";
        btn.href = "/overlaylex.user.js";
      }
    })();
  </script>
</body>
</html>
`;
fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
console.log(`Built Cloudflare Workers Static Assets in src/worker/public/ (${copiedPackages} packages + manifest + userscript + SVG/PNG icons + landing page)`);
