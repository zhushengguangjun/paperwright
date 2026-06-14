# PaperWright

AI-assisted paper writing workbench with a dual-track Gantt chart.

PaperWright 把一篇论文的写作过程拆成 6 个步骤（选题 / 文献 / 骨架 / 草稿 / 审稿 / 终稿），每步并行运行 **AI 轨**（产物收件箱）和 **人轨**（卡点检查 + 笔记），通过双轨甘特图统筹进度，让 AI 加速和人工把关在同一张图上可见、可控、可回滚。

## Quick start

```bash
npm install
npm run dev      # 打开 http://localhost:5173
npm test         # 单元测试（Vitest）
npm run e2e      # 端到端 smoke 测试（Playwright，首次会自动下载 Chromium）
npm run build    # 生产构建到 dist/
```

**浏览器推荐**：Chrome / Edge（完整 File System Access API，把论文项目存到本地磁盘）。  
Firefox / Safari 自动降级为 IndexedDB 模式（数据存浏览器内，可用 📥 导出备份手动迁移）。

开发或自动化测试时可强制走 fallback 存储：访问 `http://localhost:5173/?storage=fallback`。

## 项目结构（三层架构）

| 层 | 目录 | 职责 | 依赖 |
|---|---|---|---|
| 前端 UI | `src/components/`、`src/store/` | React 视图、Zustand 状态机 | 只依赖 `@/storage`（接口），不直接 import adapter 实现 |
| 业务逻辑 | `src/domain/`、`src/parser/` | 纯 TS：步骤/卡点/识别器/工厂 | **零 React 依赖**，可在 Node 单测 |
| 持久化 | `src/storage/` | `FileSystemPort` 接口 + WebAdapter（FSAA）/ FallbackAdapter（IndexedDB） | 业务层无感知 |

换 `FileSystemPort` 实现不需要改任何业务代码（见 [src/storage/index.ts](src/storage/index.ts) 的 `pickAdapter()`）。

## 核心数据流

1. **创建项目** → `createEmptyProject` 工厂生成 6 步双轨结构 → `initProjectFolders` 在磁盘上铺好目录（`01-topic/ai-products` … `06-final/ai-products` + `.versions/`）。
2. **导入材料** → `file-router` 按扩展名分流（`.bib`→bibtex-parser，`.pdf`→pdfjs，`.docx`→mammoth）→ `heuristic-recognizer` 用规则集打分 → 置信度 ≥70% 直接入库，<70% 强制手动复核。
3. **整理区** → 根据 `step_id` 路由到 6 个 organizer（QuestionTree / RefsTable / OutlineTree / ParagraphWall / IssueList / Checklist）。
4. **完成轨道** → 检查 `areGatesSatisfied` → 写版本快照到 `.versions/vNNN-时间戳.json` → 解锁下一步 AI 轨。

## 浏览器支持

| 浏览器 | FSAA | 状态 |
|---|---|---|
| Chrome / Edge ≥ 86 | ✅ | 完整功能（推荐） |
| Firefox | ❌ | 自动降级 IndexedDB，所有功能可用但数据存浏览器内 |
| Safari | ❌ | 同 Firefox |

## Architecture & 设计文档

- 完整规格说明：[`docs/superpowers/specs/2026-06-14-paperwright-app-design.md`](docs/superpowers/specs/2026-06-14-paperwright-app-design.md)
- v1 实施计划：[`docs/superpowers/plans/2026-06-14-paperwright-v1.md`](docs/superpowers/plans/2026-06-14-paperwright-v1.md)

## v1 已知简化（留待 v1.1）

- OCR（`tesseract.js`）已安装但未接入 file-router；扫描版 PDF 暂走纯文本提取。
- Organizer 组件为最小可用版本：暂不支持拖拽排序和富文本内联编辑。
- 甘特图轨道暂不可拖拽调整起止周（AC-6 需手动通过 `updateTrack` 编辑）。
- UI 仅中文，未做 i18n。
- Fallback 模式下不能跨会话自动恢复项目（FSAA 模式可以）。

## License

MIT
