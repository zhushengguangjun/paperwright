# PaperWright · 论文撰写工作台 设计 Spec

**版本**：v1.0
**日期**：2026-06-14
**状态**：待用户审查
**适用范围**：v1 MVP（个人独立写作场景）

---

## 0. 一句话定义

一个**本地优先**的 Web 应用，以**双轨甘特图**为核心，把 AI 辅助论文写作的 6 步流程（选题 → 文献 → 骨架 → 初稿 → 审稿 → 定稿）可视化为"AI 轨（投料）+ 人轨（验收）"，让用户清楚看到**哪部分 AI 做、哪部分自己做、AI 产物如何导入、人工进度如何追踪**。v1 不内置 LLM，通过纯前端识别引擎把外部 AI 产物智能归位到对应步骤。

---

## 1. 设计决策（6 项 · 已确认）

| # | 决策点 | 选定方案 | 关键含义 |
|---|---|---|---|
| 1 | 使用场景 | A 个人独立写作 | 无协作功能，甘特图 = 个人时间线，AI 1 对 1 协作 |
| 2 | AI 导入方式 | A 纯粘贴/上传 | v1 不内置 LLM，零 API 成本 |
| 3 | 子界面实现 | A 配置驱动 | 6 步共用一个步骤详情页，整理区按 step_id 渲染子组件 |
| 4 | 识别引擎 | A 标准库组合 | bibtex + pdfjs + mammoth + tesseract.js + 正则 |
| 5 | 数据持久化 | B 本地优先 | 项目 = 文件夹 + project.json，v1 不上服务器 |
| 6 | 技术栈 | C Web + 架构预留 | React+Vite+TS，文件抽象层 + 响应式 |

---

## 2. 核心概念模型

### 2.1 双轨甘特图

每个论文项目的甘特图有 6 行（步骤），每行拆成两条平行轨道：

- **AI 轨（蓝色，上）**：投料。短、快、可批量。产物落入"AI 产物收件箱"。
- **人 轨（橙色，下）**：验收。长、慢、带卡点。完成才能解锁下一步。

两轨**独立计进度**，步骤之间**允许重叠**（如选题未结束可开始读文献）。

### 2.2 6 步流程 × 人机分工

| 步骤 | AI 做（投料） | 人做（验收） | 人轨卡点 |
|---|---|---|---|
| ① 选题 | 苏格拉底追问、生成问题树、收窄范围 | 拍板定方向、写"为什么重要" | 📌 方向确认解锁 ② |
| ② 文献调研 | 批量检索、摘要、综述初稿 | 读原文、逐条核实引用真伪 | ✅ 每条引用"已核实" |
| ③ 搭骨架 | 拆 N 篇范文、生成修改矩阵 | 定核心论点、章节结构 | 📌 论点+大纲 review |
| ④ 写初稿 | 扩写段落、补过渡、统一术语 | 口述核心意思、接受/拒绝/重写 | 📊 字数进度 + 段落状态 |
| ⑤ 审稿 | 魔鬼辩护人、问题清单（带严重度） | 逐条决策：改/不改/补实验 | 📌 所有项闭环进 ⑥ |
| ⑥ 定稿 | 语言润色、格式检查、引用核查 | 通读、确认每句话认可 | ✍️ 终审签发 |

### 2.3 人工追踪 3 机制

1. **卡点闸门**：关键节点强制勾选确认，未确认 → 下一步灰显无法开工
2. **截止日提醒**：每个步骤有 deadline，临近时人轨变红、推送通知；AI 轨无 deadline
3. **阻塞可视化**：人轨未完成 → 后续 AI 轨显示"等待人工"灰色提示

---

## 3. 数据模型 Schema

### 3.1 项目文件夹结构

```
📂 <项目名>/
├── project.json              # 元数据
├── 01-topic/
│   ├── ai-products/          # 区1：AI 粘贴/上传产物
│   │   └── question-tree.md
│   └── my-notes.md           # 区3：我的笔记
├── 02-literature/
│   ├── ai-products/
│   │   ├── refs.bib
│   │   └── summary.pdf
│   ├── refs.json             # 区2：引用表（解析后）
│   └── my-notes.md
├── 03-skeleton/
│   ├── ai-products/
│   ├── outline.json          # 区2：大纲树
│   └── my-notes.md
├── 04-draft/
│   ├── ai-products/
│   ├── paragraphs.json       # 区2：段落卡片墙
│   └── my-notes.md
├── 05-review/
│   ├── ai-products/
│   ├── issues.json           # 区2：问题清单
│   └── my-notes.md
├── 06-final/
│   ├── ai-products/
│   ├── checklist.json        # 区2：检查清单
│   └── my-notes.md
└── .versions/
    ├── v001-20260615T100000.json
    └── v002-20260616T1430.json
```

### 3.2 project.json Schema

```json
{
  "schemaVersion": "1.0",
  "id": "proj_obe_sensor_2026",
  "title": "基于 OBE 理念的传感器课程考核改革",
  "field": "教育学/高等教育",
  "targetVenue": "《高等工程教育研究》",
  "deadline": "2026-09-01",
  "createdAt": "2026-06-14T22:00:00Z",
  "updatedAt": "2026-06-14T22:30:00Z",
  "steps": {
    "topic": {
      "aiTrack": {
        "startWeek": 1, "durationWeeks": 2,
        "progress": 100, "status": "done"
      },
      "humanTrack": {
        "startWeek": 1, "durationWeeks": 3,
        "progress": 100, "status": "done",
        "gates": [{ "id": "direction_confirmed", "label": "方向已确认", "checked": true }]
      }
    },
    "literature": { "aiTrack": { /* 同 topic.aiTrack */ }, "humanTrack": { /* 同 topic.humanTrack，gates 含 ref_verified */ } },
    "skeleton":   { "aiTrack": { /* 同上 */ }, "humanTrack": { /* gates 含 outline_reviewed */ } },
    "draft":      { "aiTrack": { /* 同上 */ }, "humanTrack": { /* gates 空，用字数进度追踪 */ } },
    "review":     { "aiTrack": { /* 同上 */ }, "humanTrack": { /* gates 含 all_issues_closed */ } },
    "final":      { "aiTrack": { /* 同上 */ }, "humanTrack": { /* gates 含 final_signoff */ } }
  },
  "activeStep": "literature",
  "ganttConfig": {
    "totalWeeks": 12,
    "startDate": "2026-06-15"
  }
}
```

**字段约束**：
- `step_id` ∈ `topic | literature | skeleton | draft | review | final`
- `status` ∈ `pending | in_progress | done | blocked`
- `progress` ∈ `[0, 100]`，整数
- `gates[].checked` 必须全部为 `true` 才能解锁下一步

### 3.3 整理区数据形态（6 种）

#### ① 选题 · question-tree.json
```json
{
  "type": "question-tree",
  "root": {
    "id": "n1",
    "text": "AI 对教育的影响",
    "children": [
      { "id": "n2", "text": "高等教育", "children": [
        { "id": "n3", "text": "OBE 传感器考核", "children": [], "selected": true }
      ]}
    ]
  },
  "selectedLeafId": "n3"
}
```

#### ② 文献 · refs.json
```json
{
  "type": "refs-table",
  "items": [
    {
      "id": "ref_001",
      "index": 1,
      "raw": "Wang, L. (2023). OBE-based reform...",
      "authors": ["Wang, L."],
      "year": 2023,
      "title": "OBE-based reform of sensor course assessment",
      "doi": "10.1109/xxx",
      "verifyStatus": "verified",
      "sourceFile": "ai-products/refs.bib"
    }
  ]
}
```
`verifyStatus` ∈ `pending | verified | suspect`

#### ③ 骨架 · outline.json
```json
{
  "type": "outline-tree",
  "nodes": [
    { "id": "s1", "level": 1, "title": "引言", "order": 1 },
    { "id": "s1_1", "level": 2, "title": "研究背景", "order": 2, "parentId": "s1" }
  ]
}
```

#### ④ 初稿 · paragraphs.json
```json
{
  "type": "paragraph-wall",
  "paragraphs": [
    {
      "id": "p1",
      "sectionId": "s1_1",
      "humanSeed": "OBE 三要素是...",
      "aiDraft": "基于成果导向教育（OBE）理念...",
      "status": "accepted",
      "wordCount": 156
    }
  ]
}
```
`status` ∈ `draft | pending_review | accepted | rejected | rewriting`

#### ⑤ 审稿 · issues.json
```json
{
  "type": "issue-list",
  "items": [
    {
      "id": "i1",
      "severity": "critical",
      "category": "methodology",
      "text": "实验组与对照组未说明",
      "decision": "pending",
      "targetParagraphId": "p3"
    }
  ]
}
```
`severity` ∈ `critical | major | minor`
`decision` ∈ `pending | fix | skip | need_experiment`

#### ⑥ 定稿 · checklist.json
```json
{
  "type": "checklist",
  "items": [
    { "id": "c1", "label": "格式符合目标期刊", "checked": true },
    { "id": "c2", "label": "字数达标", "checked": true },
    { "id": "c3", "label": "终审签发", "checked": false }
  ]
}
```

### 3.4 卡点规则（Gates）

每个步骤的人轨可定义 0-N 个卡点（gate）。卡点全部勾选 → 人轨可标记完成 → 解锁下一步 AI 轨。v1 固定如下：

| 步骤 | 卡点 ID | 卡点含义 | 是否阻断下一步 |
|---|---|---|---|
| ① 选题 | `direction_confirmed` | 研究方向已确认 | ✓ 阻断 ② |
| ② 文献 | `ref_verified` | 所有引用至少核实一次 | ✓ 阻断 ③ |
| ③ 骨架 | `outline_reviewed` | 论点 + 大纲已 review | ✓ 阻断 ④ |
| ④ 初稿 | （无卡点） | 用字数进度追踪（目标字数由用户设） | ✗ 不阻断（持续迭代） |
| ⑤ 审稿 | `all_issues_closed` | 所有 issue 已决策（fix/skip/need_experiment） | ✓ 阻断 ⑥ |
| ⑥ 定稿 | `final_signoff` | 终审签发 | ✗ 终态 |

**说明**：
- ④ 初稿特殊：它与 ⑤ 审稿可并行迭代，故不设硬卡点，改用"目标字数 vs 当前字数"的进度条追踪
- "解锁下一步"指下一步的 **AI 轨**可开工；AI 轨完成后才轮到该步的人轨
- 卡点定义集中在 `domain/gates.ts`，数据驱动，未来加新卡点不改 UI

### 3.5 版本快照 .versions/*.json

每次"保存版本"或"确认当前轨道完成"时，把整个 `project.json` + 所有整理区 json 打包成一份带时间戳的快照。Schema：

```json
{
  "versionId": "v002",
  "createdAt": "2026-06-16T14:30:00Z",
  "trigger": "manual_save",
  "project": { /* project.json 完整内容 */ },
  "stepData": {
    "topic": { /* question-tree.json */ },
    "literature": { /* refs.json */ }
  }
}
```

---

## 4. 组件清单

### 4.1 页面级组件（3 个）

| 组件 | 职责 | 路由 |
|---|---|---|
| `ProjectListPage` | 项目列表、新建/打开/导入备份 | `/` |
| `GanttPage` | 双轨甘特图主视图 | `/project/:id` |
| `StepDetailPage` | 步骤详情子界面（配置驱动） | `/project/:id/step/:stepId` |

### 4.2 甘特图相关（4 个）

| 组件 | 职责 |
|---|---|
| `DualTrackGantt` | 甘特图容器，渲染 6 行双轨 + 周次标尺 |
| `TrackBar` | 单条轨道条（AI 蓝/人 橙），可拖拽调整起止 |
| `TodayMarker` | 红色"今天"竖线 |
| `GateIndicator` | 卡点指示器（📌/✅） |

### 4.3 步骤详情子界面（4 区 + 6 整理组件）

**通用骨架（4 区）**：

| 组件 | 职责 |
|---|---|
| `StepHeader` | 顶栏：步骤标题 + 进度/截止/卡点状态 |
| `StepNav` | 左栏：6 步导航 + AI/人轨切换 |
| `AiInbox` | 区1：AI 产物收件箱（粘贴/上传入口） |
| `OrganizerPanel` | 区2：整理区容器，按 step_id 路由到下方 6 组件之一 |
| `MyNotes` | 区3：自由编辑笔记，自动保存 |
| `StepActionBar` | 底栏：保存版本/历史/附件/确认当前轨道完成 |

**整理区 6 子组件**（统一 props 接口）：

```ts
interface OrganizerProps {
  stepId: StepId;
  data: StepData;        // 对应 §3.3 的 6 种形态
  onChange: (next: StepData) => void;
}
```

| 组件 | 步骤 | 形态 |
|---|---|---|
| `QuestionTreeOrganizer` | ① 选题 | 问题树 |
| `RefsTableOrganizer` | ② 文献 | 引用表（带核实状态） |
| `OutlineTreeOrganizer` | ③ 骨架 | 大纲树 |
| `ParagraphWallOrganizer` | ④ 初稿 | 段落卡片墙 |
| `IssueListOrganizer` | ⑤ 审稿 | 问题清单 |
| `ChecklistOrganizer` | ⑥ 定稿 | 检查清单 |

### 4.4 导入向导（4 个）

| 组件 | 职责 |
|---|---|
| `ImportWizard` | 导入流程容器（4 步） |
| `ImportEntry` | 区1 入口（粘贴/拖拽/上传） |
| `RecognizePreview` | 自动识别结果 + 置信度 + 改类别/步骤 |
| `StructuredPreview` | 结构化预览（每条可改） |

### 4.5 通用组件

| 组件 | 职责 |
|---|---|
| `ProjectPicker` | 选择本地项目文件夹（File System Access API） |
| `ConfirmDialog` | 通用确认弹窗 |
| `GateModal` | 卡点确认弹窗 |
| `VersionHistory` | 版本历史抽屉 |

---

## 5. 识别引擎规格

### 5.1 三层架构

```
输入（文件/文本）
   │
   ▼
层1: 扩展名路由（FileExtensionRouter）
   │  .bib → bibtexParser
   │  .pdf → pdfTextExtractor → 启发式
   │  .docx → mammothParser
   │  .md/.txt → 启发式
   │  .png/.jpg → tesseractOcr → 启发式
   ▼
层2: 启发式正则（HeuristicRecognizer）
   │  匹配规则表 → 输出 { type, confidence, suggestedStep }
   ▼
层3: 人工确认（RecognizePreview UI）
   │  用户改类别/步骤
   ▼
入库 → 对应步骤的 ai-products/ + 整理区
```

### 5.2 解析适配器（parser/ 目录）

| 模块 | 库 | 输入 | 输出 |
|---|---|---|---|
| `bibtexParser.ts` | `@bibtex/parse` | `.bib` 文件 | `RefItem[]` |
| `pdfTextExtractor.ts` | `pdfjs-dist` | `.pdf` 文件 | `string`（纯文本） |
| `docxParser.ts` | `mammoth` | `.docx` 文件 | `string`（HTML/纯文本） |
| `ocrExtractor.ts` | `tesseract.js` | `.png/.jpg` | `string` |
| `heuristicRecognizer.ts` | 自写正则 | `string` | `{ type, confidence, suggestedStep }` |

### 5.3 启发式识别规则表

| 内容类型 | 识别信号（任一命中） | 自动归类 | 解析后形态 | 最低置信度 |
|---|---|---|---|---|
| 引用条目 | `.bib` 文件 / 含 `DOI:10.\S+` / `作者(年)` APA 格式 / `@article{...}` | ② 文献 | refs-table 行 | 90% |
| 综述/摘要 | 含 `abstract`/`摘要` 标题 + >500 字连续段落 | ② 文献 | 综述卡片 | 70% |
| 大纲/目录 | `^\d+\.\s` 多级编号 ≥3 行 / `第[一二三]章` | ③ 骨架 | outline-tree 节点 | 75% |
| 段落扩写 | `.docx` / 连续散文 >200 字（无强结构） | ④ 初稿 | paragraph-wall 草稿态 | 60% |
| 审稿意见 | 含 `问题`/`不足`/`建议`/`局限`/`weakness`/`limitation` | ⑤ 审稿 | issue-list 项 | 70% |
| 问题树/方向 | 含 `研究方向`/`为什么`/`意义`/`hypothesis`/`研究问题` | ① 选题 | question-tree 节点 | 60% |

**置信度阈值规则**：
- ≥ 90%：自动归类，仅显示确认按钮
- 70-89%：归类 + 高亮"建议"，用户可一键确认或改
- < 70%：标记"未确定"，强制用户手动选类别

**正则示例**（v1 必须实现）：

```ts
const RULES = [
  {
    type: 'ref',
    patterns: [
      /DOI:\s*10\.\S{4,}/i,
      /@[a-z]+\{[^,]+,/i,
      /\b[A-Z][a-z]+,\s+[A-Z]\.\s+\(\d{4}\)\./
    ],
    suggestedStep: 'literature',
    minConfidence: 0.9
  },
  {
    type: 'outline',
    patterns: [
      /^(?:\d+\.)+\s+\S+/m,    // 1. / 1.1 / 2.1.3
      /^第[一二三四五六七八九十]+[章节]/m
    ],
    suggestedStep: 'skeleton',
    minConfidence: 0.75,
    minMatches: 3
  },
  {
    type: 'review-issue',
    patterns: [
      /(?:问题|不足|建议|局限|缺陷|weakness|limitation|issue|concern)/i
    ],
    suggestedStep: 'review',
    minConfidence: 0.7,
    minMatches: 2
  }
];
```

---

## 6. 三层架构（高内聚低耦合）

```
┌─────────────────────────────────────────────┐
│  🎨 前端层（React + TS）                     │
│  components/ hooks/ store(Zustand)           │
│  依赖业务逻辑层接口，不直接碰持久化           │
└──────────────────┬──────────────────────────┘
                   │ 依赖
┌──────────────────▼──────────────────────────┐
│  ⚙️ 业务逻辑层（纯 TS，无 UI 依赖）          │
│  domain/   6 步定义、轨道模型、卡点规则       │
│  parser/   bibtex/pdf/docx/ocr 适配器        │
│  rules/    识别规则表（数据驱动）             │
│  纯函数，可独立单测                          │
└──────────────────┬──────────────────────────┘
                   │ 依赖
┌──────────────────▼──────────────────────────┐
│  💾 持久化层（抽象接口 + 实现）              │
│  storage/interface.ts   FileSystemPort       │
│  storage/web-adapter.ts      v1 实现         │
│  storage/tauri-adapter.ts    v2 预留         │
│  storage/capacitor-adapter.ts v3 预留        │
└─────────────────────────────────────────────┘
```

### 6.1 FileSystemPort 接口（架构预留的关键）

```ts
export interface FileSystemPort {
  pickProjectDir(): Promise<ProjectHandle>;
  readFile(handle: ProjectHandle, relPath: string): Promise<string>;
  writeFile(handle: ProjectHandle, relPath: string, content: string): Promise<void>;
  listDir(handle: ProjectHandle, relPath: string): Promise<DirEntry[]>;
  ensureDir(handle: ProjectHandle, relPath: string): Promise<void>;
  saveVersion(handle: ProjectHandle, snapshot: VersionSnapshot): Promise<void>;
}
```

上层（前端层、业务逻辑层）**只依赖此接口**，不知具体实现。换端只换 adapter，业务代码零改动。

### 6.2 状态管理（Zustand）

```ts
interface AppState {
  projects: ProjectMeta[];
  currentProject: ProjectHandle | null;
  currentStep: StepId | null;
  // actions
  openProject: (handle: ProjectHandle) => Promise<void>;
  navigateStep: (stepId: StepId) => void;
  updateTrack: (stepId: StepId, track: 'ai'|'human', patch: TrackPatch) => Promise<void>;
}
```

---

## 7. v1 功能清单

### 7.1 v1 包含

1. 项目管理（新建/打开/列表）
2. 双轨甘特图（6 步 × AI 轨/人轨）
3. 步骤详情子界面（4 区骨架）
4. 智能导入（粘贴/拖拽/上传）
5. 3 层识别引擎（扩展名 + 正则 + 人工确认）
6. 6 种整理区形态（问题树/引用表/大纲/段落墙/问题清单/检查表）
7. 卡点闸门 + 截止提醒 + 阻塞可视化
8. 本地文件持久化（project.json + 子目录）
9. 版本快照（.versions/）
10. 导入/导出 .json 备份
11. 响应式 UI（桌面优先，预留移动）

### 7.2 v1 不做（留 v2/v3）

1. 内置 LLM 集成（v2 可选插件）
2. 云同步 WebDAV/iCloud（v2）
3. 多人协作（场景 A 不需要）
4. 桌面原生打包（v2 Tauri）
5. iOS/安卓 App（v3 Capacitor）
6. OCR 实际调用（v1 留接口，默认关）
7. 引文风格自动转换（APA/MLA/GB）
8. PDF 标注/批注
9. 导师审阅工作流

---

## 8. 技术栈

| 层 | 技术 | 版本 |
|---|---|---|
| 框架 | React | 18+ |
| 构建 | Vite | 5+ |
| 语言 | TypeScript | 5+ |
| 状态 | Zustand | 4+ |
| 路由 | React Router | 6+ |
| 样式 | Tailwind CSS | 3+ |
| 文件系统 | File System Access API（原生）+ fallback | - |
| 解析库 | `@bibtex/parse`、`pdfjs-dist`、`mammoth`、`tesseract.js`（可选） | latest |
| 测试 | Vitest + Testing Library | latest |

---

## 9. 验收标准（v1）

### 9.1 项目管理

- [ ] AC-1：能新建项目，生成符合 §3.1 的文件夹结构
- [ ] AC-2：能打开已有项目文件夹并加载 project.json
- [ ] AC-3：能导出整个项目为单个 .json 备份文件
- [ ] AC-4：能从 .json 备份恢复项目

### 9.2 双轨甘特图

- [ ] AC-5：6 步每步显示 AI 轨（蓝）+ 人轨（橙），独立进度条
- [ ] AC-6：能拖拽调整任一轨道的起止周
- [ ] AC-7：红色"今天"线根据当前日期定位
- [ ] AC-8：点击任一轨道跳转到对应步骤详情页

### 9.3 步骤详情子界面

- [ ] AC-9：4 区骨架正确渲染（顶栏/左导航/AI 收件箱/整理区/笔记/底栏）
- [ ] AC-10：6 个整理区子组件按 step_id 正确切换
- [ ] AC-11：AI 收件箱支持粘贴文本、拖拽文件、点击上传三种入口
- [ ] AC-12：笔记区输入后 2 秒内自动保存到 my-notes.md

### 9.4 智能导入

- [ ] AC-13：导入 .bib 文件 → 识别为引用库 → 归类到 ② 文献 → 解析为 refs-table
- [ ] AC-14：导入 .pdf 文件 → 提取文本 → 启发式识别 → 建议归类
- [ ] AC-15：导入 .docx 文件 → mammoth 解析 → 启发式识别
- [ ] AC-16：粘贴纯文本含 DOI → 识别为引用，置信度 ≥90%
- [ ] AC-17：粘贴含多级编号文本 → 识别为大纲，置信度 ≥75%
- [ ] AC-18：置信度 <70% 时强制用户手动选类别
- [ ] AC-19：识别结果可改类别、改步骤后再入库

### 9.5 卡点与追踪

- [ ] AC-20：人轨卡点未勾选 → 下一步 AI 轨灰显且无法开工
- [ ] AC-21：步骤 deadline 临近 3 天 → 人轨变红 + 提醒
- [ ] AC-22：人轨未完成 → 后续 AI 轨显示"等待人工"灰色提示

### 9.6 版本与持久化

- [ ] AC-23：手动"保存版本" → 写入 .versions/vNNN-时间戳.json
- [ ] AC-24："确认当前轨道完成" → 自动生成版本快照
- [ ] AC-25：能从版本历史恢复到任一历史版本
- [ ] AC-26：刷新浏览器后状态不丢失（从文件系统重载）

### 9.7 架构合规

- [ ] AC-27：前端层无直接 import 持久化实现（只依赖 FileSystemPort 接口）
- [ ] AC-28：业务逻辑层无 React 依赖（可在 Node 环境单测）
- [ ] AC-29：换 FileSystemPort 实现不需要改业务代码

---

## 10. 风险与对策

| 风险 | 影响 | 对策 |
|---|---|---|
| File System Access API 仅 Chrome/Edge 支持 | Firefox/Safari 用户无法用 | v1 明确标注浏览器要求；提供 fallback：IndexedDB + 手动导入导出 |
| pdfjs-dist 体积大（~2MB） | 首屏慢 | 按需动态 import，仅在导入 PDF 时加载 |
| 启发式正则误判 | 内容归错步骤 | 强制人工确认层兜底；置信度阈值分级 |
| 大型项目（数百引用）性能 | 卡顿 | 整理区虚拟滚动；refs-table 分页 |
| 浏览器无文件写权限时 | 无法保存 | 降级到 IndexedDB + 提示"导出备份" |

---

## 11. 后续里程碑（非 v1）

- **v1.1**：OCR 实际启用、引文格式转换
- **v2**：Tauri 桌面原生打包、WebDAV 云同步、可选 LLM 集成
- **v3**：Capacitor 移动端、触摸交互重设计、iCloud/Drive 同步

---

## 12. 开放问题（实现阶段再定）

1. 整理区 6 组件的具体交互细节（如段落卡片墙的拖拽排序）—— 在 writing-plans 阶段细化
2. 版本快照的清理策略（保留最近 N 个？）—— 默认保留全部，v1.1 加清理
3. 多语言支持（中/英）—— v1 先中文，i18n 框架预留
