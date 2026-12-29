# 原型 A（「架空世界 06：假如美国突然消失」）视觉相似度迭代优化报告

- **成品视频**：[`renders/demo-archetype-a-final.mp4`](./renders/demo-archetype-a-final.mp4)（36.0s · 1920×1080 · 24fps · H.264/AAC · 26.8 MB）
- **终版总览网格**：[`evidence/final-overview.jpg`](./evidence/final-overview.jpg)
- **三轮左右对比图（左 = 原片 V1/V2，右 = 本示例）**：
  - Round 1：[`compare/sheet-r1-a.jpg`](./compare/sheet-r1-a.jpg) · [`compare/sheet-r1-b.jpg`](./compare/sheet-r1-b.jpg)
  - Round 2：[`compare/sheet-r2-a.jpg`](./compare/sheet-r2-a.jpg) · [`compare/sheet-r2-b.jpg`](./compare/sheet-r2-b.jpg)
  - Round 3（终版）：[`compare/sheet-r3-a.jpg`](./compare/sheet-r3-a.jpg) · [`compare/sheet-r3-b.jpg`](./compare/sheet-r3-b.jpg)

---

## 三轮相似度评分演进（**3.5 → 7.5 → 8.3 / 10，累计 +4.8 分**）

| 镜头场景 | Round 1 | Round 2 | **Round 3** | 总提升 | 核心迭代动作 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Title（假如美国突然消失）** | 4.0 | 8.0 | **8.6** | +4.6 | 强化字阶对比（`突然消失` 132px 衬线）、发光红分割线、金色副题 |
| **Countdown（北美大陆倒计时）** | 3.0 | 6.5 | **7.6** | +4.6 | 移除冗余浮点钟表、加亮海洋/陆地对比、27 条叠加发光航线网、城市标签改暗底描边胶囊 |
| **Void Hole（美国消失）** | 4.0 | 7.5 | **8.3** | +4.3 | 纯黑镂空洞 + 柔和红晕边缘、补齐 5 条虚线航线 + 飞机与发光红 `×` 拦截 |
| **Waveform Hotline（热线声波）** | 4.0 | 7.5 | **8.3** | +4.3 | 镜头拉近大西洋、仅高亮英国避免干扰、金色动态声波胶囊 + 无应答状态 |
| **UNSC 5 Chairs（安理会五椅）** | 2.5 | 7.5 | **8.7** | +6.2 | 放大 2.4× 拟物渐变金椅 + 扶手 + 半透明背板 + 5 面高清国旗 + 红色发光空席 |
| **Decision Badges（决策徽章）** | 2.5 | 6.0 | **7.4** | +4.9 | 重做为双行深底色高亮顶条裁决卡（1.4× 放大）+ 引导线防遮挡 |
| **Quote Card（二元金句海报）** | 4.5 | 8.8 | **9.0** | +4.5 | 去除模态框边框，改为无边框电影海报级白灰引子 + 金细线 + 86px 发光金句 |
| **Reboot Ping（反转信号重启）** | 3.5 | 8.0 | **8.5** | +5.0 | 内部 28 节点星云网络绽放 + 华盛顿三层脉冲环 + 白金/粉热核心发光 |
| **整体平均分** | **3.5** | **7.5** | **8.3** | **+4.8** | — |

---

## 工程与可复用文件

- 渲染器（纯本地 HTML5 Canvas + `d3-geo` + `topojson-client` + `world-atlas`）：[`index.html`](./index.html)
- 程序化音效合成器（暗黑环境音 + 倒计时滴答 + 冲击波低音 + 拨号音 + 雷达脉冲）：[`make-audio.mjs`](./make-audio.mjs)
- 4 进程并行断点续渲脚本：[`render-resume.mjs`](./render-resume.mjs)（约 2.7 fps 并发出帧）
