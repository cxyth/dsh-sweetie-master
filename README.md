# 傻瓜大师（DSH 本地截图答题插件）

面向《我的小傻瓜》智慧达人每日答题的本地辅助工具。在 DeepSeek Harness 的侧栏底部点击 **傻瓜大师**，打开面板后即可截图、识别题目并查看题库匹配出的建议答案。

所有处理都在本机完成：不调用大模型，不访问外部网络，不上传截图或 OCR 文字。

## 使用

1. 让游戏题目显示在当前桌面可见的位置。
2. 在 DSH 侧栏底部点击 **傻瓜大师**，打开浮层面板。
3. 点击 **截图** 后屏幕会立即冻结成一个全屏选区，顶部显示「拖动鼠标框选题目 · 方向键移动 / Shift+方向键缩放 / Enter 确认 · Esc 或右键取消」。
4. 用鼠标拖选题目文字（也可以只用键盘：方向键移动默认选区，Shift+方向键缩放，Enter 确认），松开或确认后插件自动执行：
   - Windows 本地 OCR（`zh-Hans-CN`）识别选区文字；
   - 字符 unigram / bigram TF-IDF 向量索引检索内置题库；
   - 面板显示 **建议答案**、匹配题目、置信度与候选匹配。
5. 如果 OCR 有错字，可以在「OCR 识别文字（可修正）」中修改，然后点击 **按文字重新匹配**。
6. 点击 **再截一题** 继续下一题；点击标题栏的 **结束** 关闭面板并退出当前工作流。截图选区打开时可按 `Esc` 或右键取消。

**选择图片** 是备用入口：可选择已裁剪好的 PNG / JPEG 题目截图，其余识别和匹配流程相同。

“截图”会取点击瞬间的当前屏幕，因此请先让题目画面保持可见；如果 DSH 面板遮住了题目，请先挪开或调整窗口位置再点击。

## 环境要求

- Windows 10 / 11。
- DeepSeek Harness `0.3.0-rc.3`（manifest 的 `engines.dsh` 为 `^0.3.0-rc.3`）。
- 安装 Windows 的「中文（简体）」OCR 语言功能。在 Windows 设置 → 时间和语言 → 语言和区域 → 中文（简体）→ 语言选项中确认已安装光学字符识别（OCR）组件。
- 不需要 Node 依赖安装、Python、联网服务或模型 API Key。

截图选区是一个临时的原生 Windows 全屏窗口。请保持桌面已解锁；独占全屏、受保护内容或部分硬件叠加画面可能被系统截成黑色。

## 匹配方式

题库文件：[data/qbank.txt](data/qbank.txt)，取自工作区的《我的小傻瓜-智慧达人题库.txt》，原文件未改动。

解析规则：每行 `编号、题目<至少两个空格>答案`。题库中少量单空格分隔的条目会自动回退为单空格切分；题目内部自带的单空格不会被误切。当前文件 775 行全部解析，3 条完全重复的题目合并后得到 772 个不重复条目。

匹配索引在插件激活时一次性构建到内存中：

- 归一化：NFKC、转小写，去掉空白与标点；
- 特征：字符 unigram + bigram；
- 权重：TF-IDF，文档向量做 L2 归一化；
- 检索：对完整 OCR 文本、单行和相邻 1–3 行窗口分别做向量点积 / 余弦相似度，并用文档向量覆盖率补偿截图中额外的游戏界面文字；取每个题库条目的最好得分；
- 排序：`0.5 × cosine + 0.5 × coverage`，返回 Top 5 候选并给出高 / 中 / 低置信度。

向量检索实测远低于 1 ms（本机 Node 24，题库 772 条）；Windows OCR 一次约 0.5 秒（1200×520 测试图）。

更新题库时，替换 `data/qbank.txt` 并在插件管理器中重新加载 / 重启 DSH 即可。格式不合法或为空的条目会被跳过，状态接口会报告 `skippedLines`。

## 目录

| 文件 | 作用 |
|---|---|
| `index.js` | Host 插件：`/status`、`/screenshot`、`/ocr`、`/match` 四个仅本机 owner 可用的路由 |
| `client.js` | Web Client 插件：侧栏入口、浮层答题面板、本地化文案与主题样式 |
| `lib/matcher.js` | 题库解析、TF-IDF 向量索引与匹配 |
| `scripts/capture.ps1` | 原生 Windows 冻结屏幕框选，支持鼠标与键盘选区（含 `-Rect` / `-AutoSelect` 自动化测试入口） |
| `scripts/ocr.ps1` | Windows.Media.Ocr 中文识别桥接 |
| `data/qbank.txt` | 内置题库 |
| `locale/*.json` | 插件管理器的中英文标题、说明 |
| `icon.svg` | 插件图标 |
| `tests/` | Node 内置测试运行器测试与 OCR 测试图 |

## 验证

```powershell
node --test tests/matcher.test.mjs tests/host.integration.test.mjs tests/client-module.test.mjs tests/manifest.test.mjs
```

测试覆盖：题库解析与去重、单空格 / 多空格分隔、UI 噪声与 OCR 错字容错、换行窗口、打分性能、四个路由的注册与鉴权属性、`/status`、`/match`、真实 `/ocr` 识别测试图并匹配答案、客户端模块与中英文字典键一致性、manifest / icon / 本地化展示信息、内置题库与原始题库一致性。

## 已知边界

- OCR 与截图仅支持 Windows；在其他系统上 `/screenshot`、`/ocr` 会返回 `unsupported-platform`，`/match` 仍可用。
- 这是基于字符 n-gram 的**词面向量匹配**，不是语义大模型；OCR 错字很多或题目完全不在题库中时会显示低置信度，并保留 Top 5 候选供对照。
- 每次只处理一张题目截图。OCR 可能把同一行左右两列内容只识别其中一列，因此框选时请尽量只包住题干。
- 选区窗口是临时 PowerShell 进程，最长等待 120 秒；超时或被结束时 Windows 会关闭该窗口。
- 匹配索引在插件激活时建立，修改题库文件后需要重新加载插件。

## 分享到 GitHub、在其他电脑安装

这个插件目录本身就是可发布的 DSH bundle 根目录：`package.json`、`cordis.patch.yml`、`client.js` 和运行时资源都在同一层；没有构建步骤，也没有第三方依赖。把 **`dsh-wisdom-quiz` 目录作为独立 Git 仓库的根目录** 最省事（GitHub 仓库根目录下必须能直接看到 `package.json`）。

### 发布到 GitHub

在 GitHub 上新建一个空仓库后，在本目录执行：

```powershell
git init
git checkout -b main
git add .
git commit -m "feat: 傻瓜大师 v1.1.0"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
git tag v1.1.0
git push origin v1.1.0
```

也可以把仓库 ZIP 或打包目录作为 GitHub Release 附件。当前 `package.json` 已声明 MIT 许可，并附有 `LICENSE` 文件；发布前可把版权人改成你的名字或 GitHub 用户名。

### 朋友安装

**方式 A：DSH 直接填写 GitHub 地址（最省事）**

在 DSH 的 **插件 → 添加插件** 中填入仓库地址，例如：

```text
https://github.com/<你的用户名>/<仓库名>.git
```

也可以使用 pnpm 的简写 `github:<你的用户名>/<仓库名>`。安装并启用后，侧栏底部会出现 **傻瓜大师**。此方式需要朋友的电脑能访问 GitHub，并安装了 Git。

**方式 B：先 clone，再把本地目录交给 DSH（方便 `git pull` 更新）**

```powershell
git clone https://github.com/<你的用户名>/<仓库名>.git
```

把 clone 下来、包含 `package.json` 的那层目录的绝对路径填到 **添加插件**。更新时在目录里执行 `git pull`，再在 DSH 插件页把该 bundle 关闭后重新开启（必要时重启 DSH）。

**方式 C：下载 ZIP / Release 附件**

解压后把包含 `package.json` 的目录绝对路径填到 **添加插件**。不需要 Git，也不需要 `npm install` 或构建。

### 对方环境要求

- Windows 10 / 11，并安装 Windows 的“中文（简体）”OCR 语言功能。
- DSH 版本满足 `package.json` 的 `engines.dsh`（当前为 `^0.3.0-rc.3`，即 0.3.x）。版本不符时安装会被拒绝，请先升级 DSH，不要未经测试绕过兼容检查。
- 截图与 OCR 需要当前桌面未锁定；受保护内容或部分独占全屏画面可能无法截取。

### 发布新版本

修改代码和题库后，把 `package.json` 的 `version` 递增并提交，再推送新的 tag，例如 `git tag v1.2.0 && git push origin v1.2.0`。朋友若用本地目录安装，`git pull` 后在插件页关闭再开启即可；若用 Git 地址直接安装，重新在 **添加插件** 中安装新版本（或按界面提示更新）。Git 直装的插件不提供 npm 包的版本列表；如果以后想一键检查更新，可以再考虑发布到 npm。
