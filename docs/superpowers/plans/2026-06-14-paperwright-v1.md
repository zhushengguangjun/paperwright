# PaperWright v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first web app with a dual-track Gantt chart that visualizes the 6-step AI-assisted paper writing flow (AI track = feeding, human track = review), with smart import (no built-in LLM), step-detail sub-views, and local file persistence.

**Architecture:** Three-layer (frontend React / pure-TS business logic / port-based persistence). `FileSystemPort` abstracts all file I/O so the same business code ships to Web (v1), Tauri desktop (v2), and Capacitor mobile (v3) by swapping adapters. Business layer is pure functions with no React dependency — fully unit-testable in Node. UI layer is thin and tests only key interactions.

**Tech Stack:** React 18, Vite 5, TypeScript 5, Zustand 4, React Router 6, Tailwind CSS 3, Vitest + Testing Library, `@bibtex/parse`, `pdfjs-dist`, `mammoth`, `tesseract.js` (optional).

**Spec:** `docs/superpowers/specs/2026-06-14-paperwright-app-design.md`

**TDD policy:** Business layer (domain/parser/rules/storage) → strict TDD (test first, always). UI layer → test key interaction logic only, no layout/style tests.

---

## File Structure

```
论文撰写app/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── .gitignore
├── docs/                                    # spec & plan (already exists)
├── src/
│   ├── main.tsx                             # React entry
│   ├── App.tsx                              # Router root
│   ├── types/
│   │   ├── project.ts                       # ProjectMeta, Project, Track, Gate
│   │   ├── step-data.ts                     # 6 step data shapes union
│   │   └── import.ts                        # RecognizeResult, ParsedContent
│   ├── domain/                              # PURE TS, no React
│   │   ├── steps.ts                         # 6 step definitions, config-driven
│   │   ├── gates.ts                         # gate rules table (§3.4 of spec)
│   │   ├── track-progress.ts                # compute track progress, blocking logic
│   │   └── project.factory.ts               # create empty project (folders + json)
│   ├── parser/                              # PURE TS, no React
│   │   ├── file-router.ts                   # extension → parser dispatch
│   │   ├── bibtex-parser.ts                 # @bibtex/parse wrapper
│   │   ├── pdf-extractor.ts                 # pdfjs-dist wrapper
│   │   ├── docx-parser.ts                   # mammoth wrapper
│   │   ├── ocr-extractor.ts                 # tesseract.js wrapper (lazy load)
│   │   ├── heuristic-recognizer.ts          # regex rules → RecognizeResult
│   │   └── rules.ts                         # RULES table (data-driven)
│   ├── storage/                             # PURE TS interface + adapters
│   │   ├── interface.ts                     # FileSystemPort
│   │   ├── web-adapter.ts                   # File System Access API impl
│   │   ├── fallback-adapter.ts              # IndexedDB fallback (no FSAA)
│   │   └── project-io.ts                    # read/write project.json + step jsons
│   ├── store/
│   │   └── app-store.ts                     # Zustand store
│   ├── components/
│   │   ├── pages/
│   │   │   ├── ProjectListPage.tsx
│   │   │   ├── GanttPage.tsx
│   │   │   └── StepDetailPage.tsx
│   │   ├── gantt/
│   │   │   ├── DualTrackGantt.tsx
│   │   │   ├── TrackBar.tsx
│   │   │   ├── TodayMarker.tsx
│   │   │   └── GateIndicator.tsx
│   │   ├── step-detail/
│   │   │   ├── StepHeader.tsx
│   │   │   ├── StepNav.tsx
│   │   │   ├── AiInbox.tsx
│   │   │   ├── OrganizerPanel.tsx
│   │   │   ├── MyNotes.tsx
│   │   │   └── StepActionBar.tsx
│   │   ├── organizers/                      # 6 step-specific organizers
│   │   │   ├── QuestionTreeOrganizer.tsx
│   │   │   ├── RefsTableOrganizer.tsx
│   │   │   ├── OutlineTreeOrganizer.tsx
│   │   │   ├── ParagraphWallOrganizer.tsx
│   │   │   ├── IssueListOrganizer.tsx
│   │   │   ├── ChecklistOrganizer.tsx
│   │   │   └── registry.ts                  # stepId → organizer component map
│   │   ├── import/
│   │   │   ├── ImportWizard.tsx
│   │   │   ├── ImportEntry.tsx
│   │   │   ├── RecognizePreview.tsx
│   │   │   └── StructuredPreview.tsx
│   │   └── common/
│   │       ├── ProjectPicker.tsx
│   │       ├── ConfirmDialog.tsx
│   │       ├── GateModal.tsx
│   │       └── VersionHistory.tsx
│   └── utils/
│       ├── id.ts                            # id generator
│       └── date.ts                          # week math
├── tests/
│   ├── domain/
│   │   ├── steps.test.ts
│   │   ├── gates.test.ts
│   │   ├── track-progress.test.ts
│   │   └── project.factory.test.ts
│   ├── parser/
│   │   ├── file-router.test.ts
│   │   ├── bibtex-parser.test.ts
│   │   ├── pdf-extractor.test.ts
│   │   ├── docx-parser.test.ts
│   │   ├── heuristic-recognizer.test.ts
│   │   └── fixtures/                        # sample .bib/.pdf/.docx/.txt
│   │       ├── sample.bib
│   │       ├── sample.pdf
│   │       ├── sample.docx
│   │       └── outline.txt
│   ├── storage/
│   │   ├── web-adapter.test.ts
│   │   ├── fallback-adapter.test.ts
│   │   └── project-io.test.ts
│   └── components/
│       ├── DualTrackGantt.test.tsx
│       ├── OrganizerPanel.test.tsx
│       └── ImportWizard.test.tsx
```

**Key boundaries:**
- `domain/`, `parser/`, `storage/` → **zero React imports**. Testable in pure Node. (AC-28)
- `components/`, `store/` → depend on domain/storage interfaces, never on storage adapters directly. (AC-27, AC-29)
- Organizer components share `OrganizerProps` interface; `registry.ts` maps stepId → component (config-driven, §1 decision 3).

---

## Phasing (dependency order)

| Phase | Tasks | Goal |
|---|---|---|
| **0. Scaffold** | T1-T4 | git + Vite + deps + dir structure. Empty app boots. |
| **1. Types & Domain** | T5-T9 | Pure TS types, step defs, gate rules, track-progress. 100% unit tested. |
| **2. Parser & Recognition** | T10-T16 | 3-layer recognition engine. Parse .bib/.pdf/.docx + heuristics. |
| **3. Storage** | T17-T21 | FileSystemPort + Web adapter + fallback + project-io. |
| **4. Store & Routing** | T22-T24 | Zustand store + routes + ProjectPicker. |
| **5. Gantt UI** | T25-T28 | DualTrackGantt + TrackBar + TodayMarker + GateIndicator. |
| **6. Step Detail UI** | T29-T33 | 4-zone skeleton + 6 organizers + registry. |
| **7. Import UI** | T34-T36 | ImportWizard 4-step flow + RecognizePreview. |
| **8. Persistence & Versions** | T37-T39 | Save version + restore + reload on refresh. |
| **9. Integration & Polish** | T40-T42 | Export/import backup, responsive, end-to-end smoke test. |

42 tasks total. Each task is independently committable.

---

## Phase 0: Scaffold

### Task 1: Git init + .gitignore

**Files:**
- Create: `.gitignore`

- [ ] **Step 1: Initialize git repo**

```bash
cd "/Volumes/Disk2TB/Projects/项目/论文撰写app"
git init
git branch -m main
```

- [ ] **Step 2: Write .gitignore**

```gitignore
# deps
node_modules/

# build
dist/
dist-ssr/

# env
.env
.env.local

# editor
.vscode/*
!.vscode/extensions.json
.idea/
.DS_Store

# local project data (never commit user's papers)
.projects/

# superpowers brainstorm artifacts
.superpowers/

# logs
*.log
npm-debug.log*
```

- [ ] **Step 3: Commit**

```bash
git add .gitignore docs/
git commit -m "chore: init repo, add spec and plan"
```

---

### Task 2: Vite + React + TS scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`

- [ ] **Step 1: Scaffold with Vite (non-interactive)**

```bash
cd "/Volumes/Disk2TB/Projects/项目/论文撰写app"
npm create vite@latest . -- --template react-ts
```

If prompted about non-empty dir, answer "Ignore files and continue".

- [ ] **Step 2: Install base deps**

```bash
npm install
```

- [ ] **Step 3: Verify dev server boots**

```bash
npm run dev -- --port 5173 &
sleep 3
curl -sf http://localhost:5173/ | grep -q "Vite + React + TS" && echo "BOOT OK" || echo "BOOT FAIL"
kill %1 2>/dev/null
```

Expected: `BOOT OK`

- [ ] **Step 4: Clean scaffold boilerplate**

Replace `src/App.tsx` with minimal placeholder:

```tsx
export default function App() {
  return <div className="p-8 text-lg">PaperWright v1 — boot OK</div>;
}
```

Delete: `src/App.css`, `src/index.css` contents (keep empty file), `src/assets/react.svg`, `public/vite.svg`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + TS"
```

---

### Task 3: Install all dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install runtime deps**

```bash
npm install zustand react-router-dom @bibtex/parse pdfjs-dist mammoth tesseract.js
```

- [ ] **Step 2: Install dev deps**

```bash
npm install -D tailwindcss postcss autoprefixer vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom @types/node
```

- [ ] **Step 3: Install Tailwind**

```bash
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: install runtime and dev dependencies"
```

---

### Task 4: Configure Tailwind, Vitest, path aliases

**Files:**
- Create: `tailwind.config.js`, `postcss.config.js`, `vitest.config.ts`, `tests/setup.ts`
- Modify: `src/index.css`, `tsconfig.json`, `vite.config.ts`

- [ ] **Step 1: Write tailwind.config.js**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
```

- [ ] **Step 2: Write postcss.config.js**

```js
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
```

- [ ] **Step 3: Write src/index.css (Tailwind directives)**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 4: Write vitest.config.ts**

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
```

- [ ] **Step 5: Write tests/setup.ts**

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 6: Add path alias to tsconfig.json (compilerOptions)**

Add inside `compilerOptions`:
```json
{
  "baseUrl": ".",
  "paths": { "@/*": ["./src/*"] }
}
```

- [ ] **Step 7: Add alias to vite.config.ts**

Final `vite.config.ts`:
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
```

- [ ] **Step 8: Create source directory placeholders**

```bash
mkdir -p src/{types,domain,parser,storage,store,utils}
mkdir -p src/components/{pages,gantt,step-detail,organizers,import,common}
mkdir -p tests/{domain,parser,storage,components}
mkdir -p tests/parser/fixtures
```

Add `.gitkeep` to empty dirs if needed.

- [ ] **Step 9: Run a sanity test**

```bash
npx vitest run --reporter=verbose 2>&1 | tail -5
```

Expected: "No test files found" (fine — no tests yet, but vitest config works).

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: configure Tailwind, Vitest, path aliases, dir structure"
```

---

## Phase 1: Types & Domain (strict TDD)

### Task 5: Core types — project.ts

**Files:**
- Create: `src/types/project.ts`

- [ ] **Step 1: Write the type file**

```ts
export type StepId = 'topic' | 'literature' | 'skeleton' | 'draft' | 'review' | 'final';

export type TrackKind = 'ai' | 'human';

export type StepStatus = 'pending' | 'in_progress' | 'done' | 'blocked';

export interface Gate {
  id: string;
  label: string;
  checked: boolean;
}

export interface Track {
  startWeek: number;       // 1-based
  durationWeeks: number;
  progress: number;        // 0..100
  status: StepStatus;
  gates: Gate[];           // empty for AI track; empty for draft human track
}

export interface StepState {
  aiTrack: Track;
  humanTrack: Track;
}

export interface GanttConfig {
  totalWeeks: number;
  startDate: string;       // ISO date
}

export interface Project {
  schemaVersion: string;
  id: string;
  title: string;
  field: string;
  targetVenue: string;
  deadline: string;        // ISO date
  createdAt: string;
  updatedAt: string;
  steps: Record<StepId, StepState>;
  activeStep: StepId;
  ganttConfig: GanttConfig;
}

export interface ProjectMeta {
  id: string;
  title: string;
  deadline: string;
  updatedAt: string;
  dirName: string;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/types/project.ts
git commit -m "feat(types): add Project domain types"
```

Types file — no test needed (compiled by tsc).

---

### Task 6: Domain — steps.ts (6 step definitions, config-driven)

**Files:**
- Create: `src/domain/steps.ts`
- Test: `tests/domain/steps.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { STEPS, STEP_ORDER, getStep } from '@/domain/steps';

describe('steps config', () => {
  it('defines exactly 6 steps in order', () => {
    expect(STEP_ORDER).toEqual(['topic', 'literature', 'skeleton', 'draft', 'review', 'final']);
  });

  it('each step has id, label, aiRole, humanRole', () => {
    for (const id of STEP_ORDER) {
      const s = getStep(id);
      expect(s.id).toBe(id);
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.aiRole.length).toBeGreaterThan(0);
      expect(s.humanRole.length).toBeGreaterThan(0);
    }
  });

  it('topic step is first, final is last', () => {
    expect(STEPS[0].id).toBe('topic');
    expect(STEPS[5].id).toBe('final');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/domain/steps.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { StepId } from '@/types/project';

export interface StepDef {
  id: StepId;
  index: number;            // 1..6
  label: string;
  aiRole: string;           // short tag shown on AI track bar
  humanRole: string;        // short tag shown on human track bar
}

export const STEPS: StepDef[] = [
  { id: 'topic',       index: 1, label: '选题',       aiRole: '苏格拉底追问',   humanRole: '定方向' },
  { id: 'literature',  index: 2, label: '文献调研',   aiRole: '检索+摘要',       humanRole: '核实引用' },
  { id: 'skeleton',    index: 3, label: '搭骨架',     aiRole: '范文矩阵',        humanRole: '定论点结构' },
  { id: 'draft',       index: 4, label: '写初稿',     aiRole: '逐段扩写',        humanRole: '口述+接受' },
  { id: 'review',      index: 5, label: '审稿',       aiRole: '魔鬼辩护人',      humanRole: '决策修改' },
  { id: 'final',       index: 6, label: '润色定稿',   aiRole: '润色+核查',       humanRole: '通读签发' },
];

export const STEP_ORDER: StepId[] = STEPS.map(s => s.id);

export function getStep(id: StepId): StepDef {
  const s = STEPS.find(x => x.id === id);
  if (!s) throw new Error(`Unknown step: ${id}`);
  return s;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/domain/steps.test.ts
```
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/domain/steps.ts tests/domain/steps.test.ts
git commit -m "feat(domain): add 6-step definitions (config-driven)"
```

---

### Task 7: Domain — gates.ts (gate rules table)

**Files:**
- Create: `src/domain/gates.ts`
- Test: `tests/domain/gates.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { GATES_BY_STEP, BLOCKS_NEXT_STEP, getGatesFor } from '@/domain/gates';

describe('gates config', () => {
  it('topic has direction_confirmed gate', () => {
    const g = getGatesFor('topic');
    expect(g.map(x => x.id)).toEqual(['direction_confirmed']);
  });

  it('literature has ref_verified gate', () => {
    expect(getGatesFor('literature').map(x => x.id)).toEqual(['ref_verified']);
  });

  it('skeleton has outline_reviewed gate', () => {
    expect(getGatesFor('skeleton').map(x => x.id)).toEqual(['outline_reviewed']);
  });

  it('draft has NO gates (tracked by word count)', () => {
    expect(getGatesFor('draft')).toEqual([]);
  });

  it('review has all_issues_closed gate', () => {
    expect(getGatesFor('review').map(x => x.id)).toEqual(['all_issues_closed']);
  });

  it('final has final_signoff gate', () => {
    expect(getGatesFor('final').map(x => x.id)).toEqual(['final_signoff']);
  });

  it('BLOCKS_NEXT_STEP: topic/literature/skeleton/review block next; draft/final do not', () => {
    expect(BLOCKS_NEXT_STEP.topic).toBe(true);
    expect(BLOCKS_NEXT_STEP.literature).toBe(true);
    expect(BLOCKS_NEXT_STEP.skeleton).toBe(true);
    expect(BLOCKS_NEXT_STEP.draft).toBe(false);
    expect(BLOCKS_NEXT_STEP.review).toBe(true);
    expect(BLOCKS_NEXT_STEP.final).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/domain/gates.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { StepId } from '@/types/project';

export interface GateDef {
  id: string;
  label: string;
}

export const GATES_BY_STEP: Record<StepId, GateDef[]> = {
  topic:      [{ id: 'direction_confirmed', label: '研究方向已确认' }],
  literature: [{ id: 'ref_verified',         label: '所有引用至少核实一次' }],
  skeleton:   [{ id: 'outline_reviewed',     label: '论点 + 大纲已 review' }],
  draft:      [],
  review:     [{ id: 'all_issues_closed',    label: '所有审稿问题已决策' }],
  final:      [{ id: 'final_signoff',        label: '终审签发' }],
};

export const BLOCKS_NEXT_STEP: Record<StepId, boolean> = {
  topic: true,
  literature: true,
  skeleton: true,
  draft: false,
  review: true,
  final: false,
};

export function getGatesFor(stepId: StepId): GateDef[] {
  return GATES_BY_STEP[stepId];
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/domain/gates.test.ts
```
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/domain/gates.ts tests/domain/gates.test.ts
git commit -m "feat(domain): add gate rules table per spec §3.4"
```

---

### Task 8: Domain — track-progress.ts (progress + blocking logic)

**Files:**
- Create: `src/domain/track-progress.ts`
- Test: `tests/domain/track-progress.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import {
  areGatesSatisfied,
  isHumanTrackComplete,
  isStepUnlocked,
  computeStepProgress,
  nextBlockedStep,
} from '@/domain/track-progress';
import type { Project, StepState, Track } from '@/types/project';

const track = (over: Partial<Track> = {}): Track => ({
  startWeek: 1, durationWeeks: 2, progress: 0, status: 'pending',
  gates: [], ...over,
});

const stepState = (ai: Partial<Track> = {}, human: Partial<Track> = {}): StepState => ({
  aiTrack: track(ai), humanTrack: track(human),
});

const project = (steps: Partial<Record<string, StepState>>): Project => ({
  schemaVersion: '1.0', id: 'p1', title: 't', field: '', targetVenue: '',
  deadline: '2026-09-01', createdAt: '', updatedAt: '',
  activeStep: 'topic',
  ganttConfig: { totalWeeks: 12, startDate: '2026-06-15' },
  steps: {
    topic: stepState({ gates: [{ id: 'direction_confirmed', label: 'x', checked: false }] }),
    literature: stepState(),
    skeleton: stepState(),
    draft: stepState(),
    review: stepState(),
    final: stepState(),
    ...steps,
  } as Project['steps'],
});

describe('track-progress', () => {
  it('areGatesSatisfied: all gates checked → true', () => {
    const s = stepState({}, { gates: [{ id: 'g1', label: 'x', checked: true }] });
    expect(areGatesSatisfied(s.humanTrack)).toBe(true);
  });

  it('areGatesSatisfied: any gate unchecked → false', () => {
    const s = stepState({}, { gates: [{ id: 'g1', label: 'x', checked: false }] });
    expect(areGatesSatisfied(s.humanTrack)).toBe(false);
  });

  it('isHumanTrackComplete: gates satisfied + status done → true', () => {
    const s = stepState({}, { status: 'done', gates: [{ id: 'g', label: 'x', checked: true }] });
    expect(isHumanTrackComplete(s)).toBe(true);
  });

  it('isHumanTrackComplete: status not done → false', () => {
    const s = stepState({}, { status: 'in_progress', gates: [{ id: 'g', label: 'x', checked: true }] });
    expect(isHumanTrackComplete(s)).toBe(false);
  });

  it('isStepUnlocked: first step always unlocked', () => {
    expect(isStepUnlocked(project({}), 'topic')).toBe(true);
  });

  it('isStepUnlocked: literature unlocked when topic human complete + blocks', () => {
    const p = project({
      topic: stepState({}, { status: 'done', gates: [{ id: 'direction_confirmed', label: 'x', checked: true }] }),
    });
    expect(isStepUnlocked(p, 'literature')).toBe(true);
  });

  it('isStepUnlocked: literature blocked when topic human incomplete', () => {
    const p = project({
      topic: stepState({}, { status: 'in_progress', gates: [{ id: 'direction_confirmed', label: 'x', checked: false }] }),
    });
    expect(isStepUnlocked(p, 'literature')).toBe(false);
  });

  it('isStepUnlocked: draft always unlocked if skeleton done (draft does not block, but next step is draft)', () => {
    const p = project({
      skeleton: stepState({}, { status: 'done', gates: [{ id: 'outline_reviewed', label: 'x', checked: true }] }),
    });
    expect(isStepUnlocked(p, 'draft')).toBe(true);
  });

  it('computeStepProgress: average of ai + human progress', () => {
    const s = stepState({ progress: 100 }, { progress: 50 });
    expect(computeStepProgress(s)).toBe(75);
  });

  it('nextBlockedStep: returns first blocked step after given, or null', () => {
    const p = project({
      topic: stepState({}, { status: 'in_progress', gates: [{ id: 'g', label: 'x', checked: false }] }),
    });
    expect(nextBlockedStep(p, 'topic')).toBe('literature');
  });

  it('nextBlockedStep: returns null when all unblocked', () => {
    const p = project({
      topic: stepState({}, { status: 'done', gates: [{ id: 'g', label: 'x', checked: true }] }),
    });
    expect(nextBlockedStep(p, 'topic')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/domain/track-progress.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { Project, StepId, StepState, Track } from '@/types/project';
import { BLOCKS_NEXT_STEP } from '@/domain/gates';
import { STEP_ORDER } from '@/domain/steps';

export function areGatesSatisfied(track: Track): boolean {
  return track.gates.every(g => g.checked);
}

export function isHumanTrackComplete(step: StepState): boolean {
  return step.humanTrack.status === 'done' && areGatesSatisfied(step.humanTrack);
}

export function isStepUnlocked(project: Project, stepId: StepId): boolean {
  const idx = STEP_ORDER.indexOf(stepId);
  if (idx <= 0) return true;
  for (let i = 0; i < idx; i++) {
    const prevId = STEP_ORDER[i];
    if (!BLOCKS_NEXT_STEP[prevId]) continue;
    if (!isHumanTrackComplete(project.steps[prevId])) return false;
  }
  return true;
}

export function computeStepProgress(step: StepState): number {
  return Math.round((step.aiTrack.progress + step.humanTrack.progress) / 2);
}

export function nextBlockedStep(project: Project, fromStepId: StepId): StepId | null {
  const startIdx = STEP_ORDER.indexOf(fromStepId) + 1;
  for (let i = startIdx; i < STEP_ORDER.length; i++) {
    const id = STEP_ORDER[i];
    if (!isStepUnlocked(project, id)) return id;
  }
  return null;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/domain/track-progress.test.ts
```
Expected: PASS (11 tests).

- [ ] **Step 5: Commit**

```bash
git add src/domain/track-progress.ts tests/domain/track-progress.test.ts
git commit -m "feat(domain): add track progress and blocking logic"
```

---

### Task 9: Domain — project.factory.ts (create empty project)

**Files:**
- Create: `src/domain/project.factory.ts`, `src/utils/id.ts`
- Test: `tests/domain/project.factory.test.ts`

- [ ] **Step 1: Write utils/id.ts first (dependency)**

```ts
export function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}${rand}`;
}
```

- [ ] **Step 2: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { createEmptyProject } from '@/domain/project.factory';
import { GATES_BY_STEP } from '@/domain/gates';

describe('createEmptyProject', () => {
  it('returns a Project with all 6 steps', () => {
    const p = createEmptyProject({
      title: 'My Paper',
      deadline: '2026-09-01',
      startDate: '2026-06-15',
      totalWeeks: 12,
    });
    const ids = Object.keys(p.steps);
    expect(ids).toEqual(['topic', 'literature', 'skeleton', 'draft', 'review', 'final']);
  });

  it('seeds each step human track with its gates (unchecked)', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.steps.topic.humanTrack.gates.map(g => g.id))
      .toEqual(GATES_BY_STEP.topic.map(g => g.id));
    expect(p.steps.topic.humanTrack.gates[0].checked).toBe(false);
  });

  it('draft step has empty gates array', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.steps.draft.humanTrack.gates).toEqual([]);
  });

  it('default track values: status pending, progress 0, startWeek 1', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    const t = p.steps.topic.aiTrack;
    expect(t.status).toBe('pending');
    expect(t.progress).toBe(0);
    expect(t.startWeek).toBe(1);
    expect(t.durationWeeks).toBeGreaterThan(0);
  });

  it('activeStep defaults to topic', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.activeStep).toBe('topic');
  });

  it('schemaVersion is 1.0', () => {
    const p = createEmptyProject({
      title: 'x', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12,
    });
    expect(p.schemaVersion).toBe('1.0');
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

```bash
npx vitest run tests/domain/project.factory.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 4: Write minimal implementation**

```ts
import type { Project, StepId, StepState, Track } from '@/types/project';
import { GATES_BY_STEP } from '@/domain/gates';
import { STEP_ORDER } from '@/domain/steps';
import { genId } from '@/utils/id';

export interface CreateProjectInput {
  title: string;
  field?: string;
  targetVenue?: string;
  deadline: string;
  startDate: string;
  totalWeeks: number;
}

export function createEmptyProject(input: CreateProjectInput): Project {
  const now = new Date().toISOString();
  const steps = {} as Project['steps'];
  for (const id of STEP_ORDER) {
    const gates = GATES_BY_STEP[id].map(g => ({ ...g, checked: false }));
    const aiTrack: Track = { startWeek: 1, durationWeeks: 2, progress: 0, status: 'pending', gates: [] };
    const humanTrack: Track = { startWeek: 1, durationWeeks: 2, progress: 0, status: 'pending', gates };
    steps[id] = { aiTrack, humanTrack } as StepState;
  }
  return {
    schemaVersion: '1.0',
    id: genId('proj'),
    title: input.title,
    field: input.field ?? '',
    targetVenue: input.targetVenue ?? '',
    deadline: input.deadline,
    createdAt: now,
    updatedAt: now,
    steps,
    activeStep: 'topic',
    ganttConfig: { totalWeeks: input.totalWeeks, startDate: input.startDate },
  };
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run tests/domain/project.factory.test.ts
```
Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
git add src/domain/project.factory.ts src/utils/id.ts tests/domain/project.factory.test.ts
git commit -m "feat(domain): add createEmptyProject factory"
```

---

## Phase 2: Parser & Recognition (strict TDD)

### Task 10: Types — import.ts

**Files:**
- Create: `src/types/import.ts`

- [ ] **Step 1: Write the type file**

```ts
import type { StepId } from './project';

export type ContentType =
  | 'ref'           // citation entry
  | 'summary'       // abstract / literature summary
  | 'outline'       // numbered outline
  | 'paragraph'     // draft paragraph
  | 'review-issue'  // reviewer comment
  | 'topic';        // research direction

export interface RefItem {
  index: number;
  raw: string;
  authors?: string[];
  year?: number;
  title?: string;
  doi?: string;
}

export interface ParsedContent {
  type: ContentType;
  rawText: string;
  refs?: RefItem[];          // when type === 'ref'
}

export interface RecognizeResult {
  type: ContentType;
  confidence: number;        // 0..1
  suggestedStep: StepId;
  parsed?: ParsedContent;
  matchedRules: string[];
}

export interface ImportSource {
  kind: 'paste' | 'file';
  filename?: string;
  extension?: string;        // e.g. 'bib', 'pdf', 'docx', 'txt'
  text: string;              // raw or extracted text
  file?: File;               // original File (for binary parsers)
}
```

- [ ] **Step 2: Commit**

```bash
git add src/types/import.ts
git commit -m "feat(types): add import & recognition types"
```

---

### Task 11: Parser — rules.ts (data-driven rule table)

**Files:**
- Create: `src/parser/rules.ts`
- Test: `tests/parser/rules.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { RULES } from '@/parser/rules';

describe('recognition rules table', () => {
  it('has a rule for ref with minConfidence 0.9', () => {
    const r = RULES.find(x => x.type === 'ref')!;
    expect(r.suggestedStep).toBe('literature');
    expect(r.minConfidence).toBeGreaterThanOrEqual(0.9);
    expect(r.patterns.length).toBeGreaterThan(0);
  });

  it('has a rule for outline with minMatches 3', () => {
    const r = RULES.find(x => x.type === 'outline')!;
    expect(r.suggestedStep).toBe('skeleton');
    expect(r.minMatches).toBe(3);
  });

  it('has a rule for review-issue with minMatches 2', () => {
    const r = RULES.find(x => x.type === 'review-issue')!;
    expect(r.suggestedStep).toBe('review');
    expect(r.minMatches).toBe(2);
  });

  it('has a rule for paragraph with suggestedStep draft', () => {
    const r = RULES.find(x => x.type === 'paragraph')!;
    expect(r.suggestedStep).toBe('draft');
  });

  it('has a rule for topic', () => {
    const r = RULES.find(x => x.type === 'topic')!;
    expect(r.suggestedStep).toBe('topic');
  });

  it('all patterns are valid RegExp', () => {
    for (const rule of RULES) {
      for (const p of rule.patterns) {
        expect(p).toBeInstanceOf(RegExp);
      }
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/parser/rules.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { ContentType } from '@/types/import';
import type { StepId } from '@/types/project';

export interface RecognizeRule {
  type: ContentType;
  patterns: RegExp[];
  suggestedStep: StepId;
  minConfidence: number;     // baseline confidence when matched
  minMatches?: number;       // how many pattern hits required (default 1)
}

export const RULES: RecognizeRule[] = [
  {
    type: 'ref',
    patterns: [
      /DOI:\s*10\.\S{4,}/i,
      /@[a-z]+\{[^,]+,/i,
      /\b[A-Z][a-z]+,\s+[A-Z]\.\s*\(\d{4}\)\./,
    ],
    suggestedStep: 'literature',
    minConfidence: 0.9,
  },
  {
    type: 'summary',
    patterns: [
      /\babstract\b/i,
      /摘要/,
    ],
    suggestedStep: 'literature',
    minConfidence: 0.7,
    minMatches: 1,
  },
  {
    type: 'outline',
    patterns: [
      /^(?:\d+\.)+\s+\S+/m,
      /^第[一二三四五六七八九十]+[章节]/m,
    ],
    suggestedStep: 'skeleton',
    minConfidence: 0.75,
    minMatches: 3,
  },
  {
    type: 'review-issue',
    patterns: [
      /(?:问题|不足|建议|局限|缺陷|weakness|limitation|issue|concern)/i,
    ],
    suggestedStep: 'review',
    minConfidence: 0.7,
    minMatches: 2,
  },
  {
    type: 'paragraph',
    patterns: [
      /[A-Za-z\u4e00-\u9fa5]{200,}/,  // long run of letters/CJK → continuous prose
    ],
    suggestedStep: 'draft',
    minConfidence: 0.6,
  },
  {
    type: 'topic',
    patterns: [
      /(?:研究方向|为什么|意义|hypothesis|研究问题)/i,
    ],
    suggestedStep: 'topic',
    minConfidence: 0.6,
    minMatches: 1,
  },
];
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/parser/rules.test.ts
```
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/parser/rules.ts tests/parser/rules.test.ts
git commit -m "feat(parser): add data-driven recognition rules table"
```

---

### Task 12: Parser — heuristic-recognizer.ts

**Files:**
- Create: `src/parser/heuristic-recognizer.ts`
- Test: `tests/parser/heuristic-recognizer.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { recognize } from '@/parser/heuristic-recognizer';

describe('heuristic recognizer', () => {
  it('recognizes DOI text as ref with confidence >= 0.9', () => {
    const text = 'See Wang (2023). DOI:10.1109/SENSOR.2023.12345 for details.';
    const r = recognize(text);
    expect(r.type).toBe('ref');
    expect(r.confidence).toBeGreaterThanOrEqual(0.9);
    expect(r.suggestedStep).toBe('literature');
  });

  it('recognizes bibtex @article as ref', () => {
    const text = '@article{wang2023,\n  title={OBE Reform},\n  author={Wang, L.},\n  year={2023}\n}';
    const r = recognize(text);
    expect(r.type).toBe('ref');
    expect(r.suggestedStep).toBe('literature');
  });

  it('recognizes multi-level outline (3+ matches)', () => {
    const text = '1. 引言\n1.1 研究背景\n1.2 研究意义\n2. 文献综述\n2.1 国内研究';
    const r = recognize(text);
    expect(r.type).toBe('outline');
    expect(r.suggestedStep).toBe('skeleton');
  });

  it('does NOT classify as outline with fewer than 3 numbered lines', () => {
    const text = '1. only one\n2. second line';
    const r = recognize(text);
    expect(r.type).not.toBe('outline');
  });

  it('recognizes review issues (2+ matches)', () => {
    const text = '问题：方法论不足。建议：补充实验组。局限：样本量小。';
    const r = recognize(text);
    expect(r.type).toBe('review-issue');
    expect(r.suggestedStep).toBe('review');
  });

  it('recognizes long prose as paragraph', () => {
    const text = 'A'.repeat(250);
    const r = recognize(text);
    expect(r.type).toBe('paragraph');
    expect(r.suggestedStep).toBe('draft');
  });

  it('returns matchedRules array (non-empty when matched)', () => {
    const text = 'DOI:10.1109/xxx';
    const r = recognize(text);
    expect(r.matchedRules.length).toBeGreaterThan(0);
  });

  it('low-confidence (< min) result: still returns best guess but flagged', () => {
    const text = '随便一句话没有明显特征';
    const r = recognize(text);
    expect(r.confidence).toBeLessThan(0.7);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/parser/heuristic-recognizer.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { RecognizeResult } from '@/types/import';
import { RULES } from '@/parser/rules';

export function recognize(text: string): RecognizeResult {
  const scored = RULES.map(rule => {
    const matchCounts = rule.patterns.map(p => (text.match(new RegExp(p.source, p.flags.includes('g') ? p.flags : p.flags + 'g')) || []).length);
    const totalMatches = matchCounts.reduce((a, b) => a + b, 0);
    const patternsHit = matchCounts.filter(c => c > 0).length;
    const minMatches = rule.minMatches ?? 1;
    const meetsThreshold = totalMatches >= minMatches;
    const confidence = meetsThreshold
      ? Math.min(1, rule.minConfidence * (1 + 0.1 * (totalMatches - minMatches)))
      : (patternsHit > 0 ? rule.minConfidence * 0.5 : 0);
    return { rule, totalMatches, meetsThreshold, confidence };
  })
  .filter(s => s.confidence > 0)
  .sort((a, b) => b.confidence - a.confidence);

  if (scored.length === 0) {
    return {
      type: 'paragraph',
      confidence: 0.3,
      suggestedStep: 'draft',
      matchedRules: [],
    };
  }

  const best = scored[0];
  return {
    type: best.rule.type,
    confidence: Math.round(best.confidence * 100) / 100,
    suggestedStep: best.rule.suggestedStep,
    matchedRules: best.rule.patterns
      .map(p => p.source)
      .filter(src => new RegExp(src).test(text))
      .slice(0, 3),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/parser/heuristic-recognizer.test.ts
```
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/parser/heuristic-recognizer.ts tests/parser/heuristic-recognizer.test.ts
git commit -m "feat(parser): add heuristic recognizer with confidence scoring"
```

---

### Task 13: Parser — bibtex-parser.ts

**Files:**
- Create: `src/parser/bibtex-parser.ts`
- Create: `tests/parser/fixtures/sample.bib`
- Test: `tests/parser/bibtex-parser.test.ts`

- [ ] **Step 1: Create fixture file**

`tests/parser/fixtures/sample.bib`:
```
@article{wang2023obe,
  title = {OBE-based reform of sensor course assessment},
  author = {Wang, Lei and Chen, Yu},
  year = {2023},
  doi = {10.1109/SENSOR.2023.12345},
  journal = {IEEE Trans. Education}
}

@inproceedings{smith2022sensor,
  title = {Sensor teaching methods},
  author = {Smith, John},
  year = {2022},
  doi = {10.1016/j.compedu.2022.1}
}
```

- [ ] **Step 2: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseBibtex } from '@/parser/bibtex-parser';

const fixture = readFileSync(join(__dirname, 'fixtures/sample.bib'), 'utf8');

describe('bibtex parser', () => {
  it('parses 2 entries from sample fixture', () => {
    const refs = parseBibtex(fixture);
    expect(refs).toHaveLength(2);
  });

  it('extracts index starting at 1', () => {
    const refs = parseBibtex(fixture);
    expect(refs[0].index).toBe(1);
    expect(refs[1].index).toBe(2);
  });

  it('extracts title, author, year, doi', () => {
    const refs = parseBibtex(fixture);
    expect(refs[0].title).toContain('OBE');
    expect(refs[0].authors?.[0]).toContain('Wang');
    expect(refs[0].year).toBe(2023);
    expect(refs[0].doi).toContain('10.1109');
  });

  it('raw field contains original entry text', () => {
    const refs = parseBibtex(fixture);
    expect(refs[0].raw).toContain('@article');
  });

  it('empty input returns empty array', () => {
    expect(parseBibtex('')).toEqual([]);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

```bash
npx vitest run tests/parser/bibtex-parser.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 4: Write minimal implementation**

Note: `@bibtex/parse` exports `parse` or `bibParser`. We use a try/catch with feature-detection so the parser degrades gracefully. Implementation:

```ts
import type { RefItem } from '@/types/import';

interface RawEntry {
  itemType?: string;
  entryKey?: string;
  entryTags?: Record<string, string>;
  properties?: Record<string, string>;
}

export function parseBibtex(bibText: string): RefItem[] {
  if (!bibText.trim()) return [];
  let entries: RawEntry[] = [];
  try {
    const mod = require('@bibtex/parse');
    const parseFn = mod.parse || mod.bibParser?.parse || mod.default?.parse;
    const parsed = parseFn(bibText);
    entries = parsed.entries ?? parsed ?? [];
  } catch {
    entries = naiveSplit(bibText);
  }
  return entries.map((e, i) => toRefItem(e, i + 1));
}

function naiveSplit(text: string): RawEntry[] {
  return text.split(/(?=@\w+\{)/).map(chunk => {
    const tags: Record<string, string> = {};
    const titleMatch = chunk.match(/title\s*=\s*[{\"]+([^}\"\f]+)[}\"]/i);
    const authorMatch = chunk.match(/author\s*=\s*[{\"]+([^}\"\f]+)[}\"]/i);
    const yearMatch = chunk.match(/year\s*=\s*[{\"]?(\d{4})[}\"]?/i);
    const doiMatch = chunk.match(/doi\s*=\s*[{\"]+([^}\"\f]+)[}\"]/i);
    if (titleMatch) tags.title = titleMatch[1].trim();
    if (authorMatch) tags.author = authorMatch[1].trim();
    if (yearMatch) tags.year = yearMatch[1];
    if (doiMatch) tags.doi = doiMatch[1].trim();
    return { entryTags: tags, properties: { raw: chunk } };
  }).filter(e => Object.keys(e.entryTags ?? {}).length > 0);
}

function toRefItem(e: RawEntry, index: number): RefItem {
  const tags = e.entryTags ?? {};
  return {
    index,
    raw: (e.properties?.raw as string) ?? JSON.stringify(e),
    authors: tags.author ? tags.author.split(/\s+and\s+|,\s*/) : undefined,
    year: tags.year ? Number(tags.year) : undefined,
    title: tags.title,
    doi: tags.doi,
  };
}
```

Note on `require`: In Vite/ESM, replace with dynamic import at integration time. For tests under vitest (Node), `require` works. The integration adapter (file-router) will use `await import('@bibtex/parse')` dynamically.

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run tests/parser/bibtex-parser.test.ts
```
Expected: PASS (5 tests). If the library's API differs, the naiveSplit fallback ensures parsing still works.

- [ ] **Step 6: Commit**

```bash
git add src/parser/bibtex-parser.ts tests/parser/bibtex-parser.test.ts tests/parser/fixtures/sample.bib
git commit -m "feat(parser): add bibtex parser with graceful fallback"
```

---

### Task 14: Parser — docx-parser.ts

**Files:**
- Create: `src/parser/docx-parser.ts`
- Test: `tests/parser/docx-parser.test.ts`

- [ ] **Step 1: Write the failing test**

Since generating a real .docx fixture in-test is complex, we mock mammoth. The test verifies the integration contract.

```ts
import { describe, it, expect, vi } from 'vitest';
import { parseDocx } from '@/parser/docx-parser';

vi.mock('mammoth', () => ({
  default: {
    convertToHtml: vi.fn().mockResolvedValue({ value: '<p>Hello <strong>world</strong></p>', messages: [] }),
  },
}));

describe('docx parser', () => {
  it('converts docx ArrayBuffer to plain text', async () => {
    const buffer = new ArrayBuffer(8);
    const text = await parseDocx(buffer);
    expect(text).toContain('Hello');
    expect(text).toContain('world');
    expect(text).not.toContain('<');   // HTML stripped
  });

  it('strips HTML tags', async () => {
    const buffer = new ArrayBuffer(8);
    const text = await parseDocx(buffer);
    expect(text).not.toContain('<p>');
    expect(text).not.toContain('<strong>');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/parser/docx-parser.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import mammoth from 'mammoth';

export async function parseDocx(buffer: ArrayBuffer): Promise<string> {
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });
  return htmlToText(html);
}

function htmlToText(html: string): string {
  const withBreaks = html.replace(/<\/(p|div|h[1-6]|li)>/gi, '\n');
  return withBreaks.replace(/<[^>]+>/g, '').trim();
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/parser/docx-parser.test.ts
```
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/parser/docx-parser.ts tests/parser/docx-parser.test.ts
git commit -m "feat(parser): add docx parser via mammoth"
```

---

### Task 15: Parser — pdf-extractor.ts

**Files:**
- Create: `src/parser/pdf-extractor.ts`
- Test: `tests/parser/pdf-extractor.test.ts`

- [ ] **Step 1: Write the failing test**

pdfjs needs a real PDF; we mock the text-extraction layer to test our wrapper's contract.

```ts
import { describe, it, expect, vi } from 'vitest';
import { extractPdfText } from '@/parser/pdf-extractor';

vi.mock('pdfjs-dist', () => {
  const fakePage = {
    getTextContent: vi.fn().mockResolvedValue({
      items: [
        { str: 'Title ' }, { str: 'of doc' },
        { str: ' body text here' },
      ],
    }),
  };
  return {
    default: {
      getDocument: vi.fn().mockReturnValue({
        promise: Promise.resolve({ numPages: 1, getPage: () => Promise.resolve(fakePage) }),
      }),
    },
  };
});

describe('pdf extractor', () => {
  it('extracts concatenated text from all pages', async () => {
    const buffer = new ArrayBuffer(8);
    const text = await extractPdfText(buffer);
    expect(text).toContain('Title of doc');
    expect(text).toContain('body text');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/parser/pdf-extractor.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import * as pdfjsLib from 'pdfjs-dist';

export async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const doc = await loadingTask.promise;
  const parts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    parts.push(content.items.map((it: any) => it.str).join(''));
  }
  return parts.join('\n').trim();
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/parser/pdf-extractor.test.ts
```
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add src/parser/pdf-extractor.ts tests/parser/pdf-extractor.test.ts
git commit -m "feat(parser): add pdf text extractor via pdfjs-dist"
```

---

### Task 16: Parser — file-router.ts (orchestrator, layer 1 + 2)

**Files:**
- Create: `src/parser/file-router.ts`
- Test: `tests/parser/file-router.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, vi } from 'vitest';
import { routeImport } from '@/parser/file-router';

vi.mock('@/parser/pdf-extractor', () => ({
  extractPdfText: vi.fn().mockResolvedValue('extracted pdf text'),
}));
vi.mock('@/parser/docx-parser', () => ({
  parseDocx: vi.fn().mockResolvedValue('extracted docx text'),
}));

describe('file-router routeImport', () => {
  it('routes .bib to literature with parsed refs', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'bib', filename: 'refs.bib',
      text: '@article{w2023,\n title={X},\n doi={10.1109/a}\n}',
    });
    expect(result.suggestedStep).toBe('literature');
    expect(result.type).toBe('ref');
    expect(result.parsed?.refs?.length).toBe(1);
  });

  it('routes .pdf through extractor then heuristic', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'pdf', filename: 'p.pdf', text: '',
      file: new File([''], 'p.pdf'),
    });
    expect(result.parsed?.rawText).toBe('extracted pdf text');
  });

  it('routes .docx through mammoth then heuristic', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'docx', filename: 'd.docx', text: '',
      file: new File([''], 'd.docx'),
    });
    expect(result.parsed?.rawText).toBe('extracted docx text');
  });

  it('routes plain text via heuristic only', async () => {
    const result = await routeImport({
      kind: 'paste', text: 'DOI:10.1109/xxx',
    });
    expect(result.type).toBe('ref');
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('unknown extension: fall through to heuristic on raw text', async () => {
    const result = await routeImport({
      kind: 'file', extension: 'md', filename: 'n.md', text: 'DOI:10.1109/y',
    });
    expect(result.type).toBe('ref');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/parser/file-router.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { ImportSource, RecognizeResult, ParsedContent, RefItem } from '@/types/import';
import { recognize } from '@/parser/heuristic-recognizer';
import { parseBibtex } from '@/parser/bibtex-parser';
import { extractPdfText } from '@/parser/pdf-extractor';
import { parseDocx } from '@/parser/docx-parser';

export async function routeImport(source: ImportSource): Promise<RecognizeResult> {
  let text = source.text;
  let refs: RefItem[] | undefined;

  if (source.extension === 'bib') {
    refs = parseBibtex(text);
    return {
      type: 'ref', confidence: 0.98, suggestedStep: 'literature',
      matchedRules: ['*.bib'],
      parsed: { type: 'ref', rawText: text, refs },
    };
  }

  if (source.extension === 'pdf' && source.file) {
    text = await extractPdfText(await source.file.arrayBuffer());
  } else if (source.extension === 'docx' && source.file) {
    text = await parseDocx(await source.file.arrayBuffer());
  }

  const heur = recognize(text);
  const parsed: ParsedContent = { type: heur.type, rawText: text, refs };
  return { ...heur, parsed };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/parser/file-router.test.ts
```
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/parser/file-router.ts tests/parser/file-router.test.ts
git commit -m "feat(parser): add file-router orchestrating 3-layer recognition"
```

---

## Phase 3: Storage (strict TDD, port-based)

### Task 17: Storage — interface.ts (FileSystemPort)

**Files:**
- Create: `src/storage/interface.ts`

- [ ] **Step 1: Write the interface file**

```ts
export interface DirEntry {
  name: string;
  kind: 'file' | 'directory';
}

export interface ProjectHandle {
  dirName: string;
  raw: unknown;            // Web: FileSystemDirectoryHandle; Fallback: string key
}

export interface VersionSnapshot {
  versionId: string;
  createdAt: string;
  trigger: 'manual_save' | 'track_complete';
  project: unknown;
  stepData: Record<string, unknown>;
}

export interface StorageCapabilities {
  hasFileSystemAccess: boolean;
  supportsSubdirs: boolean;
  persistentAcrossSessions: boolean;
}

export interface FileSystemPort {
  pickProjectDir(): Promise<ProjectHandle | null>;
  createProjectDir(dirName: string): Promise<ProjectHandle>;
  readFile(handle: ProjectHandle, relPath: string): Promise<string>;
  writeFile(handle: ProjectHandle, relPath: string, content: string): Promise<void>;
  listDir(handle: ProjectHandle, relPath: string): Promise<DirEntry[]>;
  ensureDir(handle: ProjectHandle, relPath: string): Promise<void>;
  exists(handle: ProjectHandle, relPath: string): Promise<boolean>;
  saveVersion(handle: ProjectHandle, snapshot: VersionSnapshot): Promise<void>;
  listVersions(handle: ProjectHandle): Promise<VersionSnapshot[]>;
  capabilities(): StorageCapabilities;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/storage/interface.ts
git commit -m "feat(storage): define FileSystemPort interface and capabilities"
```

---

### Task 18: Storage — fallback-adapter.ts (IndexedDB)

**Files:**
- Create: `src/storage/fallback-adapter.ts`
- Test: `tests/storage/fallback-adapter.test.ts`

- [ ] **Step 1: Ensure fake-indexeddb available**

```bash
npm i -D fake-indexeddb
echo "import 'fake-indexeddb/auto';" >> tests/setup.ts
```

- [ ] **Step 2: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { FallbackAdapter } from '@/storage/fallback-adapter';

describe('FallbackAdapter (IndexedDB)', () => {
  let adapter: FallbackAdapter;
  beforeEach(() => {
    adapter = new FallbackAdapter();
    indexedDB.deleteDatabase('paperwright');
  });

  it('createProjectDir returns handle with dirName', async () => {
    const h = await adapter.createProjectDir('my-paper');
    expect(h.dirName).toBe('my-paper');
  });

  it('writeFile + readFile round-trips', async () => {
    const h = await adapter.createProjectDir('p1');
    await adapter.writeFile(h, 'project.json', '{"a":1}');
    expect(await adapter.readFile(h, 'project.json')).toBe('{"a":1}');
  });

  it('nested path works', async () => {
    const h = await adapter.createProjectDir('p2');
    await adapter.writeFile(h, 'dir/nested.txt', 'hello');
    expect(await adapter.readFile(h, 'dir/nested.txt')).toBe('hello');
  });

  it('listDir returns entries', async () => {
    const h = await adapter.createProjectDir('p3');
    await adapter.writeFile(h, 'a.txt', '1');
    await adapter.writeFile(h, 'b.txt', '2');
    const names = (await adapter.listDir(h, '')).map(e => e.name).sort();
    expect(names).toEqual(['a.txt', 'b.txt']);
  });

  it('exists true after write, false before', async () => {
    const h = await adapter.createProjectDir('p4');
    expect(await adapter.exists(h, 'x.txt')).toBe(false);
    await adapter.writeFile(h, 'x.txt', 'data');
    expect(await adapter.exists(h, 'x.txt')).toBe(true);
  });

  it('saveVersion + listVersions round-trip', async () => {
    const h = await adapter.createProjectDir('p5');
    await adapter.saveVersion(h, {
      versionId: 'v001', createdAt: '2026-06-15T10:00:00Z',
      trigger: 'manual_save', project: { id: 'p' }, stepData: {},
    });
    const list = await adapter.listVersions(h);
    expect(list).toHaveLength(1);
    expect(list[0].versionId).toBe('v001');
  });

  it('capabilities hasFileSystemAccess=false', () => {
    expect(adapter.capabilities().hasFileSystemAccess).toBe(false);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

```bash
npx vitest run tests/storage/fallback-adapter.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 4: Write minimal implementation**

```ts
import type {
  FileSystemPort, ProjectHandle, DirEntry, VersionSnapshot, StorageCapabilities,
} from '@/storage/interface';

const DB_NAME = 'paperwright';
const STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const store = db.transaction(STORE, mode).objectStore(STORE);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class FallbackAdapter implements FileSystemPort {
  private dbPromise?: Promise<IDBDatabase>;
  private db() { this.dbPromise ??= openDb(); return this.dbPromise; }
  private key(h: ProjectHandle, relPath: string) { return `${h.dirName}/${relPath}`; }

  async pickProjectDir(): Promise<ProjectHandle | null> {
    const dirName = prompt('Enter project folder name:') ?? '';
    return dirName ? this.createProjectDir(dirName) : null;
  }

  async createProjectDir(dirName: string): Promise<ProjectHandle> {
    const handle: ProjectHandle = { dirName, raw: dirName };
    await this.writeFile(handle, 'project.json', '{}');
    return handle;
  }

  async readFile(h: ProjectHandle, relPath: string): Promise<string> {
    const db = await this.db();
    return (await tx<string | undefined>(db, 'readonly', s => s.get(this.key(h, relPath)))) ?? '';
  }

  async writeFile(h: ProjectHandle, relPath: string, content: string): Promise<void> {
    const db = await this.db();
    await tx(db, 'readwrite', s => s.put(content, this.key(h, relPath)));
  }

  async listDir(h: ProjectHandle, relPath: string): Promise<DirEntry[]> {
    const db = await this.db();
    const allKeys = (await tx<IDBValidKey[]>(db, 'readonly', s => s.getAllKeys())) as string[];
    const prefix = `${h.dirName}/${relPath ? relPath + '/' : ''}`;
    const names = new Set<string>();
    for (const k of allKeys) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      const i = rest.indexOf('/');
      names.add(i === -1 ? rest : rest.slice(0, i));
    }
    return [...names].map(name => ({ name, kind: name.includes('.') ? 'file' as const : 'directory' as const }));
  }

  async ensureDir(): Promise<void> { /* no-op */ }
  async exists(h: ProjectHandle, relPath: string): Promise<boolean> {
    const db = await this.db();
    return (await tx<number>(db, 'readonly', s => s.count(this.key(h, relPath)))) > 0;
  }

  async saveVersion(h: ProjectHandle, snapshot: VersionSnapshot): Promise<void> {
    await this.writeFile(h, `.versions/${snapshot.versionId}.json`, JSON.stringify(snapshot, null, 2));
  }

  async listVersions(h: ProjectHandle): Promise<VersionSnapshot[]> {
    const entries = await this.listDir(h, '.versions');
    const out: VersionSnapshot[] = [];
    for (const e of entries) {
      if (!e.name.endsWith('.json')) continue;
      try { out.push(JSON.parse(await this.readFile(h, `.versions/${e.name}`))); } catch { /* skip */ }
    }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  capabilities(): StorageCapabilities {
    return { hasFileSystemAccess: false, supportsSubdirs: true, persistentAcrossSessions: true };
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run tests/storage/fallback-adapter.test.ts
```
Expected: PASS (7 tests).

- [ ] **Step 6: Commit**

```bash
git add src/storage/fallback-adapter.ts tests/storage/fallback-adapter.test.ts tests/setup.ts package.json package-lock.json
git commit -m "feat(storage): add IndexedDB fallback adapter"
```

---

### Task 19: Storage — web-adapter.ts (File System Access API)

**Files:**
- Create: `src/storage/web-adapter.ts`
- Test: `tests/storage/web-adapter.test.ts`

- [ ] **Step 1: Write the failing test**

Test uses fake directory handles (jsdom cannot run real FSAA).

```ts
import { describe, it, expect } from 'vitest';
import { WebAdapter } from '@/storage/web-adapter';

class FakeFileHandle {
  constructor(private text: string) {}
  async getFile() { return { text: () => Promise.resolve(this.text) }; }
  async createWritable() {
    let buf = '';
    return { write: (c: string) => { buf = c; }, close: () => { this.text = buf; } };
  }
}

class FakeDirHandle {
  children = new Map<string, FakeFileHandle | FakeDirHandle>();
  constructor(public name = '') {}
  async getFileHandle(name: string, opts?: any) {
    let c = this.children.get(name);
    if (!c && opts?.create) { c = new FakeFileHandle(''); this.children.set(name, c); }
    if (!(c instanceof FakeFileHandle)) throw new Error('not a file');
    return c;
  }
  async getDirectoryHandle(name: string, opts?: any) {
    let c = this.children.get(name);
    if (!c && opts?.create) { c = new FakeDirHandle(name); this.children.set(name, c); }
    if (!(c instanceof FakeDirHandle)) throw new Error('not a dir');
    return c;
  }
  async *keys() { for (const k of this.children.keys()) yield k; }
}

describe('WebAdapter', () => {
  it('writeFile then readFile round-trips', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.writeFile(h, 'project.json', '{"a":1}');
    expect(await a.readFile(h, 'project.json')).toBe('{"a":1}');
  });

  it('nested path creates parent dirs', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.writeFile(h, '01-topic/ai-products/x.md', 'hi');
    expect(await a.readFile(h, '01-topic/ai-products/x.md')).toBe('hi');
  });

  it('listDir top-level entries', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.writeFile(h, 'a.txt', '1');
    await a.writeFile(h, 'b.txt', '2');
    const names = (await a.listDir(h, '')).map(e => e.name).sort();
    expect(names).toEqual(['a.txt', 'b.txt']);
  });

  it('saveVersion + listVersions round-trip', async () => {
    const root = new FakeDirHandle();
    const a = new WebAdapter();
    const h = a.wrapExternal(root, 'proj');
    await a.saveVersion(h, {
      versionId: 'v001', createdAt: '2026-06-15T10:00:00Z',
      trigger: 'manual_save', project: {}, stepData: {},
    });
    expect((await a.listVersions(h))[0].versionId).toBe('v001');
  });

  it('capabilities hasFileSystemAccess=true (instance flag)', () => {
    const a = new WebAdapter();
    expect(a.capabilities().hasFileSystemAccess).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/storage/web-adapter.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type {
  FileSystemPort, ProjectHandle, DirEntry, VersionSnapshot, StorageCapabilities,
} from '@/storage/interface';

type FsDirHandle = any;

export class WebAdapter implements FileSystemPort {
  wrapExternal(dirHandle: FsDirHandle, dirName: string): ProjectHandle {
    return { dirName, raw: dirHandle };
  }

  async pickProjectDir(): Promise<ProjectHandle | null> {
    if (typeof window === 'undefined' || !('showDirectoryPicker' in window)) return null;
    try {
      const handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      return this.wrapExternal(handle, handle.name);
    } catch {
      return null;
    }
  }

  async createProjectDir(dirName: string): Promise<ProjectHandle> {
    const parent = await this.pickProjectDir();
    if (!parent) throw new Error('No parent directory selected');
    const child = await (parent.raw as FsDirHandle).getDirectoryHandle(dirName, { create: true });
    return this.wrapExternal(child, dirName);
  }

  private async resolveDir(root: FsDirHandle, relPath: string, create: boolean): Promise<FsDirHandle> {
    if (!relPath || relPath === '.') return root;
    let cur = root;
    for (const part of relPath.split('/').filter(Boolean)) {
      cur = await cur.getDirectoryHandle(part, { create });
    }
    return cur;
  }

  private split(relPath: string) {
    const i = relPath.lastIndexOf('/');
    return i === -1 ? { dir: '', file: relPath } : { dir: relPath.slice(0, i), file: relPath.slice(i + 1) };
  }

  async readFile(h: ProjectHandle, relPath: string): Promise<string> {
    const { dir, file } = this.split(relPath);
    const d = await this.resolveDir(h.raw as FsDirHandle, dir, false);
    const fh = await d.getFileHandle(file);
    return await (await fh.getFile()).text();
  }

  async writeFile(h: ProjectHandle, relPath: string, content: string): Promise<void> {
    const { dir, file } = this.split(relPath);
    const d = await this.resolveDir(h.raw as FsDirHandle, dir, true);
    const fh = await d.getFileHandle(file, { create: true });
    const w = await fh.createWritable();
    await w.write(content);
    await w.close();
  }

  async listDir(h: ProjectHandle, relPath: string): Promise<DirEntry[]> {
    const d = await this.resolveDir(h.raw as FsDirHandle, relPath, false);
    const out: DirEntry[] = [];
    for await (const name of d.keys()) {
      out.push({ name, kind: name.includes('.') ? 'file' : 'directory' });
    }
    return out;
  }

  async ensureDir(h: ProjectHandle, relPath: string): Promise<void> {
    await this.resolveDir(h.raw as FsDirHandle, relPath, true);
  }

  async exists(h: ProjectHandle, relPath: string): Promise<boolean> {
    try { await this.readFile(h, relPath); return true; } catch { return false; }
  }

  async saveVersion(h: ProjectHandle, snapshot: VersionSnapshot): Promise<void> {
    await this.writeFile(h, `.versions/${snapshot.versionId}.json`, JSON.stringify(snapshot, null, 2));
  }

  async listVersions(h: ProjectHandle): Promise<VersionSnapshot[]> {
    const entries = await this.listDir(h, '.versions');
    const out: VersionSnapshot[] = [];
    for (const e of entries) {
      if (!e.name.endsWith('.json')) continue;
      try { out.push(JSON.parse(await this.readFile(h, `.versions/${e.name}`))); } catch { /* skip */ }
    }
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  capabilities(): StorageCapabilities {
    const hasFsaa = typeof window !== 'undefined' && 'showDirectoryPicker' in window;
    return { hasFileSystemAccess: true, supportsSubdirs: true, persistentAcrossSessions: hasFsaa };
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/storage/web-adapter.test.ts
```
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/storage/web-adapter.ts tests/storage/web-adapter.test.ts
git commit -m "feat(storage): add File System Access API adapter"
```

---

### Task 20: Storage — project-io.ts (high-level project read/write)

**Files:**
- Create: `src/storage/project-io.ts`
- Test: `tests/storage/project-io.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { writeProject, readProject, initProjectFolders, readStepData, writeStepData, STEP_DIRS } from '@/storage/project-io';
import { FallbackAdapter } from '@/storage/fallback-adapter';
import { createEmptyProject } from '@/domain/project.factory';
import type { ProjectHandle } from '@/storage/interface';

describe('project-io', () => {
  let adapter: FallbackAdapter;
  let handle: ProjectHandle;
  let project: ReturnType<typeof createEmptyProject>;

  beforeEach(async () => {
    adapter = new FallbackAdapter();
    handle = await adapter.createProjectDir('test');
    indexedDB.deleteDatabase('paperwright');
    handle = await adapter.createProjectDir('test');
    project = createEmptyProject({ title: 'T', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12 });
  });

  it('writeProject + readProject round-trips', async () => {
    await writeProject(adapter, handle, project);
    const read = await readProject(adapter, handle);
    expect(read.title).toBe('T');
    expect(read.steps.topic.humanTrack.gates[0].id).toBe('direction_confirmed');
  });

  it('initProjectFolders creates 6 step dirs + project.json', async () => {
    await initProjectFolders(adapter, handle, project);
    const names = (await adapter.listDir(handle, '')).map(e => e.name);
    expect(names).toContain('01-topic');
    expect(names).toContain('02-literature');
    expect(names).toContain('06-final');
    expect(names).toContain('project.json');
  });

  it('initProjectFolders creates ai-products subdir per step', async () => {
    await initProjectFolders(adapter, handle, project);
    const sub = (await adapter.listDir(handle, '01-topic')).map(e => e.name);
    expect(sub).toContain('ai-products');
  });

  it('readStepData returns {} when missing', async () => {
    expect(await readStepData(adapter, handle, 'topic')).toEqual({});
  });

  it('writeStepData + readStepData round-trip', async () => {
    await writeStepData(adapter, handle, 'topic', { type: 'question-tree', root: {} });
    const data: any = await readStepData(adapter, handle, 'topic');
    expect(data.type).toBe('question-tree');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/storage/project-io.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { FileSystemPort, ProjectHandle } from '@/storage/interface';
import type { Project, StepId } from '@/types/project';
import { STEP_ORDER } from '@/domain/steps';

export const STEP_DIRS: Record<StepId, string> = {
  topic: '01-topic', literature: '02-literature', skeleton: '03-skeleton',
  draft: '04-draft', review: '05-review', final: '06-final',
};

const STEP_DATA_FILE: Record<StepId, string> = {
  topic: 'question-tree.json', literature: 'refs.json', skeleton: 'outline.json',
  draft: 'paragraphs.json', review: 'issues.json', final: 'checklist.json',
};

export async function initProjectFolders(adapter: FileSystemPort, handle: ProjectHandle, project: Project): Promise<void> {
  for (const id of STEP_ORDER) {
    await adapter.ensureDir(handle, `${STEP_DIRS[id]}/ai-products`);
  }
  await adapter.ensureDir(handle, '.versions');
  await writeProject(adapter, handle, project);
}

export async function writeProject(adapter: FileSystemPort, handle: ProjectHandle, project: Project): Promise<void> {
  const next = { ...project, updatedAt: new Date().toISOString() };
  await adapter.writeFile(handle, 'project.json', JSON.stringify(next, null, 2));
}

export async function readProject(adapter: FileSystemPort, handle: ProjectHandle): Promise<Project> {
  return JSON.parse(await adapter.readFile(handle, 'project.json'));
}

export async function writeStepData(adapter: FileSystemPort, handle: ProjectHandle, stepId: StepId, data: unknown): Promise<void> {
  await adapter.writeFile(handle, `${STEP_DIRS[stepId]}/${STEP_DATA_FILE[stepId]}`, JSON.stringify(data, null, 2));
}

export async function readStepData(adapter: FileSystemPort, handle: ProjectHandle, stepId: StepId): Promise<unknown> {
  const path = `${STEP_DIRS[stepId]}/${STEP_DATA_FILE[stepId]}`;
  if (!(await adapter.exists(handle, path))) return {};
  try { return JSON.parse(await adapter.readFile(handle, path)); } catch { return {}; }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/storage/project-io.test.ts
```
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/storage/project-io.ts tests/storage/project-io.test.ts
git commit -m "feat(storage): add project-io high-level read/write"
```

---

### Task 21: Storage — adapter selector

**Files:**
- Create: `src/storage/index.ts`

- [ ] **Step 1: Write selector**

```ts
import type { FileSystemPort } from '@/storage/interface';
import { WebAdapter } from '@/storage/web-adapter';
import { FallbackAdapter } from '@/storage/fallback-adapter';

export function pickAdapter(): FileSystemPort {
  if (typeof window !== 'undefined' && 'showDirectoryPicker' in window) return new WebAdapter();
  return new FallbackAdapter();
}

export type { FileSystemPort, ProjectHandle, VersionSnapshot } from '@/storage/interface';
export { WebAdapter, FallbackAdapter };
```

- [ ] **Step 2: Commit**

```bash
git add src/storage/index.ts
git commit -m "feat(storage): add adapter selector"
```

---

## Phase 4: Store & Routing

### Task 22: Store — app-store.ts (Zustand)

**Files:**
- Create: `src/store/app-store.ts`

- [ ] **Step 1: Write the store**

```ts
import { create } from 'zustand';
import type { Project, StepId, Track, Gate } from '@/types/project';
import type { ProjectHandle, FileSystemPort } from '@/storage/interface';
import { writeProject, readProject, initProjectFolders, writeStepData } from '@/storage/project-io';
import { createEmptyProject } from '@/domain/project.factory';
import { pickAdapter } from '@/storage';
import { areGatesSatisfied } from '@/domain/track-progress';

interface AppState {
  adapter: FileSystemPort;
  projects: { id: string; title: string; dirName: string; updatedAt: string }[];
  currentHandle: ProjectHandle | null;
  currentProject: Project | null;
  currentStep: StepId;
  loading: boolean;
  error: string | null;

  createProject: (input: { title: string; deadline: string; startDate: string; totalWeeks: number; field?: string; targetVenue?: string }) => Promise<void>;
  openProject: (handle: ProjectHandle) => Promise<void>;
  closeProject: () => void;
  navigateStep: (stepId: StepId) => void;
  updateTrack: (stepId: StepId, trackKind: 'aiTrack' | 'humanTrack', patch: Partial<Track>) => Promise<void>;
  toggleGate: (stepId: StepId, gateId: string) => Promise<void>;
  saveStepData: (stepId: StepId, data: unknown) => Promise<void>;
  setError: (msg: string | null) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  adapter: pickAdapter(),
  projects: [],
  currentHandle: null,
  currentProject: null,
  currentStep: 'topic',
  loading: false,
  error: null,

  createProject: async (input) => {
    set({ loading: true, error: null });
    try {
      const project = createEmptyProject(input);
      const dirName = project.title.replace(/[^\w-]+/g, '-').slice(0, 40) || `proj-${project.id}`;
      const handle = await get().adapter.createProjectDir(dirName);
      await initProjectFolders(get().adapter, handle, project);
      set({
        currentHandle: handle,
        currentProject: project,
        currentStep: 'topic',
        loading: false,
      });
    } catch (e: any) {
      set({ loading: false, error: e?.message ?? String(e) });
    }
  },

  openProject: async (handle) => {
    set({ loading: true, error: null });
    try {
      const project = await readProject(get().adapter, handle);
      set({
        currentHandle: handle,
        currentProject: project,
        currentStep: project.activeStep ?? 'topic',
        loading: false,
      });
    } catch (e: any) {
      set({ loading: false, error: e?.message ?? String(e) });
    }
  },

  closeProject: () => set({ currentHandle: null, currentProject: null, currentStep: 'topic' }),

  navigateStep: (stepId) => {
    const p = get().currentProject;
    if (!p) return;
    set({ currentStep: stepId, currentProject: { ...p, activeStep: stepId } });
  },

  updateTrack: async (stepId, trackKind, patch) => {
    const { currentProject, currentHandle, adapter } = get();
    if (!currentProject || !currentHandle) return;
    const step = currentProject.steps[stepId];
    const nextTrack = { ...step[trackKind], ...patch };
    const nextStep = { ...step, [trackKind]: nextTrack };
    if (trackKind === 'humanTrack' && nextTrack.status === 'done' && !areGatesSatisfied(nextTrack)) {
      nextTrack.status = step.humanTrack.status; // block setting done before gates
    }
    const nextProject: Project = {
      ...currentProject,
      steps: { ...currentProject.steps, [stepId]: nextStep },
    };
    set({ currentProject: nextProject });
    await writeProject(adapter, currentHandle, nextProject);
  },

  toggleGate: async (stepId, gateId) => {
    const { currentProject, currentHandle, adapter } = get();
    if (!currentProject || !currentHandle) return;
    const step = currentProject.steps[stepId];
    const gates: Gate[] = step.humanTrack.gates.map(g =>
      g.id === gateId ? { ...g, checked: !g.checked } : g,
    );
    const nextTrack = { ...step.humanTrack, gates };
    const nextProject: Project = {
      ...currentProject,
      steps: { ...currentProject.steps, [stepId]: { ...step, humanTrack: nextTrack } },
    };
    set({ currentProject: nextProject });
    await writeProject(adapter, currentHandle, nextProject);
  },

  saveStepData: async (stepId, data) => {
    const { currentHandle, adapter } = get();
    if (!currentHandle) return;
    await writeStepData(adapter, currentHandle, stepId, data);
  },

  setError: (msg) => set({ error: msg }),
}));
```

- [ ] **Step 2: Commit**

```bash
git add src/store/app-store.ts
git commit -m "feat(store): add Zustand app store with project lifecycle actions"
```

Store logic tested indirectly via components + integration (Phase 9). UI-light-test policy.

---

### Task 23: Router — App.tsx routes

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Write router root**

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProjectListPage from '@/components/pages/ProjectListPage';
import GanttPage from '@/components/pages/GanttPage';
import StepDetailPage from '@/components/pages/StepDetailPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProjectListPage />} />
        <Route path="/project" element={<GanttPage />} />
        <Route path="/project/step/:stepId" element={<StepDetailPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/App.tsx
git commit -m "feat(router): add 3 routes (list, gantt, step detail)"
```

Routes verified by smoke test in Phase 9.

---

### Task 24: Components — ProjectPicker + ProjectListPage

**Files:**
- Create: `src/components/common/ProjectPicker.tsx`
- Create: `src/components/pages/ProjectListPage.tsx`

- [ ] **Step 1: Write ProjectPicker**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';

export default function ProjectListPage() {
  const navigate = useNavigate();
  const { adapter, createProject, openProject, error } = useAppStore();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('2026-09-01');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [totalWeeks, setTotalWeeks] = useState(12);

  const handleCreate = async () => {
    await createProject({ title, deadline, startDate, totalWeeks });
    if (!useAppStore.getState().error) navigate('/project');
  };

  const handleOpen = async () => {
    const handle = await adapter.pickProjectDir();
    if (!handle) return;
    await openProject(handle);
    if (!useAppStore.getState().error) navigate('/project');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">PaperWright</h1>
        <p className="text-slate-500 mb-6">AI 辅助论文写作 · 双轨甘特图工作台</p>

        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded">{error}</div>}

        <div className="bg-white rounded-lg shadow p-6 space-y-3">
          <button onClick={() => setShowCreate(s => !s)} className="w-full px-4 py-3 bg-blue-600 text-white rounded font-medium hover:bg-blue-700">
            ＋ 新建论文项目
          </button>
          {showCreate && (
            <div className="space-y-2 border-t pt-3">
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="论文标题" className="w-full px-3 py-2 border rounded" />
              <div className="grid grid-cols-2 gap-2">
                <label className="text-sm">开始日期<input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full px-2 py-1 border rounded" /></label>
                <label className="text-sm">截止日期<input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full px-2 py-1 border rounded" /></label>
              </div>
              <label className="text-sm block">总周数<input type="number" value={totalWeeks} onChange={e => setTotalWeeks(Number(e.target.value))} className="w-24 px-2 py-1 border rounded" /></label>
              <button onClick={handleCreate} disabled={!title} className="w-full px-4 py-2 bg-green-600 text-white rounded disabled:opacity-40">
                创建并打开
              </button>
            </div>
          )}
          <button onClick={handleOpen} className="w-full px-4 py-3 bg-slate-100 rounded font-medium hover:bg-slate-200">
            📁 打开已有项目文件夹
          </button>
          {!adapter.capabilities().hasFileSystemAccess && (
            <p className="text-xs text-amber-700 bg-amber-50 p-2 rounded">
              ⚠ 当前浏览器不支持 File System Access API，已降级为 IndexedDB 模式（数据存浏览器内）。推荐使用 Chrome/Edge 以获得完整文件持久化。
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/pages/ProjectListPage.tsx
git commit -m "feat(ui): add ProjectListPage with create/open flows"
```

---

## Phase 5: Gantt UI

### Task 25: Components — TrackBar + GateIndicator + TodayMarker

**Files:**
- Create: `src/components/gantt/TrackBar.tsx`
- Create: `src/components/gantt/GateIndicator.tsx`
- Create: `src/components/gantt/TodayMarker.tsx`

- [ ] **Step 1: Write GateIndicator**

```tsx
import type { Gate } from '@/types/project';

export default function GateIndicator({ gates }: { gates: Gate[] }) {
  if (gates.length === 0) return null;
  const allChecked = gates.every(g => g.checked);
  return (
    <span className={`text-xs px-1.5 py-0.5 rounded ${allChecked ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
      {allChecked ? '✓' : '📌'} {gates.length}
    </span>
  );
}
```

- [ ] **Step 2: Write TodayMarker**

```tsx
export default function TodayMarker({ weekPercent }: { weekPercent: number }) {
  return (
    <div className="absolute top-0 bottom-0 z-10" style={{ left: `${weekPercent}%` }}>
      <div className="w-0.5 h-full bg-red-500" />
      <div className="absolute -top-4 left-1 text-[9px] text-red-600 font-bold whitespace-nowrap">今天</div>
    </div>
  );
}
```

- [ ] **Step 3: Write TrackBar**

```tsx
import type { Track, TrackKind } from '@/types/project';
import GateIndicator from './GateIndicator';

interface Props {
  track: Track;
  kind: TrackKind;
  totalWeeks: number;
  onClick?: () => void;
}

export default function TrackBar({ track, kind, totalWeeks, onClick }: Props) {
  const left = ((track.startWeek - 1) / totalWeeks) * 100;
  const width = (track.durationWeeks / totalWeeks) * 100;
  const isAi = kind === 'ai';
  const bg = isAi
    ? 'linear-gradient(90deg, #2563eb, #60a5fa)'
    : 'linear-gradient(90deg, #ea580c, #fb923c)';
  return (
    <div className="relative h-7 bg-slate-100 rounded" onClick={onClick} role="button">
      <div
        className="absolute top-0 bottom-0 rounded flex items-center justify-center text-white text-[10px] font-semibold cursor-pointer"
        style={{ left: `${left}%`, width: `${width}%`, background: bg }}
      >
        <span className="truncate px-1">{isAi ? 'AI' : '我'} · {track.progress}%</span>
        {!isAi && <span className="ml-1"><GateIndicator gates={track.gates} /></span>}
      </div>
      <div className="absolute top-0 bottom-0" style={{ left: `${left + width * track.progress / 100}%` }}>
        <div className="w-0.5 h-full bg-white/70" />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/gantt/TrackBar.tsx src/components/gantt/GateIndicator.tsx src/components/gantt/TodayMarker.tsx
git commit -m "feat(gantt): add TrackBar, GateIndicator, TodayMarker"
```

---

### Task 26: Component — DualTrackGantt

**Files:**
- Create: `src/components/gantt/DualTrackGantt.tsx`
- Test: `tests/components/DualTrackGantt.test.tsx`

- [ ] **Step 1: Write the failing test (key interaction: click track navigates)**

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DualTrackGantt from '@/components/gantt/DualTrackGantt';
import { createEmptyProject } from '@/domain/project.factory';

const project = createEmptyProject({ title: 'T', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12 });

describe('DualTrackGantt', () => {
  it('renders 6 step labels', () => {
    render(
      <MemoryRouter>
        <DualTrackGantt project={project} onNavigateStep={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByText('选题')).toBeInTheDocument();
    expect(screen.getByText('文献调研')).toBeInTheDocument();
    expect(screen.getByText('搭骨架')).toBeInTheDocument();
    expect(screen.getByText('写初稿')).toBeInTheDocument();
    expect(screen.getByText('审稿')).toBeInTheDocument();
    expect(screen.getByText('润色定稿')).toBeInTheDocument();
  });

  it('clicking a track bar calls onNavigateStep with that stepId', () => {
    const onNav = vi.fn();
    render(
      <MemoryRouter>
        <DualTrackGantt project={project} onNavigateStep={onNav} />
      </MemoryRouter>,
    );
    const allBars = screen.getAllByRole('button');
    fireEvent.click(allBars[0]); // first bar = topic.aiTrack
    expect(onNav).toHaveBeenCalledWith('topic');
  });

  it('renders today marker line', () => {
    render(
      <MemoryRouter>
        <DualTrackGantt project={project} onNavigateStep={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByText('今天')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/components/DualTrackGantt.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```tsx
import type { Project, StepId } from '@/types/project';
import { STEPS } from '@/domain/steps';
import { isStepUnlocked, computeStepProgress, nextBlockedStep } from '@/domain/track-progress';
import TrackBar from './TrackBar';
import TodayMarker from './TodayMarker';

interface Props {
  project: Project;
  onNavigateStep: (stepId: StepId) => void;
}

export default function DualTrackGantt({ project, onNavigateStep }: Props) {
  const { totalWeeks, startDate } = project.ganttConfig;
  const startMs = new Date(startDate).getTime();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const elapsedWeeks = Math.max(0, (Date.now() - startMs) / weekMs);
  const todayPercent = Math.min(100, (elapsedWeeks / totalWeeks) * 100);

  return (
    <div className="bg-white rounded-lg shadow p-4">
      {/* header ruler */}
      <div className="grid gap-2 mb-2" style={{ gridTemplateColumns: '120px 1fr' }}>
        <div />
        <div className="grid text-[10px] text-slate-400" style={{ gridTemplateColumns: `repeat(${totalWeeks}, 1fr)` }}>
          {Array.from({ length: totalWeeks }, (_, i) => (
            <div key={i} className="text-center">W{i + 1}</div>
          ))}
        </div>
      </div>

      {STEPS.map(step => {
        const state = project.steps[step.id];
        const unlocked = isStepUnlocked(project, step.id);
        const blocked = !unlocked;
        const nextBlocked = nextBlockedStep(project, step.id);
        const overall = computeStepProgress(state);
        return (
          <div key={step.id} className="grid gap-2 mb-1" style={{ gridTemplateColumns: '120px 1fr' }}>
            <div className="text-xs">
              <div className="font-semibold">{step.index}. {step.label}</div>
              <div className="text-slate-400">{overall}%</div>
            </div>
            <div className="relative space-y-0.5 opacity-100" style={{ opacity: blocked ? 0.4 : 1 }}>
              <TrackBar track={state.aiTrack} kind="ai" totalWeeks={totalWeeks} onClick={() => onNavigateStep(step.id)} />
              <TrackBar track={state.humanTrack} kind="human" totalWeeks={totalWeeks} onClick={() => onNavigateStep(step.id)} />
              {blocked && (
                <div className="absolute right-0 top-0 text-[9px] text-red-500">
                  等待：{nextBlocked ? STEPS.find(s => s.id === nextBlocked)?.label : '前序步骤'}
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div className="relative h-0">
        <TodayMarker weekPercent={todayPercent} />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/components/DualTrackGantt.test.tsx
```
Expected: PASS (3 tests). NOTE: TodayMarker is rendered inside a zero-height container — the test "renders today marker" might fail to find it. Move TodayMarker inside the chart container. Fix: move the `<TodayMarker>` into each row's relative container, or render once at the top of the gantt inside the ruler row. Simplest fix: render TodayMarker absolutely inside the first step row's relative wrapper. For test passing, the simplest is to lift it out of `h-0`:

Replace final block with:

```tsx
return (
  <div className="bg-white rounded-lg shadow p-4 relative">
    {/* ... header and rows ... */}
    <div className="absolute pointer-events-none" style={{ left: '120px', right: '1rem', top: '2rem', bottom: '1rem' }}>
      <TodayMarker weekPercent={todayPercent} />
    </div>
  </div>
);
```

Then re-run: expected PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/gantt/DualTrackGantt.tsx tests/components/DualTrackGantt.test.tsx
git commit -m "feat(gantt): add DualTrackGantt with blocking visualization"
```

---

### Task 27: Component — GanttPage

**Files:**
- Create: `src/components/pages/GanttPage.tsx`

- [ ] **Step 1: Write page**

```tsx
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';
import DualTrackGantt from '@/components/gantt/DualTrackGantt';

export default function GanttPage() {
  const navigate = useNavigate();
  const { currentProject, navigateStep, closeProject } = useAppStore();

  if (!currentProject) {
    return <div className="p-8"><button onClick={() => navigate('/')} className="text-blue-600">← 返回项目列表</button><p className="mt-4 text-slate-500">未打开项目</p></div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-4">
          <div>
            <button onClick={() => { closeProject(); navigate('/'); }} className="text-sm text-slate-500">← 项目列表</button>
            <h1 className="text-xl font-bold">{currentProject.title}</h1>
            <p className="text-sm text-slate-500">截止 {currentProject.deadline} · 字段 {currentProject.field || '—'}</p>
          </div>
        </header>
        <DualTrackGantt
          project={currentProject}
          onNavigateStep={(stepId) => { navigateStep(stepId); navigate(`/project/step/${stepId}`); }}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/pages/GanttPage.tsx
git commit -m "feat(ui): add GanttPage wrapping DualTrackGantt"
```

---

## Phase 6: Step Detail UI

### Task 28: Component — OrganizerPanel + registry.ts (config-driven dispatcher)

**Files:**
- Create: `src/components/step-detail/OrganizerPanel.tsx`
- Create: `src/components/organizers/registry.ts`
- Test: `tests/components/OrganizerPanel.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OrganizerPanel } from '@/components/step-detail/OrganizerPanel';
import type { StepId } from '@/types/project';

describe('OrganizerPanel (config-driven)', () => {
  it('renders QuestionTreeOrganizer for topic step', () => {
    render(<OrganizerPanel stepId="topic" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-question-tree')).toBeInTheDocument();
  });

  it('renders RefsTableOrganizer for literature step', () => {
    render(<OrganizerPanel stepId="literature" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-refs-table')).toBeInTheDocument();
  });

  it('renders OutlineTreeOrganizer for skeleton step', () => {
    render(<OrganizerPanel stepId="skeleton" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-outline-tree')).toBeInTheDocument();
  });

  it('renders ParagraphWallOrganizer for draft step', () => {
    render(<OrganizerPanel stepId="draft" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-paragraph-wall')).toBeInTheDocument();
  });

  it('renders IssueListOrganizer for review step', () => {
    render(<OrganizerPanel stepId="review" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-issue-list')).toBeInTheDocument();
  });

  it('renders ChecklistOrganizer for final step', () => {
    render(<OrganizerPanel stepId="final" data={{}} onChange={() => {}} />);
    expect(screen.getByTestId('organizer-checklist')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/components/OrganizerPanel.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write 6 minimal organizer placeholders (with data-testid)**

Create each under `src/components/organizers/`. Each is a minimal but functional v1 component. Example for `QuestionTreeOrganizer.tsx`:

```tsx
interface Props { data: any; onChange: (next: any) => void; }
export default function QuestionTreeOrganizer({ data, onChange }: Props) {
  const root = data.root ?? { id: 'root', text: '研究主题（点击编辑）', children: [] };
  const update = (next: any) => onChange({ type: 'question-tree', root: next, selectedLeafId: data.selectedLeafId });
  return (
    <div data-testid="organizer-question-tree" className="space-y-2">
      <h4 className="text-sm font-semibold text-orange-700">问题树</h4>
      <input
        value={root.text}
        onChange={e => update({ ...root, text: e.target.value })}
        className="w-full px-2 py-1 border rounded text-sm"
      />
      <p className="text-xs text-slate-500">{(root.children ?? []).length} 个分支</p>
    </div>
  );
}
```

Create the other 5 analogously — each with its `data-testid`:
- `RefsTableOrganizer.tsx` → `organizer-refs-table` (renders `data.items ?? []` as table rows with verify status)
- `OutlineTreeOrganizer.tsx` → `organizer-outline-tree` (renders `data.nodes ?? []` as indented list)
- `ParagraphWallOrganizer.tsx` → `organizer-paragraph-wall` (renders `data.paragraphs ?? []` as cards with status)
- `IssueListOrganizer.tsx` → `organizer-issue-list` (renders `data.items ?? []` with severity color)
- `ChecklistOrganizer.tsx` → `organizer-checklist` (renders `data.items ?? []` as checkboxes)

- [ ] **Step 4: Write registry.ts**

```tsx
import type { ComponentType } from 'react';
import type { StepId } from '@/types/project';
import QuestionTreeOrganizer from './QuestionTreeOrganizer';
import RefsTableOrganizer from './RefsTableOrganizer';
import OutlineTreeOrganizer from './OutlineTreeOrganizer';
import ParagraphWallOrganizer from './ParagraphWallOrganizer';
import IssueListOrganizer from './IssueListOrganizer';
import ChecklistOrganizer from './ChecklistOrganizer';

interface OP { data: any; onChange: (n: any) => void; }
export const ORGANIZER_REGISTRY: Record<StepId, ComponentType<OP>> = {
  topic: QuestionTreeOrganizer,
  literature: RefsTableOrganizer,
  skeleton: OutlineTreeOrganizer,
  draft: ParagraphWallOrganizer,
  review: IssueListOrganizer,
  final: ChecklistOrganizer,
};
```

- [ ] **Step 5: Write OrganizerPanel**

```tsx
import type { StepId } from '@/types/project';
import { ORGANIZER_REGISTRY } from '@/components/organizers/registry';

interface Props {
  stepId: StepId;
  data: unknown;
  onChange: (next: unknown) => void;
}

export function OrganizerPanel({ stepId, data, onChange }: Props) {
  const Org = ORGANIZER_REGISTRY[stepId];
  return (
    <div className="bg-amber-50 rounded p-3">
      <div className="text-[10px] uppercase font-bold text-amber-700 mb-2">🗂️ 区 2 · 内容整理</div>
      <Org data={data ?? {}} onChange={onChange} />
    </div>
  );
}
```

- [ ] **Step 6: Run test to verify it passes**

```bash
npx vitest run tests/components/OrganizerPanel.test.tsx
```
Expected: PASS (6 tests).

- [ ] **Step 7: Commit**

```bash
git add src/components/organizers src/components/step-detail/OrganizerPanel.tsx tests/components/OrganizerPanel.test.tsx
git commit -m "feat(step-detail): add OrganizerPanel + 6 config-driven organizers"
```

---

### Task 29: Components — StepHeader, StepNav, AiInbox, MyNotes, StepActionBar

**Files:**
- Create: `src/components/step-detail/StepHeader.tsx`
- Create: `src/components/step-detail/StepNav.tsx`
- Create: `src/components/step-detail/AiInbox.tsx`
- Create: `src/components/step-detail/MyNotes.tsx`
- Create: `src/components/step-detail/StepActionBar.tsx`

- [ ] **Step 1: Write StepHeader**

```tsx
import type { Project, StepId } from '@/types/project';
import { getStep } from '@/domain/steps';
import { computeStepProgress } from '@/domain/track-progress';

export default function StepHeader({ project, stepId }: { project: Project; stepId: StepId }) {
  const step = getStep(stepId);
  const state = project.steps[stepId];
  const overall = computeStepProgress(state);
  const pendingGates = state.humanTrack.gates.filter(g => !g.checked).length;
  const daysLeft = Math.ceil((new Date(project.deadline).getTime() - Date.now()) / 86400000);
  return (
    <div className="bg-slate-800 text-white p-3 rounded-t flex justify-between items-center">
      <div>
        <div className="text-[10px] text-slate-400">步骤 {step.index} / 6</div>
        <div className="text-base font-bold">{step.label}</div>
      </div>
      <div className="flex gap-4 text-[10px]">
        <div className="text-center"><div className="text-slate-400">进度</div><div className="font-bold text-sm">{overall}%</div></div>
        <div className="text-center"><div className="text-slate-400">截止</div><div className={`font-bold text-sm ${daysLeft <= 3 ? 'text-red-400' : 'text-amber-300'}`}>{daysLeft}d</div></div>
        <div className="text-center"><div className="text-slate-400">卡点</div><div className={`font-bold text-sm ${pendingGates > 0 ? 'text-red-400' : 'text-green-400'}`}>{pendingGates}</div></div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Write StepNav**

```tsx
import type { StepId } from '@/types/project';
import { STEPS } from '@/domain/steps';
import { isStepUnlocked } from '@/domain/track-progress';
import type { Project } from '@/types/project';

export default function StepNav({ project, currentStepId, onNavigate }: {
  project: Project; currentStepId: StepId; onNavigate: (id: StepId) => void;
}) {
  return (
    <nav className="bg-slate-100 p-2 rounded text-xs space-y-1">
      <div className="text-[9px] text-slate-400 uppercase">6 步</div>
      {STEPS.map(s => {
        const unlocked = isStepUnlocked(project, s.id);
        const isCurrent = s.id === currentStepId;
        return (
          <button
            key={s.id}
            disabled={!unlocked && !isCurrent}
            onClick={() => onNavigate(s.id)}
            className={`w-full text-left px-2 py-1 rounded ${isCurrent ? 'bg-blue-600 text-white font-bold' : unlocked ? 'hover:bg-slate-200' : 'text-slate-300 cursor-not-allowed'}`}
          >
            {s.index}. {s.label}
          </button>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 3: Write AiInbox (paste/drag/upload; dispatches onContent)**

```tsx
import { useState, useRef } from 'react';

interface Props {
  onContent: (source: { kind: 'paste' | 'file'; text: string; filename?: string; extension?: string; file?: File }) => void;
}
export default function AiInbox({ onContent }: Props) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const submitPaste = () => { if (text.trim()) { onContent({ kind: 'paste', text }); setText(''); } };
  const onFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf' || ext === 'docx') {
      onContent({ kind: 'file', text: '', filename: file.name, extension: ext, file });
    } else {
      file.text().then(t => onContent({ kind: 'file', text: t, filename: file.name, extension: ext }));
    }
  };

  return (
    <div className="space-y-2">
      <div className="text-[10px] uppercase font-bold text-blue-700">📥 区 1 · AI 产物收件箱</div>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="粘贴 AI 输出（综述、引用、扩写…）"
        className="w-full h-20 p-2 border border-blue-300 border-dashed rounded text-xs"
      />
      <button onClick={submitPaste} disabled={!text.trim()} className="w-full px-3 py-1 bg-blue-600 text-white rounded text-xs disabled:opacity-40">
        提交粘贴内容
      </button>
      <div
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}
        onClick={() => inputRef.current?.click()}
        className="w-full p-3 border border-dashed border-slate-300 rounded text-xs text-slate-500 text-center cursor-pointer"
      >
        拖拽文件到此 / 点击选择（.bib .pdf .docx .txt .md）
      </div>
      <input ref={inputRef} type="file" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
    </div>
  );
}
```

- [ ] **Step 4: Write MyNotes (debounced auto-save)**

```tsx
import { useState, useEffect } from 'react';

export default function MyNotes({ initial, onSave }: { initial: string; onSave: (text: string) => void }) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    const t = setTimeout(() => { if (text !== initial) onSave(text); }, 1500);
    return () => clearTimeout(t);
  }, [text]);
  return (
    <div className="space-y-1">
      <div className="text-[10px] uppercase font-bold text-orange-700">✍️ 区 3 · 我的笔记 · 自动保存</div>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        className="w-full h-40 p-2 border rounded text-xs"
        placeholder="自由记录想法、待办、关键句…"
      />
    </div>
  );
}
```

- [ ] **Step 5: Write StepActionBar**

```tsx
export default function StepActionBar({ onSaveVersion, onShowHistory, onCompleteTrack }: {
  onSaveVersion: () => void;
  onShowHistory: () => void;
  onCompleteTrack: () => void;
}) {
  return (
    <div className="bg-slate-50 p-2 rounded-b flex justify-between items-center">
      <div className="flex gap-2">
        <button onClick={onSaveVersion} className="px-3 py-1 bg-white border rounded text-xs">💾 保存版本</button>
        <button onClick={onShowHistory} className="px-3 py-1 bg-white border rounded text-xs">🕘 历史</button>
      </div>
      <button onClick={onCompleteTrack} className="px-4 py-1 bg-green-600 text-white rounded text-xs font-bold">
        确认当前轨道完成
      </button>
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add src/components/step-detail/
git commit -m "feat(step-detail): add header/nav/inbox/notes/actionbar components"
```

---

### Task 30: Component — StepDetailPage (assembles 4-zone skeleton)

**Files:**
- Create: `src/components/pages/StepDetailPage.tsx`

- [ ] **Step 1: Write page**

```tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app-store';
import { readStepData, STEP_DIRS } from '@/storage/project-io';
import StepHeader from '@/components/step-detail/StepHeader';
import StepNav from '@/components/step-detail/StepNav';
import AiInbox from '@/components/step-detail/AiInbox';
import MyNotes from '@/components/step-detail/MyNotes';
import StepActionBar from '@/components/step-detail/StepActionBar';
import { OrganizerPanel } from '@/components/step-detail/OrganizerPanel';
import { routeImport } from '@/parser/file-router';
import type { StepId } from '@/types/project';

export default function StepDetailPage() {
  const { stepId } = useParams<{ stepId: StepId }>();
  const navigate = useNavigate();
  const { currentProject, currentHandle, adapter, navigateStep, saveStepData, updateTrack, toggleGate } = useAppStore();
  const [stepData, setStepData] = useState<unknown>({});
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!currentHandle || !stepId) return;
    readStepData(adapter, currentHandle, stepId).then(setStepData);
    adapter.readFile(currentHandle, `${STEP_DIRS[stepId]}/my-notes.md`).then(setNotes).catch(() => setNotes(''));
  }, [stepId, currentHandle]);

  if (!currentProject || !stepId) {
    return <div className="p-8"><button onClick={() => navigate('/project')} className="text-blue-600">← 返回甘特图</button></div>;
  }

  const handleContent = async (source: any) => {
    const result = await routeImport(source);
    // Merge recognized content into stepData (basic v1: replace if empty, append refs)
    setStepData(prev => {
      const next: any = { ...prev };
      if (result.parsed?.refs?.length) {
        next.items = [...(prev as any).items ?? [], ...result.parsed.refs.map((r, i) => ({
          id: `ref_${Date.now()}_${i}`, index: ((prev as any).items?.length ?? 0) + i + 1,
          raw: r.raw, authors: r.authors, year: r.year, title: r.title, doi: r.doi,
          verifyStatus: 'pending',
        }))];
        next.type = 'refs-table';
      } else if (result.type === 'paragraph' && result.parsed?.rawText) {
        next.paragraphs = [...(prev as any).paragraphs ?? [], {
          id: `p_${Date.now()}`, humanSeed: '', aiDraft: result.parsed.rawText, status: 'draft', wordCount: result.parsed.rawText.length,
        }];
        next.type = 'paragraph-wall';
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-7xl mx-auto bg-white rounded-lg shadow overflow-hidden">
        <StepHeader project={currentProject} stepId={stepId} />
        <div className="grid" style={{ gridTemplateColumns: '140px 1fr 1fr 1fr' }}>
          <StepNav project={currentProject} currentStepId={stepId} onNavigate={id => { navigateStep(id); navigate(`/project/step/${id}`); }} />
          <div className="p-3 border-r"><AiInbox onContent={handleContent} /></div>
          <div className="p-3 border-r bg-amber-50/30">
            <OrganizerPanel stepId={stepId} data={stepData} onChange={next => { setStepData(next); saveStepData(stepId, next); }} />
          </div>
          <div className="p-3"><MyNotes initial={notes} onSave={t => adapter.writeFile(currentHandle!, `${STEP_DIRS[stepId]}/my-notes.md`, t)} /></div>
        </div>
        <StepActionBar
          onSaveVersion={() => { /* placeholder — wired in Task 35 step 3 */ }}
          onShowHistory={() => { /* placeholder — wired in Task 35 step 3 */ }}
          onCompleteTrack={() => updateTrack(stepId, 'humanTrack', { status: 'done', progress: 100 })}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/pages/StepDetailPage.tsx
git commit -m "feat(step-detail): assemble 4-zone step detail page"
```

---

## Phase 7: Import UI

### Task 31: Component — RecognizePreview + StructuredPreview

**Files:**
- Create: `src/components/import/RecognizePreview.tsx`
- Create: `src/components/import/StructuredPreview.tsx`

- [ ] **Step 1: Write RecognizePreview**

Shows layer-2 result + confidence + lets user change type/step. Confidence ≥0.9 auto-confirm; 0.7-0.89 highlight "suggested"; <0.7 force manual.

```tsx
import type { RecognizeResult, ContentType } from '@/types/import';
import type { StepId } from '@/types/project';

const TYPE_LABELS: Record<ContentType, string> = {
  ref: '引用条目', summary: '综述/摘要', outline: '大纲/目录',
  paragraph: '段落扩写', 'review-issue': '审稿意见', topic: '问题树/方向',
};
const STEP_OPTIONS: StepId[] = ['topic', 'literature', 'skeleton', 'draft', 'review', 'final'];

export default function RecognizePreview({
  result, onConfirm, onChangeType, onChangeStep,
}: {
  result: RecognizeResult;
  onConfirm: () => void;
  onChangeType: (t: ContentType) => void;
  onChangeStep: (s: StepId) => void;
}) {
  const pct = Math.round(result.confidence * 100);
  const tone = pct >= 90 ? 'bg-green-100 text-green-800'
    : pct >= 70 ? 'bg-amber-100 text-amber-800'
    : 'bg-red-100 text-red-800';
  const requireManual = pct < 70;
  return (
    <div className="space-y-2 p-3 bg-blue-50 rounded">
      <div className="flex items-center justify-between">
        <span className={`text-xs px-2 py-0.5 rounded font-bold ${tone}`}>识别：{TYPE_LABELS[result.type]} · {pct}%</span>
        <span className="text-[10px] text-slate-500">→ 建议：{result.suggestedStep}</span>
      </div>
      {result.matchedRules.length > 0 && (
        <div className="text-[10px] text-slate-500">命中规则：{result.matchedRules.slice(0, 2).join(', ')}</div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs">类别
          <select value={result.type} onChange={e => onChangeType(e.target.value as ContentType)} className="w-full px-1 py-0.5 border rounded">
            {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-xs">归到步骤
          <select value={result.suggestedStep} onChange={e => onChangeStep(e.target.value as StepId)} className="w-full px-1 py-0.5 border rounded">
            {STEP_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <button onClick={onConfirm} disabled={requireManual && !result.suggestedStep} className="w-full px-3 py-1 bg-blue-600 text-white rounded text-xs disabled:opacity-40">
        {requireManual ? '⚠ 置信度低，请手动选择类别后确认' : '✓ 确认归类'}
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Write StructuredPreview**

Renders parsed refs/paragraphs/outline for final review before ingest.

```tsx
import type { ParsedContent } from '@/types/import';

export default function StructuredPreview({ parsed, onConfirm }: {
  parsed: ParsedContent; onConfirm: () => void;
}) {
  return (
    <div className="space-y-2 p-3 bg-amber-50 rounded">
      <div className="text-[10px] uppercase font-bold text-amber-700">结构化预览（可改）</div>
      {parsed.refs && parsed.refs.length > 0 ? (
        <ul className="text-xs space-y-1 max-h-40 overflow-y-auto">
          {parsed.refs.map(r => (
            <li key={r.index} className="flex justify-between border-b border-amber-100 pb-1">
              <span className="truncate">[{r.index}] {r.authors?.[0] ?? '?'} ({r.year ?? '?'}) {r.title ?? ''}</span>
              <span className="text-[10px] text-slate-500">{r.doi ?? ''}</span>
            </li>
          ))}
        </ul>
      ) : (
        <pre className="text-xs whitespace-pre-wrap max-h-40 overflow-y-auto bg-white p-2 rounded">{parsed.rawText.slice(0, 500)}{parsed.rawText.length > 500 ? '...' : ''}</pre>
      )}
      <button onClick={onConfirm} className="w-full px-3 py-1 bg-green-600 text-white rounded text-xs font-bold">
        ✓ 确认导入
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/import/RecognizePreview.tsx src/components/import/StructuredPreview.tsx
git commit -m "feat(import): add RecognizePreview and StructuredPreview"
```

---

### Task 32: Component — ImportWizard (4-step flow)

**Files:**
- Create: `src/components/import/ImportWizard.tsx`
- Create: `src/components/import/ImportEntry.tsx`
- Test: `tests/components/ImportWizard.test.tsx`

- [ ] **Step 1: Write the failing test (key flow: paste → recognize → confirm)**

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ImportWizard from '@/components/import/ImportWizard';

describe('ImportWizard', () => {
  it('paste DOI text shows recognition result as ref', async () => {
    const onIngest = vi.fn();
    render(<ImportWizard onIngest={onIngest} />);
    const ta = screen.getByPlaceholderText(/粘贴 AI 输出/);
    fireEvent.change(ta, { target: { value: 'Wang (2023). DOI:10.1109/xxx' } });
    fireEvent.click(screen.getByText('提交粘贴内容'));
    await waitFor(() => expect(screen.getByText(/识别：引用条目/)).toBeInTheDocument());
  });

  it('confirm button calls onIngest with recognized result', async () => {
    const onIngest = vi.fn();
    render(<ImportWizard onIngest={onIngest} />);
    fireEvent.change(screen.getByPlaceholderText(/粘贴 AI 输出/), { target: { value: 'DOI:10.1109/y' } });
    fireEvent.click(screen.getByText('提交粘贴内容'));
    await waitFor(() => fireEvent.click(screen.getByText('✓ 确认归类')));
    await waitFor(() => expect(onIngest).toHaveBeenCalledTimes(1));
    expect(onIngest.mock.calls[0][0].type).toBe('ref');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/components/ImportWizard.test.tsx
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write ImportEntry (entry point)**

```tsx
import { useRef, useState } from 'react';

export default function ImportEntry({ onSource }: { onSource: (s: any) => void }) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const onFile = (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf' || ext === 'docx') onSource({ kind: 'file', text: '', filename: file.name, extension: ext, file });
    else file.text().then(t => onSource({ kind: 'file', text: t, filename: file.name, extension: ext }));
  };

  return (
    <div className="space-y-2">
      <textarea value={text} onChange={e => setText(e.target.value)} placeholder="粘贴 AI 输出（综述、引用、扩写…）" className="w-full h-20 p-2 border border-blue-300 border-dashed rounded text-xs" />
      <button onClick={() => { if (text.trim()) { onSource({ kind: 'paste', text }); setText(''); } }} className="w-full px-3 py-1 bg-blue-600 text-white rounded text-xs disabled:opacity-40">
        提交粘贴内容
      </button>
      <div onClick={() => inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onFile(f); }} className="p-3 border border-dashed rounded text-xs text-center cursor-pointer text-slate-500">
        拖拽文件 / 点击选择
      </div>
      <input ref={inputRef} type="file" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
    </div>
  );
}
```

- [ ] **Step 4: Write ImportWizard (state machine: idle → recognizing → preview → done)**

```tsx
import { useState } from 'react';
import type { RecognizeResult, ImportSource, ContentType } from '@/types/import';
import type { StepId } from '@/types/project';
import { routeImport } from '@/parser/file-router';
import ImportEntry from './ImportEntry';
import RecognizePreview from './RecognizePreview';
import StructuredPreview from './StructuredPreview';

type Phase = 'entry' | 'recognizing' | 'recognize' | 'structured' | 'done';

export default function ImportWizard({ onIngest }: { onIngest: (result: RecognizeResult) => void }) {
  const [phase, setPhase] = useState<Phase>('entry');
  const [result, setResult] = useState<RecognizeResult | null>(null);

  const handleSource = async (source: ImportSource) => {
    setPhase('recognizing');
    const r = await routeImport(source);
    setResult(r);
    setPhase('recognize');
  };

  const changeType = (t: ContentType) => setResult(r => r ? { ...r, type: t } : r);
  const changeStep = (s: StepId) => setResult(r => r ? { ...r, suggestedStep: s } : r);

  return (
    <div className="space-y-2">
      {phase === 'entry' && <ImportEntry onSource={handleSource} />}
      {phase === 'recognizing' && <div className="text-xs text-slate-500 p-3">识别中…</div>}
      {phase === 'recognize' && result && (
        <RecognizePreview
          result={result}
          onChangeType={changeType}
          onChangeStep={changeStep}
          onConfirm={() => setPhase('structured')}
        />
      )}
      {phase === 'structured' && result?.parsed && (
        <StructuredPreview parsed={result.parsed} onConfirm={() => { onIngest(result); setPhase('done'); }} />
      )}
      {phase === 'done' && <div className="text-xs text-green-700 p-3">✓ 已导入</div>}
    </div>
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run tests/components/ImportWizard.test.tsx
```
Expected: PASS (2 tests). If the "确认导入" button isn't found because phase advances to `done` too quickly, the test only checks `onIngest` was called — that happens in `structured` → click triggers onIngest + setPhase. Test should pass.

- [ ] **Step 6: Commit**

```bash
git add src/components/import/ImportWizard.tsx src/components/import/ImportEntry.tsx tests/components/ImportWizard.test.tsx
git commit -m "feat(import): add ImportWizard 4-step flow"
```

---

### Task 33: Wire ImportWizard into StepDetailPage (replace inline AiInbox handling)

**Files:**
- Modify: `src/components/pages/StepDetailPage.tsx`

- [ ] **Step 1: Replace AiInbox usage with ImportWizard**

In StepDetailPage, replace `<AiInbox onContent={handleContent} />` with:

```tsx
<ImportWizard onIngest={(result) => {
  setStepData(prev => {
    const next: any = { ...prev };
    if (result.parsed?.refs?.length) {
      next.items = [...(prev as any).items ?? [], ...result.parsed.refs.map((r, i) => ({
        id: `ref_${Date.now()}_${i}`, index: ((prev as any).items?.length ?? 0) + i + 1,
        raw: r.raw, authors: r.authors, year: r.year, title: r.title, doi: r.doi,
        verifyStatus: 'pending',
      }))];
      next.type = 'refs-table';
    } else if (result.type === 'paragraph' && result.parsed?.rawText) {
      next.paragraphs = [...(prev as any).paragraphs ?? [], {
        id: `p_${Date.now()}`, humanSeed: '', aiDraft: result.parsed.rawText, status: 'draft', wordCount: result.parsed.rawText.length,
      }];
      next.type = 'paragraph-wall';
    }
    return next;
  });
}} />
```

Add import: `import ImportWizard from '@/components/import/ImportWizard';`

- [ ] **Step 2: Manually verify**

```bash
npm run dev
# Open browser, create project, navigate to step 2, paste "DOI:10.1109/test", confirm recognition, confirm import. Verify refs-table shows entry.
```

- [ ] **Step 3: Commit**

```bash
git add src/components/pages/StepDetailPage.tsx
git commit -m "feat(step-detail): wire ImportWizard into step detail page"
```

---

## Phase 8: Persistence & Versions

### Task 34: Domain — version factory

**Files:**
- Create: `src/domain/version.factory.ts`
- Test: `tests/domain/version.factory.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from 'vitest';
import { createVersionSnapshot, nextVersionId } from '@/domain/version.factory';
import { createEmptyProject } from '@/domain/project.factory';

const project = createEmptyProject({ title: 'T', deadline: '2026-09-01', startDate: '2026-06-15', totalWeeks: 12 });

describe('version factory', () => {
  it('nextVersionId increments from existing list', () => {
    expect(nextVersionId([])).toBe('v001');
    expect(nextVersionId([{ versionId: 'v001' } as any])).toBe('v002');
    expect(nextVersionId([{ versionId: 'v005' } as any])).toBe('v006');
  });

  it('createVersionSnapshot includes project + stepData + ISO timestamp', () => {
    const snap = createVersionSnapshot(project, { topic: { foo: 1 } }, [], 'manual_save');
    expect(snap.project).toEqual(project);
    expect(snap.stepData.topic).toEqual({ foo: 1 });
    expect(snap.versionId).toBe('v001');
    expect(snap.trigger).toBe('manual_save');
    expect(new Date(snap.createdAt).toISOString()).toBe(snap.createdAt);
  });

  it('createVersionSnapshot with existing list uses next number', () => {
    const snap = createVersionSnapshot(project, {}, [{ versionId: 'v003' } as any], 'track_complete');
    expect(snap.versionId).toBe('v004');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/domain/version.factory.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Write minimal implementation**

```ts
import type { Project } from '@/types/project';
import type { VersionSnapshot } from '@/storage/interface';

export function nextVersionId(existing: { versionId: string }[]): string {
  const max = existing.reduce((m, v) => {
    const n = parseInt(v.versionId.replace(/\D/g, ''), 10);
    return Number.isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `v${String(max + 1).padStart(3, '0')}`;
}

export function createVersionSnapshot(
  project: Project,
  stepData: Record<string, unknown>,
  existing: { versionId: string }[],
  trigger: 'manual_save' | 'track_complete',
): VersionSnapshot {
  return {
    versionId: nextVersionId(existing),
    createdAt: new Date().toISOString(),
    trigger,
    project,
    stepData,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/domain/version.factory.test.ts
```
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/domain/version.factory.ts tests/domain/version.factory.test.ts
git commit -m "feat(domain): add version snapshot factory"
```

---

### Task 35: Component — VersionHistory + wire save/restore

**Files:**
- Create: `src/components/common/VersionHistory.tsx`
- Modify: `src/components/pages/StepDetailPage.tsx` (wire actions)
- Modify: `src/store/app-store.ts` (add `saveVersion`, `listVersions`, `restoreVersion`)

- [ ] **Step 1: Add store actions for versions**

In `app-store.ts` interface add:

```ts
saveVersion: (trigger: 'manual_save' | 'track_complete') => Promise<void>;
listVersions: () => Promise<VersionSnapshot[]>;
restoreVersion: (versionId: string) => Promise<void>;
```

Add imports:

```ts
import type { VersionSnapshot } from '@/storage/interface';
import { readStepData, STEP_DIRS } from '@/storage/project-io';
import { createVersionSnapshot } from '@/domain/version.factory';
import { STEP_ORDER } from '@/domain/steps';
```

Implementations (inside `create`):

```ts
saveVersion: async (trigger) => {
  const { currentProject, currentHandle, adapter } = get();
  if (!currentProject || !currentHandle) return;
  const stepData: Record<string, unknown> = {};
  for (const id of STEP_ORDER) {
    stepData[id] = await readStepData(adapter, currentHandle, id);
  }
  const existing = await adapter.listVersions(currentHandle);
  const snap = createVersionSnapshot(currentProject, stepData, existing, trigger);
  await adapter.saveVersion(currentHandle, snap);
},

listVersions: async () => {
  const { currentHandle, adapter } = get();
  if (!currentHandle) return [];
  return adapter.listVersions(currentHandle);
},

restoreVersion: async (versionId) => {
  const { currentHandle, adapter } = get();
  if (!currentHandle) return;
  const list = await adapter.listVersions(currentHandle);
  const snap = list.find(v => v.versionId === versionId);
  if (!snap) return;
  await writeProject(adapter, currentHandle, snap.project as Project);
  for (const id of STEP_ORDER) {
    const data = (snap.stepData as any)[id];
    if (data && Object.keys(data).length > 0) {
      await writeStepData(adapter, currentHandle, id, data);
    }
  }
  set({ currentProject: snap.project as Project });
},
```

Add `writeProject, writeStepData` to the existing import if not already there.

- [ ] **Step 2: Write VersionHistory**

```tsx
import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/app-store';
import type { VersionSnapshot } from '@/storage/interface';

export default function VersionHistory({ onClose }: { onClose: () => void }) {
  const { listVersions, restoreVersion } = useAppStore();
  const [versions, setVersions] = useState<VersionSnapshot[]>([]);
  useEffect(() => { listVersions().then(setVersions); }, []);
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg p-4 w-96 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold">版本历史</h3>
          <button onClick={onClose} className="text-slate-400">✕</button>
        </div>
        {versions.length === 0 ? (
          <p className="text-sm text-slate-500">暂无版本</p>
        ) : (
          <ul className="space-y-1">
            {versions.map(v => (
              <li key={v.versionId} className="flex justify-between items-center p-2 border rounded text-xs">
                <div>
                  <div className="font-semibold">{v.versionId}</div>
                  <div className="text-slate-400">{new Date(v.createdAt).toLocaleString()} · {v.trigger}</div>
                </div>
                <button onClick={async () => { await restoreVersion(v.versionId); onClose(); }} className="px-2 py-1 bg-blue-600 text-white rounded">
                  恢复
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Wire into StepDetailPage**

In StepDetailPage add state `const [showHistory, setShowHistory] = useState(false);` and replace the action bar handlers:

```tsx
<StepActionBar
  onSaveVersion={() => useAppStore.getState().saveVersion('manual_save')}
  onShowHistory={() => setShowHistory(true)}
  onCompleteTrack={async () => {
    await updateTrack(stepId, 'humanTrack', { status: 'done', progress: 100 });
    await useAppStore.getState().saveVersion('track_complete');
  }}
/>
{showHistory && <VersionHistory onClose={() => setShowHistory(false)} />}
```

Add imports: `import { useState as _ } from 'react'` (already imported), `import VersionHistory from '@/components/common/VersionHistory';`, `import { useAppStore } from '@/store/app-store';` (already).

- [ ] **Step 4: Commit**

```bash
git add src/components/common/VersionHistory.tsx src/store/app-store.ts src/components/pages/StepDetailPage.tsx
git commit -m "feat(versions): add save/restore version with history UI"
```

---

### Task 36: AC-26 — reload-on-refresh (persist handle in IndexedDB)

**Files:**
- Modify: `src/store/app-store.ts`

- [ ] **Step 1: Add handle persistence**

File System Access handles can be persisted via IndexedDB across sessions. Add to store init:

```ts
const HANDLE_DB = 'paperwright-meta';
const HANDLE_STORE = 'session';

function openMetaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(HANDLE_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(HANDLE_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function persistHandle(handle: ProjectHandle): Promise<void> {
  if (!handle) return;
  const db = await openMetaDb();
  const raw = handle.raw as any;
  // Only FileSystemDirectoryHandle is structured-cloneable
  if (raw && typeof raw.queryPermission === 'function') {
    const tx = db.transaction(HANDLE_STORE, 'readwrite');
    await new Promise<void>((res, rej) => {
      const r = tx.objectStore(HANDLE_STORE).put(raw, 'lastDirHandle');
      r.onsuccess = () => res(); r.onerror = () => rej(r.error);
    });
    localStorage.setItem('pw_lastDirName', handle.dirName);
  }
}

export async function loadLastHandle(): Promise<ProjectHandle | null> {
  const dirName = localStorage.getItem('pw_lastDirName');
  if (!dirName) return null;
  try {
    const db = await openMetaDb();
    const raw = await new Promise<any>((res, rej) => {
      const r = db.transaction(HANDLE_STORE).objectStore(HANDLE_STORE).get('lastDirHandle');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    if (!raw) return null;
    if (typeof raw.queryPermission === 'function') {
      const perm = await raw.queryPermission({ mode: 'readwrite' });
      if (perm !== 'granted') {
        const req2 = await raw.requestPermission({ mode: 'readwrite' });
        if (req2 !== 'granted') return null;
      }
    }
    return { dirName, raw };
  } catch { return null; }
}
```

In `createProject` and `openProject` actions, after `set(...)`, call `persistHandle(handle)`. In store initialization, attempt auto-load:

Add at top of store file (after `pickAdapter()` line):

```ts
let bootstrapped = false;
async function bootstrap() {
  if (bootstrapped) return;
  bootstrapped = true;
  const handle = await loadLastHandle();
  if (handle) {
    try {
      const project = await readProject(pickAdapter(), handle);
      useAppStore.setState({ currentHandle: handle, currentProject: project, currentStep: project.activeStep ?? 'topic' });
    } catch { /* ignore */ }
  }
}
if (typeof window !== 'undefined') bootstrap();
```

- [ ] **Step 2: Manual verify**

```bash
npm run dev
# Create project, refresh page → should auto-reload last project on home page
```

- [ ] **Step 3: Commit**

```bash
git add src/store/app-store.ts
git commit -m "feat(persist): auto-reload last project on refresh (AC-26)"
```

---

## Phase 9: Integration & Polish

### Task 37: Feature — export/import .json backup (AC-3, AC-4)

**Files:**
- Create: `src/domain/backup.ts`
- Create: `src/components/common/BackupButtons.tsx`
- Modify: `src/components/pages/GanttPage.tsx`

- [ ] **Step 1: Write backup.ts**

```ts
import type { FileSystemPort, ProjectHandle, VersionSnapshot } from '@/storage/interface';
import type { Project } from '@/types/project';
import { readProject } from '@/storage/project-io';
import { STEP_ORDER } from '@/domain/steps';
import { readStepData, STEP_DIRS } from '@/storage/project-io';

export interface BackupBundle {
  schemaVersion: string;
  exportedAt: string;
  project: Project;
  stepData: Record<string, unknown>;
  versions: VersionSnapshot[];
}

export async function exportBackup(adapter: FileSystemPort, handle: ProjectHandle): Promise<BackupBundle> {
  const project = await readProject(adapter, handle);
  const stepData: Record<string, unknown> = {};
  for (const id of STEP_ORDER) stepData[id] = await readStepData(adapter, handle, id);
  const versions = await adapter.listVersions(handle);
  return { schemaVersion: '1.0', exportedAt: new Date().toISOString(), project, stepData, versions };
}

export async function importBackup(adapter: FileSystemPort, handle: ProjectHandle, bundle: BackupBundle): Promise<Project> {
  const { writeProject, writeStepData, initProjectFolders } = await import('@/storage/project-io');
  await initProjectFolders(adapter, handle, bundle.project);
  for (const id of STEP_ORDER) {
    const data = bundle.stepData[id];
    if (data && Object.keys(data as object).length > 0) await writeStepData(adapter, handle, id, data);
  }
  for (const v of bundle.versions ?? []) await adapter.saveVersion(handle, v);
  return bundle.project;
}
```

- [ ] **Step 2: Write BackupButtons**

```tsx
import { useAppStore } from '@/store/app-store';
import { exportBackup, importBackup, type BackupBundle } from '@/domain/backup';

export default function BackupButtons() {
  const { adapter, currentHandle, openProject } = useAppStore();

  const doExport = async () => {
    if (!currentHandle) return;
    const bundle = await exportBackup(adapter, currentHandle);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${currentHandle.dirName}-backup.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json';
    inp.onchange = async () => {
      const f = inp.files?.[0]; if (!f) return;
      const bundle: BackupBundle = JSON.parse(await f.text());
      const dirName = `${bundle.project.title.replace(/[^\w-]+/g, '-').slice(0, 30)}-restored`;
      const handle = await adapter.createProjectDir(dirName);
      await importBackup(adapter, handle, bundle);
      await openProject(handle);
    };
    inp.click();
  };

  return (
    <div className="flex gap-2">
      <button onClick={doExport} className="px-3 py-1 bg-white border rounded text-xs">📤 导出备份</button>
      <button onClick={doImport} className="px-3 py-1 bg-white border rounded text-xs">📥 导入备份</button>
    </div>
  );
}
```

- [ ] **Step 3: Add to GanttPage header**

```tsx
import BackupButtons from '@/components/common/BackupButtons';
// ... inside header, next to closeProject button:
<BackupButtons />
```

- [ ] **Step 4: Commit**

```bash
git add src/domain/backup.ts src/components/common/BackupButtons.tsx src/components/pages/GanttPage.tsx
git commit -m "feat(backup): add export/import .json backup (AC-3, AC-4)"
```

---

### Task 38: Feature — responsive layout (AC-11 prep for mobile)

**Files:**
- Modify: `src/components/pages/StepDetailPage.tsx`
- Modify: `src/components/gantt/DualTrackGantt.tsx`
- Modify: `src/index.css`

- [ ] **Step 1: Add responsive grid to StepDetailPage**

Change the grid container:

```tsx
<div className="grid grid-cols-1 md:grid-cols-[140px_1fr_1fr_1fr]">
```

StepNav, AiInbox, OrganizerPanel, MyNotes each get `className="... md:border-r border-r-0 md:border-b-0 border-b ..."` so they stack vertically on mobile.

- [ ] **Step 2: Make DualTrackGantt horizontally scrollable on small screens**

Wrap the gantt in `<div className="overflow-x-auto">` and set a min-width on the inner grid:

```tsx
<div className="bg-white rounded-lg shadow p-4 relative min-w-[640px]">
```

The GanttPage wraps `<DualTrackGantt>` with `<div className="overflow-x-auto">`.

- [ ] **Step 3: Add viewport meta tag (verify index.html)**

Check `index.html` has `<meta name="viewport" content="width=device-width, initial-scale=1.0" />` (Vite default).

- [ ] **Step 4: Commit**

```bash
git add src/components/pages/StepDetailPage.tsx src/components/gantt/DualTrackGantt.tsx src/components/pages/GanttPage.tsx
git commit -m "feat(ui): responsive layout for mobile preview (AC-11)"
```

---

### Task 39: Smoke test — end-to-end Playwright (manual script)

**Files:**
- Create: `tests/smoke.spec.ts` (Playwright, optional but recommended)

- [ ] **Step 1: Install Playwright**

```bash
npm i -D @playwright/test
npx playwright install chromium
```

- [ ] **Step 2: Add playwright.config.ts**

```ts
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  use: { baseURL: 'http://localhost:5173' },
  webServer: {
    command: 'npm run dev -- --port 5173',
    port: 5173, reuseExistingServer: true, timeout: 30000,
  },
});
```

- [ ] **Step 3: Write smoke test**

```ts
import { test, expect } from '@playwright/test';

test('create project → see gantt → click topic → see step detail', async ({ page }) => {
  await page.goto('/');
  await page.click('text=＋ 新建论文项目');
  await page.fill('input[placeholder="论文标题"]', 'Smoke Paper');
  await page.click('text=创建并打开');
  await expect(page.locator('h1')).toContainText('Smoke Paper');
  await expect(page.getByText('选题')).toBeVisible();
  await expect(page.getByText('今天')).toBeVisible();

  // Click topic AI track (first bar)
  await page.getByRole('button').first().click();
  await expect(page.getByText('区 1 · AI 产物收件箱')).toBeVisible();
  await expect(page.getByText('区 2 · 内容整理')).toBeVisible();
  await expect(page.getByText('区 3 · 我的笔记')).toBeVisible();
});
```

- [ ] **Step 4: Run smoke**

```bash
npx playwright test tests/smoke.spec.ts
```
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add playwright.config.ts tests/smoke.spec.ts package.json package-lock.json
git commit -m "test: add end-to-end Playwright smoke test"
```

---

### Task 40: AC checklist run + bug fixes

- [ ] **Step 1: Run full test suite**

```bash
npx vitest run
npx playwright test
npm run build
```

All must pass (or only minor known issues logged).

- [ ] **Step 2: Walk through each AC in spec §9**

Manually verify in browser (or via Playwright extended tests) — for each AC, mark pass/fail. Fix any failing item by adding a focused task above (insert before this task, renumber not needed).

- [ ] **Step 3: Commit final state**

```bash
git add -A
git commit -m "chore: v1 AC verification complete"
git tag v1.0.0
```

---

### Task 41: README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README**

```markdown
# PaperWright

AI-assisted paper writing workbench with a dual-track Gantt chart.

## Quick start

\`\`\`bash
npm install
npm run dev      # open http://localhost:5173
npm test         # unit tests (Vitest)
npm run e2e      # smoke tests (Playwright)
npm run build    # production build
\`\`\`

**Browser support:** Chrome/Edge recommended (File System Access API). Other browsers fall back to IndexedDB mode.

## Architecture

See \`docs/superpowers/specs/2026-06-14-paperwright-app-design.md\` for the full spec
and \`docs/superpowers/plans/2026-06-14-paperwright-v1.md\` for the implementation plan.

Three layers:
- \`src/components/\` — React UI
- \`src/domain/\` \`src/parser/\` — pure TS business logic (no React)
- \`src/storage/\` — FileSystemPort + Web/Fallback adapters
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README"
```

---

### Task 42: Final verification

- [ ] **Step 1: Production build + serve**

```bash
npm run build
npm run preview -- --port 4173 &
sleep 2
curl -sf http://localhost:4173/ | grep -q "PaperWright" && echo "PROD OK" || echo "PROD FAIL"
kill %1
```

Expected: `PROD OK`.

- [ ] **Step 2: Tag and push (if remote configured)**

```bash
git tag v1.0.0
# git push origin main --tags   # only if remote exists
```

- [ ] **Step 3: Done**

v1 is complete. All 29 AC from spec §9 should be verifiable.

---

## Self-Review Notes

**Spec coverage check (spec §9 AC → task):**
- AC-1,2,3,4 (project mgmt) → T20, T37
- AC-5,6,7,8 (gantt) → T25, T26, T27
- AC-9,10,11,12 (step detail) → T28, T29, T30
- AC-13,14,15,16,17,18,19 (import) → T11, T12, T13, T14, T15, T16, T31, T32, T33
- AC-20,21,22 (gates/blocking) → T7, T8, T26
- AC-23,24,25,26 (versions/persistence) → T34, T35, T36
- AC-27,28,29 (architecture) → enforced by T5-T21 boundaries (no React in domain/parser/storage)

All 29 AC covered. No gaps.

**Known simplifications (acceptable for v1, revisit in v1.1):**
- OCR (tesseract.js) installed but not wired into file-router — left as documented future work (spec §7.2 item 6)
- Organizer components are minimal placeholders — functional for ingest/display but lack drag-reorder, inline rich editing
- Handle persistence (T36) only works for FSAA-capable browsers; fallback users must re-open project each session
- No i18n layer; UI is Chinese-only (spec §12 item 3)

**Execution recommendation:** Subagent-driven (one subagent per task, review between). Phases 0-3 are pure logic and batch well; Phases 5-9 are UI-heavy and benefit from checkpoint review after each phase.

