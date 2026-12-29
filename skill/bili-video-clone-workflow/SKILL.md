---
name: bili-video-clone-workflow
description: 使用 yt-dlp 与 Hypit 下载、拆解并复刻 B 站「假如……」架空历史/地缘地图/数据对比推演类爆款视频，生成可复用 SVML 工作流。Clone and decompose Bilibili what-if/geopolitical map/tactical explainer videos using yt-dlp and Hypit into reusable zero-cost SVML workflows.
---

# B 站「假如……」推演视频拆解与复刻工作流

适用场景：拿到一条或多条 B 站（含 `b23.tv` 短链）的「假如……」「如果 A 穿越到 B」「地图推演」类视频，希望拆解结构并沉淀为可复用的 **Hypit SVML 工作流**（默认纯本地零付费工具链）。

## 快速入口与模板路径

- 工作流目录：`C:\Users\Haokun LI\.gemini\antigravity\scratch\video-workflows\workflows\`
  - 跨视频规律与填空公式：[cross-video-patterns.md](file:///C:/Users/Haokun%20LI/.gemini/antigravity/scratch/video-workflows/workflows/cross-video-patterns.md)
  - 完整实操 SOP（含 Windows UTF-8 BOM 避坑）：[sop.md](file:///C:/Users/Haokun%20LI/.gemini/antigravity/scratch/video-workflows/workflows/sop.md)
  - 原型 A 模板（「架空世界 0X」地缘图册）：[template-geopolitics.svml](file:///C:/Users/Haokun%20LI/.gemini/antigravity/scratch/video-workflows/workflows/template-geopolitics.svml)
  - 原型 B 模板（战略态势推演 + 情绪反转致敬）：[template-tactical-pivot.svml](file:///C:/Users/Haokun%20LI/.gemini/antigravity/scratch/video-workflows/workflows/template-tactical-pivot.svml)
  - 共享样式表：[look.svs](file:///C:/Users/Haokun%20LI/.gemini/antigravity/scratch/video-workflows/workflows/look.svs)

## 精简执行步骤

1. **解析短链并下载**（含 `info.json` 与弹幕 XML）：
   ```powershell
   python -m yt_dlp -o "$proj\vN\source.%(ext)s" --write-info-json --write-subs --write-auto-subs --sub-langs "zh.*,ai-zh,danmaku" --merge-output-format mp4 "<URL>"
   ```
   （遇 412 或需登录字幕才加 `--cookies-from-browser edge`。）
2. **用 Hypit 与 ffmpeg 提取证据**：
   - `hypit media probe` / `boundaries` 检查分辨率、帧率与转场。
   - `hypit media tile` 输出全景 20 帧网格 + 前 12 秒逐秒钩子网格。
   - `hypit media tiles` 按 4–6 秒/格输出全片高密度时间线网格（派发只读视觉子代理纯文本抄录，避免主会话爆 token）。
   - `ffmpeg` 检测硬切（`scene > 0.25`）与响度（`ebur128`）/静音（`silencedetect`）。
3. **本地 WhisperX 转写验证**（零付费 API）：
   - `hypit programs up --endpoint whisperx.local --project "$proj"` → `hypit transcribe --language zh` → `hypit programs down`。
   - 若转写为空/极少，判定为 **纯 BGM + 静音可读字幕卡**，直接用视觉逐格抄录的字幕作 `<script>`。
4. **弹幕热点对齐**：用 Python 按 15s 分桶统计 `source.danmaku.xml`，核验 `0–15s` 开场爆点、中段梗点与尾段反转/升华核爆点。
5. **输出拆解报告 & 套用 SVML**：
   - 写入 `vN/breakdown.md`（基础信息 / 视觉配色 / HUD 字幕 / 前 12s 逐秒 / 全片时间轴 / 音频与转写 / 弹幕归因）。
   - 复制对应 `.svml` 模板，替换 `<script>` 与 `typo:Flow` 占位词，并在项目根目录运行 `hypit check workflows/<file>.svml`。
   - 补齐模板内 `<!-- TODO project component -->` 标注的自定义动效组件后即可零成本本地渲染。
