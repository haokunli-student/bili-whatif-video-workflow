# bili-whatif-video-workflow

> 用 **yt-dlp + Hypit SVML + d3-geo + 音乐卡点质检**，以**零付费 API 成本**拆解并复刻 B 站「假如……」架空历史 / 地缘推演 / 军推反转类爆款视频的可复用工作流。
>
> A reusable, **zero-paid-API** workflow for decomposing and recreating viral Bilibili "What-If" geopolitical map & tactical explainer videos with `yt-dlp`, `Hypit` SVML templates, `d3-geo` code-rendered motion graphics, and least-squares beat-sync auditing.

![Archetype A Demo Overview](./demo-a/evidence/final-overview.jpg)

---

## 核心亮点 / Highlights

- **零付费 API、纯本地渲染**：无实拍、无付费生图/生视频 API；使用 `d3-geo` + `topojson-client` + `world-atlas` + `HTML5 Canvas` + 无头 Chromium/Edge 渲染 1080p 矢量地图动效。
- **完整中国版图与精准国旗纹理**：已内置中国台湾（`158`）与藏南地区无缝填充（无内部边界切线），并修复美国本土 48 州旗帜 UV、标题卡 3:2 国旗与欧盟蓝底星旗显示。
- **已附带 BGM 音频**：[demo-a/bgm/v2-bgm-36s.mp3](./demo-a/bgm/v2-bgm-36s.mp3)（`108.05 BPM`，`192kbps`，可直接用于复现卡点流程）。
- **两套可复用 SVML 原型模板**：
  - **原型 A（「架空世界 0X」地缘图册）**：[workflows/template-geopolitics.svml](./workflows/template-geopolitics.svml) — 源自两支 39–58 万播放爆款的共同模板（HUD 角落时钟 + 倒计时引爆 + 纯黑消失洞 + 热线声波 + 安理会 5 椅 + 双行裁决卡 + 无边框金句海报 + 脉冲反转尾钩）。
  - **原型 B（军推数据对比 + 情绪反转致敬）**：[workflows/template-tactical-pivot.svml](./workflows/template-tactical-pivot.svml) — 打字机冷开场 + 双数据滚动碾压 + 雷达扇区扫荡 + 黑屏切回黑白剪影 + 伤亡计数器 + 黎明红旗金句。
- **三轮视觉相似度闭环评审**：`Round 1 (3.5/10) → Round 2 (7.5/10) → Round 3 (8.3/10)`（+4.8 分），见 [demo-a/similarity-report.md](./demo-a/similarity-report.md)。
- **节拍网格拟合与 §5b 渲后回测**：最小二乘内点拟合 BGM（`108.05 BPM`），全部可测锚点 100% 合格，**7/9 达理想级（≤1.5 帧）**，系统音轨偏移 `0.00 ms`。
- **附赠 Antigravity Skill**：[skill/bili-video-clone-workflow/SKILL.md](./skill/bili-video-clone-workflow/SKILL.md)，装入本地 Skills 目录即可一键复用。

---

## 工作流架构 / Pipeline

```mermaid
flowchart LR
  A["yt-dlp 下载原片与弹幕"] --> B["Hypit media 抽网格<br/>ffmpeg 硬切/响度检测"]
  B --> C["本地 WhisperX 验证<br/>口播 vs 纯BGM+字幕"]
  C --> D["逐帧结构拆解 + 弹幕热点"]
  D --> E["SVML 模板 + d3-geo 代码动效"]
  E --> F["BGM 节奏拟合 beatT(n) 卡点"]
  F --> G["并行无头浏览器渲染 1080p MP4"]
  G --> H["视觉相似度评审 & §5b 音轨回测"]
```

---

## 视觉相似度迭代结果（原型 A 示例：`假如美国突然消失`）

| 镜头场景 | Round 1 | Round 2 | **Round 3** |
| :--- | :---: | :---: | :---: |
| Title 标题钩子 | 4.0 | 8.0 | **8.6** |
| Countdown 北美倒计时 | 3.0 | 6.5 | **7.6** |
| Void Hole 纯黑消失洞 | 4.0 | 7.5 | **8.3** |
| Waveform 热线声波 | 4.0 | 7.5 | **8.3** |
| UNSC 5 Chairs 安理会五椅 | 2.5 | 7.5 | **8.7** |
| Decision Badges 双行裁决卡 | 2.5 | 6.0 | **7.4** |
| Quote Card 无边框金句海报 | 4.5 | 8.8 | **9.0** |
| Reboot Ping 反转脉冲重启 | 3.5 | 8.0 | **8.5** |
| **整体均分** | **3.5** | **7.5** | **8.3 / 10** |

---

## 节拍卡点 §5b 渲后回测结果（`108.05 BPM`, `24fps`）

| 拍号与画面事件 | 设计时刻 | 帧号 | 实测最近 Kick | 误差 | 判定 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `b16` 美国消失冲击波 SLAM | 9.128s | 219 | 9.110s | **+0.36 帧** | 理想 |
| `b22` 热线声波切入 | 12.460s | 299 | 12.450s | **+0.20 帧** | 理想 |
| `b30` 安理会五椅逐拍入场 | 16.902s | 406 | 16.920s | **-0.08 帧** | 理想 |
| `b38` 欧亚重组切入 | 21.344s | 512 | 21.360s | **-0.64 帧** | 理想 |
| `b40` 裁决卡1 布鲁塞尔 | 22.455s | 539 | 22.470s | **-0.28 帧** | 理想 |
| `b41` 裁决卡2 北京 | 23.010s | 552 | 23.000s | **+0.00 帧** | 理想 |
| `b42` 裁决卡3 利雅得 | 23.566s | 566 | 23.510s | +1.76 帧 | 合格 |
| `b48` 无边框金句海报 | 26.898s | 646 | 26.850s | +1.60 帧 | 合格 |
| `b56` 反转重启脉冲 SLAM | 31.340s | 752 | 31.345s | **-0.28 帧** | 理想 |

---

## 目录结构 / Repository Layout

```text
bili-whatif-video-workflow/
├── workflows/
│   ├── cross-video-patterns.md      # 跨视频规律、两大原型、组件库与填空公式
│   ├── sop.md                       # 完整实操 SOP（含 Windows UTF-8 BOM 避坑）
│   ├── look.svs                     # Hypit 共享视觉配方
│   ├── template-geopolitics.svml    # 原型 A SVML 模板
│   └── template-tactical-pivot.svml # 原型 B SVML 模板
├── breakdowns/
│   ├── v1-ussr-revives.md           # V1 逐帧拆解报告（纯分析文本）
│   ├── v2-china-disappears.md       # V2 逐帧拆解报告（纯分析文本）
│   └── v3-2026-to-1937.md           # V3 逐帧拆解报告（纯分析文本）
├── demo-a/
│   ├── index.html                   # 1920x1080 d3-geo + Canvas 动效引擎（含台湾/藏南完整版图 & 卡点）
│   ├── bgm/v2-bgm-36s.mp3           # 36s 卡点演示用 BGM（108.05 BPM）
│   ├── make-audio.mjs               # 纯 Node 程序化氛围音效/脉冲合成器
│   ├── render.mjs                   # 静帧对比与单进程渲染脚本
│   ├── render-resume.mjs            # 4 进程并行断点续渲脚本
│   ├── similarity-report.md         # R1→R2→R3 相似度迭代报告
│   ├── evidence/final-overview.jpg  # 成品 12 格总览图
│   └── analysis/                    # beat_data.json / grid_drift.json / audit.py
└── skill/bili-video-clone-workflow/
    └── SKILL.md                     # 可直接复用的 Antigravity Skill
```

---

## 快速开始 / Quickstart

```bash
git clone https://github.com/haokunli-student/bili-whatif-video-workflow.git
cd bili-whatif-video-workflow
npm install

# 1. 生成程序化背景氛围音效（完全原创，无版权风险）
npm run audio
ffmpeg -y -i demo-a/audio-raw.wav -af "loudnorm=I=-12.5:TP=-1.5:LRA=7" -ar 44100 demo-a/audio-norm.wav

# 2. 并行无头浏览器渲染 1080p 示例视频
npm run render:demo
```

> **版权说明 / Copyright Notice**：本仓库**不包含任何第三方原视频文件、提取的原片 BGM 或受版权保护的媒体素材**，仅包含原创代码、分析笔记、SVML 模板、程序化音效生成器与总览预览图。
