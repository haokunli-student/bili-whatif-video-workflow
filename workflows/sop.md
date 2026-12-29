# B 站「假如……」视频拆解与复刻 SOP（yt-dlp + Hypit）

本 SOP 仅使用**本地零成本工具**（`yt-dlp`、`ffmpeg`、`@hypit/hypit`、本地 `whisperx.local` CPU/int8），无需任何付费生成 API。

---

## 0. 前置工具检查

确认已安装：`python`（3.11+）、`node`（>=22.15）、`ffmpeg`/`ffprobe`、`uv`、`yt-dlp`、`@hypit/hypit`。

```powershell
# 安装/更新 yt-dlp（如 PATH 没有 yt-dlp，统一用 python -m yt_dlp）
python -m pip install -U "yt-dlp[default]"
python -m yt_dlp --version

# 安装 Hypit CLI（全局）
npm install --global @hypit/hypit
hypit version
```

> **提示**：`npx skills add hypit-ai/hypit -g` 目前未直接内置 Antigravity 目录目标时，可 `git clone --depth 1 https://github.com/hypit-ai/hypit.git` 后将 `skills\hypit` 复制到 `C:\Users\Haokun LI\.gemini\config\skills\hypit`。

---

## 1. 初始化 Hypit 项目（避坑 UTF-8 BOM！）

> **Windows PowerShell 5.1 坑**：`Set-Content -Encoding utf8` 会写入 **UTF-8 BOM**，导致 `hypit` 报 `Unexpected token '' ... is not valid JSON`！务必用无 BOM UTF-8 写入 `package.json` 和 `hypit.runtime.json`。

```powershell
$proj = "C:\Users\Haokun LI\.gemini\antigravity\scratch\video-workflows"
New-Item -ItemType Directory -Force -Path "$proj\vN\evidence","$proj\vN\frames" | Out-Null

# 写入无 BOM 的 package.json
$pkgJson = '{"name":"bili-video-workflows","private":true,"hypit":{"project":true}}' + "`n"
[System.IO.File]::WriteAllText("$proj\package.json", $pkgJson, (New-Object System.Text.UTF8Encoding($false)))

# 初始化并选择本地 Runtime Profile
hypit runtime init --project "$proj"
hypit runtime use "$proj\hypit.runtime.json" --project "$proj"
```

将 `hypit.runtime.json` 调整为**纯本地模式**（移除 `hypihub.default`，仅保留 `media.local`、`html.local`、`image.opencv.local`、`whisperx.local`）：
- `whisperx.local` 锁文件（`uv.lock`）在 Windows 上固定拉取 PyPI 的 **CPU 版** `torch 2.8.0`（241 MB），因此配置为：
  `"expectedModel": "small", "expectedDevice": "cpu", "expectedCompute": "int8", "expectedBatchSize": 8, "alignmentLanguages": ["zh"]`
- 添加绑定：`"@hypit/whisperx@1#whisperx-alignment": "whisperx.local"`

---

## 2. 使用 yt-dlp 下载参考视频（含元数据与弹幕）

```powershell
# 短链 b23.tv 可先解析去掉追踪参数
$url = "https://www.bilibili.com/video/BVxxxxxxxxx"
python -m yt_dlp `
  -o "$proj\vN\source.%(ext)s" `
  --write-info-json --write-subs --write-auto-subs `
  --sub-langs "zh.*,ai-zh,danmaku" `
  --merge-output-format mp4 $url
```

- 无登录态即可下载最高 1080p/720p + 弹幕 XML + `info.json`。
- 如遇 412 或需要 B 站 AI 字幕，可加 `--cookies-from-browser edge`（或 `chrome`）；若仍失败则停下汇报，勿强行绕过。

---

## 3. 使用 Hypit `media` 与 `ffmpeg` 提取结构化证据

```powershell
# 3.1 元信息与潜在转场边界
hypit media probe "$proj\vN\source.mp4" --json
hypit media boundaries "$proj\vN\source.mp4" --json | Out-File -Encoding utf8 "$proj\vN\boundaries.json"

# 3.2 全景网格（20 帧）+ 前 12 秒钩子逐秒网格
hypit media tile "$proj\vN\source.mp4" --start 0 --end <时长> --frames 20 --columns 5 --cell 480 --to "$proj\vN\evidence\overview.jpg"
hypit media tile "$proj\vN\source.mp4" --start 0 --end 12 --every 1 --columns 4 --cell 480 --to "$proj\vN\evidence\opening.jpg"

# 3.3 全片高密度时间线网格（按 4–6 秒/格自动分页）
hypit media tiles "$proj\vN\source.mp4" --start 0 --end <时长> --every 5 --columns 5 --rows 4 --cell 480 --to "$proj\vN\evidence\dense"

# 3.4 硬切检测 + 响度/静音检测
ffmpeg -hide_banner -loglevel error -i "$proj\vN\source.mp4" -vf "select='gt(scene,0.25)',showinfo" -vsync vfr "$proj\vN\frames\%03d.jpg" 2> "$proj\vN\frames\scenes.txt"
ffmpeg -hide_banner -i "$proj\vN\source.mp4" -af "ebur128=peak=true,silencedetect=noise=-35dB:d=0.4" -f null - 2>&1 | Select-String "I:|LRA:|Peak:|silence_"
```

---

## 4. 本地 WhisperX 语音转写（识别旁白 vs 纯 BGM+字幕）

```powershell
# 首次准备（会下载锁定 venv、small ASR 模型与中文 wav2vec2 对齐模型）
hypit programs prepare --endpoint whisperx.local --project "$proj"

# 启动本地热服务 → 逐个转写 → 用完关闭释放内存
hypit programs up --endpoint whisperx.local --project "$proj"
hypit transcribe "$proj\vN\source.mp4" --language zh --to "$proj\vN\transcript.json" --project "$proj"
hypit programs down --endpoint whisperx.local --project "$proj"
```

- 若 `transcript.json` 为空或极少文字，说明原片属于 **「纯 BGM/音效 + 静音可读字幕卡片」**，这是合法结果：直接采用逐格视觉抄录的时间轴字幕作为 `<script>` 来源。

---

## 5. 弹幕热点分析（定位观众高能时刻）

用 Python 解析 `source.danmaku.xml`，按 15 秒分桶统计密度与高频重复梗词，并与画面事件对齐：
- **0–15s**：验证开场假设与标题钩子效率
- **中段峰值**：定位次生爆点/造梗处（如阵营投票、`饿啊` 刷屏）
- **尾段峰值**：定位反转/升华情绪触发点（如镜像反转、`勿忘国耻`）

---

## 6. 拆解检查清单（输出 `vN/breakdown.md`）

1. 基础数据（BV 号、标题、UP 主、时长、分辨率、响度、硬切数、弹幕数）
2. 视觉系统与配色（底图、阵营色、强调色、情绪基调）
3. HUD、字体与字幕设计（左上章节、右上时钟、底部进度条、国旗前缀、卡片样式）
4. 前 12 秒钩子逐秒拆解
5. 完整时间轴分幕与节奏表（含 `evidence/*.jpg` 相对路径链接）
6. 音频与语音转写结论（纯 BGM 还是口播旁白、响度与动态范围）
7. 弹幕热点与“为什么能火”归因

---

## 7. 套用 SVML 模板并校验

从项目根目录运行（**注意**：`hypit vocabulary` 不支持 `--project` 参数，需先 `Set-Location` 到项目目录）：

```powershell
Set-Location "C:\Users\Haokun LI\.gemini\antigravity\scratch\video-workflows"
hypit vocabulary @hypit/text-fine
hypit check workflows/template-geopolitics.svml
hypit check workflows/template-tactical-pivot.svml
```

替换 `<script>` 中的占位词与 `typo:Flow` 卡片文字、补齐地图/飞线/计数器自定义项目组件（详见模板内 `<!-- TODO project component -->` 注释）后，即可使用 `hypit plan` 与本地 `html:Video` 执行零成本渲染。
