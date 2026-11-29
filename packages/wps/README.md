# @docx-polisher/wps-addin

面向 **WPS Office 文字（Writer）** 的公文润色、逻辑核实、全文校稿与多模板规范排版加载项，支持 **Windows 桌面端** 与 **政企 / 信创 Linux（统信 UOS、银河麒麟）**，支持 **本地离线安装** 与 **内网 HTTP 静态分发**。

## 核心功能

1. **顶部功能区「公文润色」Tab + 右侧审校任务窗格（TaskPane）**
2. **选区审校**：同步 WPS 当前划选文本，支持润色 / 校稿 / 核实 / 自定义指令，字符级 Diff 预览，一键 **写入 WPS 原生修订+批注**、**仅加批注** 或 **直接替换**。
3. **全篇并发 AI 审阅**：3 路并发分批扫描全篇长文档（不截断），精简审阅卡片支持点击自动跳转到 WPS 对应段落、按需展开 `对比 ▾`，支持单条或一键全部写入原生修订。
4. **多模板规范体检与一键排版**：内置 **GB/T 9704 党政公文**、**学术论文**、**企业报告** 模板，支持自定义参数编辑及直接选择参考 `.docx` 文件自动提取模板；一键批量修正页边距、标题序数、字体字号、行距缩进、中文标点与成文日期。
5. **模型设置与配置迁移**：支持 DeepSeek、硅基流动、OpenAI、本地 Ollama 等任意 OpenAI 兼容接口，支持连通性测试及配置/模板 JSON 导出导入（导出自动脱敏 API Key）。

## 部署与安装方式

### 方式一：Windows 离线一键安装

解压分发包 `docx-polisher-wps-<version>.zip` 后，在 PowerShell 中运行：

```powershell
powershell -ExecutionPolicy Bypass -File .\install-scripts\install-wps-windows.ps1
```

> 若使用 **WPS 个人免费版** 且重启后顶部未出现「公文润色」标签，请加 `-EnableOemLocalServer` 参数重新执行，以自动在 `oem.ini` 中启用本地 `publish.xml` 加载项服务。

### 方式二：政企 / 信创 Linux（UOS / 银河麒麟）离线安装

```bash
chmod +x ./install-scripts/install-wps-linux.sh
./install-scripts/install-wps-linux.sh
```

### 方式三：内网 HTTP 静态集中分发（适合单位批量下发）

1. 将构建产物 `dist/`（不含 `install-scripts/`）部署到内网任意 Nginx / IIS / 静态文件服务器，例如 `http://192.168.1.10:8080/docx-polisher/`。
2. 编辑 `publish-intranet.xml`，将 `url` 改为实际部署地址，并将其托管为内网 `publish.xml`。
3. 在终端 WPS 的 `oem.ini` 中配置 `[Server]` -> `JSPluginsServer=http://192.168.1.10:8080/publish.xml`，重启 WPS 即可自动拉取更新。

## 无 WPS 环境下的浏览器预览

运行 `pnpm --filter @docx-polisher/wps-addin dev` 或直接在浏览器中打开构建产物 `dist/taskpane.html`，插件会自动切换为 **浏览器预览模式**（内置示例公文 Mock 文档），可直接体验体检打分、一键排版、参考 `.docx` 模板提取与 AI 接口联调。
