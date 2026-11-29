# docx-polisher

一套核心引擎、双端共用的 Word（`.docx`）高保真公文/专业文档审校、多模板规范排版与并发 AI 润色 Monorepo，同时提供 **DeepSeek Harness Desktop 插件** 与 **WPS Office JS 加载项（Windows + 政企/信创 Linux）**。

## Monorepo 结构

- [`packages/core`](./packages/core) (`@docx-polisher/core`)：宿主机无关核心引擎（同构 OOXML 读写与修订引擎、多模板定义与参考 `.docx` 提取、纯内存快照体检与打分、3 路并发 AI 审校引擎与 OpenAI 兼容传输层、存储无关模板注册表）。
- [`packages/dsh`](./packages/dsh) (`docx-polisher`)：DeepSeek Harness Desktop 插件（依赖 `dsh-better-sidebar`），提供 Word 原版预览 + 独立滚动 Scroll-Spy 审阅窗格、左右原文对照、划词 AI 浮窗及 `docx_inspect` / `docx_format` / `docx_optimize` Agent 工具。
- [`packages/wps`](./packages/wps) (`@docx-polisher/wps-addin`)：WPS Office 文字加载项（顶部「公文润色」Ribbon + 右侧 TaskPane 任务窗格），直接调用 WPS 原生修订（`TrackRevisions`）、批注（`Comments`）、段落跳转与原生样式排版，支持离线单机与内网 HTTP 分发。

## 常用开发与打包命令

```bash
# 安装全部工作区依赖
pnpm install

# 全仓类型检查、构建与单元测试
pnpm run typecheck
pnpm run build
pnpm run test

# 一键导出 DSH 插件包 (.tgz) 与 WPS 离线/内网分发包 (.zip) 至 release/
pnpm run pack:all

# 浏览器预览 WPS 任务窗格（内置示例公文 Mock 模式）
pnpm run dev:wps
```

## 安装说明

- **DSH Desktop**：在应用内 **插件 → 添加插件** 安装 `release/docx-polisher-*.tgz`（需先启用 `dsh-better-sidebar >= 0.25.0`），或运行 `packages/dsh/scripts/install-desktop.ps1`。
- **WPS Office**：解压 `release/docx-polisher-wps-*.zip`，按 [`packages/wps/README.md`](./packages/wps/README.md) 执行 Windows PowerShell / Linux Bash 一键安装脚本，或按 `publish-intranet.xml` 部署到内网静态服务。
