# 部署说明

项目：项目巡检工单看板（Vite + React + TS 单页应用，数据存浏览器 IndexedDB，无后端）
产物目录：`dist/`

## 0. 前置检查

```powershell
node -v            # 需要 18+，当前开发环境是 26
npm ci             # 按 package-lock.json 安装
npm run build      # 必须本地先通过再谈部署
npm run preview    # 可选，本地预览 dist 产物
```

注意事项：

- 本机当前 **未检测到 git 命令**（`git` 不在 PATH），推 GitHub 前先安装：`winget install --id Git.Git -e`，装完重开终端执行 `git --version` 确认。
- `.gitignore` 已提供，`node_modules`、`dist`、`.env` 都不会进仓库；不要手动 `git add -f` 这些目录。
- `VITE_DEEPSEEK_KEY` 是**构建时**注入的：改了 `.env` 必须重新 build，部署平台要在环境变量里配置后重新部署。
- 以 `VITE_` 开头的变量会被 Vite 打进前端 JS，任何人打开 F12 都能看到。**公开仓库 / 公开站点不要放真实 key**，正式环境应改为后端代理转发（或用免费额度测试后立即轮换）。

---

## 1. 部署到 Vercel

### 方式 A：Git 仓库导入（推荐）

1. 先把代码推到 GitHub / GitLab（命令见第 2 节第 1 步）。
2. 打开 https://vercel.com/new，选择该仓库。
3. Vercel 会自动识别 Vite，一般无需手改；确认：
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Environment Variables 里按需添加 `VITE_DEEPSEEK_KEY`（Production / Preview 都勾选）。
5. Deploy，之后每次 push 到 `main` 自动重新部署。

### 方式 B：CLI 直接发

```powershell
npm i -g vercel
vercel login
vercel                # 首次会询问项目名/目录，生成预览环境
vercel --prod         # 发布生产环境

# 配置环境变量（配置后需要重新 vercel --prod 才生效）
vercel env add VITE_DEEPSEEK_KEY production
vercel env add VITE_DEEPSEEK_KEY preview
```

### vercel.json 说明

```json
{
  "framework": "vite",
  "installCommand": "npm install",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

- `framework` / `buildCommand` / `outputDirectory`：告诉 Vercel 这是 Vite 项目、产物在 `dist`。
- `rewrites`：单页应用兜底，任意路径回落到 `index.html`（Vercel 会先匹配真实静态文件，所以 `/assets/*` 不受影响）。当前没有前端路由，保留它是为了以后加路由不 404。
- Vercel 部署**不需要**设置 base，根路径访问 `/` 即可；如果绑定了子路径反向代理才需要额外处理。

---

## 2. 部署到 GitHub Pages

### 路径规则（最关键的一条）

GitHub Pages 的地址是 `https://<用户名>.github.io/<仓库名>/`，所以资源的 base 必须是 `/<仓库名>/`，而不是默认的 `/`。项目页配置错 base 的典型现象就是**页面白屏、控制台一堆 404**。

| 部署形态 | 访问地址 | base |
| --- | --- | --- |
| 项目页 | `https://<用户名>.github.io/<仓库名>/` | `/<仓库名>/` |
| 用户主页（仓库名就是 `<用户名>.github.io`） | `https://<用户名>.github.io/` | `/` |
| 自定义域名 | `https://your-domain.com/` | `/` |

本项目**没有改 vite.config.ts**，建议用命令行参数覆盖 base（已实测）：

```powershell
npm run build -- --base=/<仓库名>/
```

构建后 `dist/index.html` 里的资源会变成 `/仓库名/assets/xxx.js`，可自行打开确认：

```powershell
Select-String -Path dist\index.html -Pattern "assets"
```

⚠️ `<仓库名>` 必须和 GitHub 上仓库名**完全一致**（区分大小写），例如仓库是 `trae-insp-board` 就写 `/trae-insp-board/`。

### 方案 A：GitHub Actions（推荐，不用本地推产物）

在仓库里新建 `.github/workflows/deploy.yml`：

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build -- --base=/${{ github.event.repository.name }}/
        env:
          VITE_DEEPSEEK_KEY: ${{ secrets.VITE_DEEPSEEK_KEY }}
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

然后在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
`VITE_DEEPSEEK_KEY` 在 **Settings → Secrets and variables → Actions** 里添加；公开仓库建议不要加（见第 0 节的安全提示），不配就走模拟摘要。

### 方案 B：本地构建后手动推 gh-pages 分支

分步命令（PowerShell，在项目根目录执行，**均未实际执行过**）：

```powershell
# 1. 初始化仓库并提交源码（.gitignore 已排除 node_modules / dist / .env）
git init
git add .
git commit -m "chore: init insp-board"
git branch -M main
git remote add origin https://github.com/<用户名>/<仓库名>.git
git push -u origin main

# 2. 按子路径构建，注意替换仓库名
npm run build -- --base=/<仓库名>/

# 3. 把 dist 发布到 gh-pages 分支
npm i -D gh-pages
npx gh-pages -d dist --dotfiles
```

第 3 步等价的手工版本（不想加依赖时用）：

```powershell
cd dist
git init
git add -A
git commit -m "deploy: $(Get-Date -Format yyyy-MM-dd)"
git branch -M gh-pages
git remote add origin https://github.com/<用户名>/<仓库名>.git
git push -f origin gh-pages
cd ..
Remove-Item -Recurse -Force dist\.git   # 清掉临时仓库，避免后续构建/提交互相干扰
```

最后在仓库 **Settings → Pages** 里把 Source 设为 **Deploy from a branch**，分支选 `gh-pages`、目录选 `/ (root)`，保存后等 1~2 分钟访问 `https://<用户名>.github.io/<仓库名>/`。

### GitHub Pages 注意事项

- `dist/` 是构建产物，已被 `.gitignore` 忽略，只存在于 gh-pages 分支或 Actions artifact，不要提交到 `main`。
- `.env` 已被忽略；手动构建时本机 `.env` 里的 key 会被打进发布产物，公开站点等于公开 key。
- Pages 只托管静态文件，**AI 小结里的 DeepSeek 请求是浏览器直连**：若被 CORS 拦截，卡片会显示「摘要生成失败」，需要自建代理（Vercel Serverless / Cloudflare Worker）再调用。
- 以后若引入 react-router 等前端路由，直接访问子路径会 404，需要改用 hash 路由，或在构建后把 `index.html` 复制为 `404.html`。
- 用自定义域名时 base 要改回 `/`：`npm run build`（不带 `--base`），并在 `public/CNAME` 写入域名，同时重新构建。
- 仓库名 / 大小写改动后，`--base` 和 Actions 里的 `github.event.repository.name` 会自动跟随，但手动方案的命令需要同步修改。

---

## 3. 常见问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 部署后白屏，控制台 404 `/assets/index-xxx.js` | base 不是 `/<仓库名>/` | 用 `npm run build -- --base=/<仓库名>/` 重新构建发布 |
| 资源 404 但路径里带仓库名 | 仓库名大小写与命令不一致 | 严格按 GitHub 仓库名大小写重写 `--base` |
| 改了 key 但线上仍是模拟摘要 | `.env` 是构建时读取，且 Vercel/Pages 需重新构建 | 配好环境变量后重新部署；本地改动需重启 `npm run dev` |
| AI 小结报「摘要生成失败」 | key 无效 / 余额不足 / 浏览器 CORS | 先看错误卡片里的 HTTP 状态；生产建议走服务端代理 |
| 刷新子路由 404（未来加路由后） | Pages 无服务端重写 | 改 hash 路由，或构建后复制 `404.html` |
| Vercel 构建产物目录不对 | Output Directory 被改成 `public` | 改回 `dist`，vercel.json 已固定 |
