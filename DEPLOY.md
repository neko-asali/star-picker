# 部署保姆级教程

> 本笔记按「你需要完成的每一步」整理，按顺序打勾即可完成部署。推荐部署到 **Vercel**（Next.js 官方平台，免费额度够用）。

> ⚠️ **安全提醒**：请勿在本文档中粘贴真实的 Mux Token、API Key 等密钥。密钥只写在本地 `.env.local` 或 Vercel 的 Environment Variables 中，且不要提交到 Git。

---

## 一、部署前准备（必做）

### 1.1 你需要有的账号与工具

- [ ] **GitHub 账号**（用于放代码，Vercel 从 GitHub 拉取）
- [ ] **Vercel 账号**（https://vercel.com 用 GitHub 登录即可）
- [ ] **Mux 账号**（https://www.mux.com 注册，视频转码与播放依赖它）
- [ ] 本机已安装 **Node.js 18+**（用于本地先跑通、或自建部署时用）
- [ ] （可选）**OpenAI API Key**（仅当要用「生成 AI 摘要」时）

---

### 1.2 把代码推到 GitHub

1. 在 GitHub 新建一个仓库（例如 `star-picker` 或 `loom-clone`），**不要**勾选「Initialize with README」。
2. 在本地项目根目录（`screen-recorder-main` 这一层，即包含 `package.json` 的目录）打开终端，执行：

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/neko-asali/star-picker.git
git push -u origin main
```

- [ ] 我已把代码推送到 GitHub，并能在网页上看到仓库里的文件。

---

## 二、在 Mux 后台拿到密钥（必做）

视频上传、转码、播放都依赖 Mux，必须先拿到一对 **Token ID** 和 **Token Secret**。

### 2.1 登录 Mux

1. 打开 https://dashboard.mux.com
2. 用邮箱注册或登录。

### 2.2 创建 API Token

1. 左侧菜单进入 **Settings** → **Access Tokens**（或 **API Access Tokens**）。
2. 点击 **Generate new token**（或 **Create token**）。
3. 配置：
   - **Name**：随便填，如 `Production` 或 `StarPicker`。
   - **Permissions**：只勾选 **Mux Video** 的 **Read & Write**（读写），其它不勾（最小权限）。
   - **Environment**：选 **Production**（生产）或 **Master**（看 Mux 界面文案）。
4. 生成后，**立刻复制**（只显示一次）：
   - **Token ID**（一串英文字符）
   - **Token Secret**（Secret Key）
   - 若 Mux 后台有 **Environment key**，也一并记下备用（部分接口可能用到）。

- [ ] 我已保存好 **MUX_TOKEN_ID** 和 **MUX_TOKEN_SECRET**，并妥善保管。

> ⚠️ Token Secret 只显示一次，请马上复制到记事本或密码管理器。不要提交到 Git。

---

## 三、环境变量清单（部署时要用）

把这些变量在「本地」和「Vercel」里都配好（本地用于自测，Vercel 用于线上）。

| 变量名                   | 必填     | 说明                     | 示例 / 从哪里拿                                   |
| --------------------- | ------ | ---------------------- | ------------------------------------------- |
| `MUX_TOKEN_ID`        | ✅ 必填   | Mux API Token 的 ID     | Mux Dashboard → Access Tokens 里复制           |
| `MUX_TOKEN_SECRET`    | ✅ 必填   | Mux API Token 的 Secret | 同上，生成时复制                                |
| `NEXT_PUBLIC_APP_URL` | ✅ 生产必填 | 网站正式访问地址，用于直传 CORS     | 生产填 `https://你的项目.vercel.app` 或自定义域名     |
| `OPENAI_API_KEY`      | 可选     | 仅「生成 AI 摘要」需要          | 当前代码使用 OpenAI；若改用火山引擎 GLM 需改 `actions.ts` 中 AI 调用 |

- [ ] 我已知道每个变量含义，并准备好了 Mux 的 ID 和 Secret。

---

## 四、本地先跑通（推荐，便于排查问题）

在部署到线上前，建议本地先能录屏、上传、播放。

### 4.1 创建本地环境变量文件

在项目根目录（和 `package.json` 同级）新建文件：**.env.local**

内容示例（把占位符换成你的真实值）：

```env
# Mux 视频服务（必填）
MUX_TOKEN_ID=你的_Token_ID
MUX_TOKEN_SECRET=你的_Token_Secret

# 本地开发可不填，填了也建议用 * 或 http://localhost:3000，否则直传可能被 CORS 拦截
# NEXT_PUBLIC_APP_URL=http://localhost:3000

# AI 摘要（可选，不填则播放页「生成 AI 摘要」会失败）
# OPENAI_API_KEY=sk-xxx
```

- [ ] 我已创建 `.env.local` 并填入 `MUX_TOKEN_ID` 和 `MUX_TOKEN_SECRET`。

### 4.2 安装依赖并启动

在项目根目录执行：

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:3000：

- [ ] 能打开首页，点击「Start Recording」能选屏幕并录制。
- [ ] 停止录制后点「Upload & Share」，能上传并在转码完成后跳转到播放页。
- [ ] 播放页能正常播放、有字幕（若转码完成）。

若任一步失败，先看终端或浏览器控制台报错；常见问题见本文「七、常见问题」。

---

## 五、部署到 Vercel（推荐）

### 5.1 用 Vercel 连接你的 GitHub 仓库

1. 打开 https://vercel.com 并登录（建议用 GitHub 登录）。
2. 点击 **Add New…** → **Project**。
3. 在 **Import Git Repository** 里选择你刚推送的仓库（例如 `star-picker`）。
4. 若提示要配置 **Vercel for GitHub**，按提示授权 Vercel 访问该仓库。
5. 进入「Configure Project」页面，先不要点 Deploy。

- [ ] 我已选好仓库，并停在 Configure Project 页面。

### 5.2 配置构建与根目录

1. **Root Directory**（重要）：
   - 若仓库**根目录**就是 Next 项目（打开仓库就能看到 `package.json`、`app` 文件夹），这里**留空**。
   - 若仓库根目录下还有一层或两层文件夹才是 Next 项目（例如 `StarPicker` 仓库里是 `screen-recorder-main/screen-recorder-main`），点击 **Edit**，把 Root Directory 填成**从仓库根到包含 package.json 的那一层**，例如：`screen-recorder-main/screen-recorder-main` 或 `screen-recorder-main`（以你实际结构为准）。填错会报错「找不到 package.json」。
2. **Framework Preset**：保持 **Next.js**（一般会自动识别）。
3. **Build Command**：留空或保持 `next build`。
4. **Output Directory**：留空（Next 默认）。
5. **Install Command**：留空或 `npm install`。

- [ ] 我已确认根目录和构建命令正确。

### 5.3 添加环境变量（关键）

在 **Environment Variables** 区域，逐条添加：

| Name | Value | 环境 |
|------|--------|------|
| `MUX_TOKEN_ID` | 你的 Mux Token ID | Production / Preview / Development 都勾选 |
| `MUX_TOKEN_SECRET` | 你的 Mux Token Secret | 同上 |
| `NEXT_PUBLIC_APP_URL` | 你的线上地址（见下） | 仅 **Production** 勾选 |

**NEXT_PUBLIC_APP_URL 怎么填：**

- 第一次部署：先填 Vercel 给的默认域名，例如 `https://你的项目名.vercel.app`（部署成功后可在 Vercel 项目页 **Domains** 里看到）。
- 若你已有自定义域名并在 Vercel 里绑定了，就填 `https://你的自定义域名`。

Preview / Development 可以**不填** `NEXT_PUBLIC_APP_URL`，这样会使用代码里的默认 `*`，预览分支和本地开发的上传也能用。

- [ ] 我已添加 `MUX_TOKEN_ID`、`MUX_TOKEN_SECRET`。
- [ ] 我已在 **Production** 环境添加 `NEXT_PUBLIC_APP_URL`，值为正式访问地址。

### 5.4 触发部署

1. 点击 **Deploy**。
2. 等待构建和部署完成（约 1～3 分钟）。
3. 部署成功后，会显示 **Visit** 链接，点开即你的线上站点。

- [ ] 部署成功，我能打开 Visit 链接并看到首页。

### 5.5 部署后必做：确认 CORS 与直传

1. 打开 Vercel 项目 → **Settings** → **Environment Variables**。
2. 确认 **Production** 里有 `NEXT_PUBLIC_APP_URL`，且值**没有**多余斜杠，例如：
   - ✅ `https://你的项目.vercel.app`
   - ❌ `https://你的项目.vercel.app/`
3. 用**无痕窗口**打开你的线上首页，做一次「开始录制 → 停止 → 上传并分享」：
   - 若上传后能跳转到播放页并正常播放，说明直传和 CORS 正常。
   - 若上传时报错或一直转圈，请检查浏览器控制台是否有 CORS 相关报错，并确认 `NEXT_PUBLIC_APP_URL` 与当前访问的域名完全一致（含 https）。

- [ ] 我已在线上完成一次录屏并成功上传、播放。

---

## 六、可选：自定义域名 + OpenAI 摘要

### 6.1 绑定自定义域名（可选）

1. Vercel 项目页 → **Settings** → **Domains**。
2. 输入你的域名（如 `app.你的域名.com`），按提示在域名服务商处添加 CNAME 或 A 记录。
3. 生效后，回到 **Environment Variables**，把 **Production** 的 `NEXT_PUBLIC_APP_URL` 改为 `https://app.你的域名.com`（与你在 Domains 里填的一致）。
4. 重新部署一次（**Deployments** → 最新一次 → **Redeploy**），或等下次 git push 自动部署。

- [ ] （可选）我已绑定自定义域名并更新了 `NEXT_PUBLIC_APP_URL`。

### 6.2 开启「生成 AI 摘要」（可选）

1. 在 https://platform.openai.com 创建 API Key。
2. Vercel 项目 → **Settings** → **Environment Variables**，新增：
   - Name：`OPENAI_API_KEY`
   - Value：你的 OpenAI API Key
   - 环境：勾选 Production（若预览环境也要用可勾选 Preview）。
3. 保存后，**重新部署**一次（Redeploy 或 push 一次代码），环境变量才会生效。
4. 在播放页对已转码、已有字幕的视频点击「Generate AI Summary」，应能正常生成。

- [ ] （可选）我已配置 `OPENAI_API_KEY` 并重新部署，AI 摘要功能正常。

---

## 七、部署验收清单（自检）

- [ ] 线上首页能打开，样式正常。
- [ ] 能选择屏幕/窗口并开始录制，有实时预览。
- [ ] 停止录制后能看到「Recording Ready」，点击「Upload & Share」能上传。
- [ ] 上传后能跳转到播放页（或先到 dashboard 再点进去），视频能播放。
- [ ] 播放页有字幕（转码完成后）、能分享链接、能下载 MP4（若为 Plus 档位）。
- [ ] （若配置了 OpenAI）播放页「Generate AI Summary」能生成标题/摘要/标签。
- [ ] 无痕窗口下再测一遍上传与播放，确认无 CORS 问题。

---

## 八、常见问题

### 上传后一直转圈 / 报错

- **CORS**：确认 Production 的 `NEXT_PUBLIC_APP_URL` 与你**当前访问的 URL 完全一致**（例如都是 `https://xxx.vercel.app`，且没有多一个 `/`）。
- **Mux Token**：确认 `MUX_TOKEN_ID` 和 `MUX_TOKEN_SECRET` 在 Vercel 里填对、没有多余空格，且该 Token 有 **Mux Video Read & Write** 权限。

### 播放页「视频不存在或已删除」

- 一般是 playbackId 无效或 Mux 上该资产已删。用「我的录制」里正常列出的视频链接再试。

### AI 摘要点完没反应 / Try Again

- 确认已配置 `OPENAI_API_KEY` 并**重新部署**。
- 确认该视频已转码完成且**已有自动字幕**（播放页右侧有逐字稿后再点生成摘要）。

### 本地可以、线上不行

- 先对比：本地用 `.env.local`，线上用 Vercel 的 Environment Variables；变量名必须一致。
- 改完环境变量后，在 Vercel 里 **Redeploy** 一次才会生效。

### 根目录在子文件夹（如 screen-recorder-main）

- 在 Vercel 的 **Configure Project** 里把 **Root Directory** 设为该子目录，否则会找不到 `package.json` 导致构建失败。

---

## 九、简要流程回顾（只做部署时照着做）

1. 代码推到 GitHub。
2. Mux 后台创建 Token，拿到 **Token ID** 和 **Token Secret**。
3. Vercel → New Project → 选仓库 → Root 选对 → 添加环境变量（MUX 两个 + Production 的 NEXT_PUBLIC_APP_URL）→ Deploy。
4. 部署完成后把 `NEXT_PUBLIC_APP_URL` 设为 Visit 链接的域名（或你的自定义域名）。
5. 线上打开首页，录一段并上传，确认能播放。
6. （可选）绑自定义域名、配 OPENAI_API_KEY 并 Redeploy。

按本笔记从上到下打勾完成，即可完成部署。若某一步报错，先看「八、常见问题」和终端/浏览器控制台的具体报错信息。

---

## 十、部署测试记录（可选）

用于记录本次部署与自测结果，方便排查问题。

| 项目       | 结果 |
| ---------- | ---- |
| 本地 `npm run build` | ✅ 已通过（Next.js 16.1.6，Turbopack） |
| 本地 `npm run dev` 录屏上传播放 | 请在浏览器打开 http://localhost:3000 自测 |
| Vercel 部署是否成功   |  |
| 线上录屏上传播放      |  |
| 备注（错误信息、域名等） |  |
