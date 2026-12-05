import { defaultLocks, defaultSetup, defaultStack, makeRow } from '../booklet/model/content';
import { applyRemedy } from '../booklet/model/remedies';
import type {
  BookRecord, LockConfig, PageEdit, PressSetup, StageId, WorkshopState,
} from '../booklet/model/types';

const STORAGE_KEY = 'ziziyuju.booklet-workshop.v1';

export function initialState(): WorkshopState {
  const stack = defaultStack();
  return {
    setup: defaultSetup(),
    stack,
    sigGroups: [stack.map(r => r.id)],
    locks: defaultLocks(),
    comp: {},
    edits: {},
    stage: 'stock',
    inspected: false,
    opened: false,
    records: [],
    activeRecordId: null,
    focusFaceId: null,
    focusPageId: null,
  };
}

function loadPersisted(): WorkshopState {
  const base = initialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<WorkshopState>;
    if (!parsed || !Array.isArray(parsed.stack) || parsed.stack.length === 0) return base;
    return {
      ...base,
      ...parsed,
      setup: { ...base.setup, ...(parsed.setup ?? {}) },
      locks: { ...base.locks, ...(parsed.locks ?? {}) },
      comp: parsed.comp ?? {},
      edits: parsed.edits ?? {},
      records: Array.isArray(parsed.records) ? parsed.records : [],
      stage: (parsed.stage as StageId) ?? 'stock',
    };
  } catch {
    return base;
  }
}

export function loadState(): WorkshopState {
  if (typeof window === 'undefined') return initialState();
  return loadPersisted();
}

export function persistState(state: WorkshopState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 存储已满（SVG 归档较大）时忽略；归档仍可下载导出
  }
}

export type Action =
  | { type: 'setup'; patch: Partial<PressSetup> }
  | { type: 'row-patch'; id: string; patch: Partial<WorkshopState['stack'][number]> }
  | { type: 'row-add' }
  | { type: 'row-remove'; id: string }
  | { type: 'row-move'; id: string; dir: -1 | 1 }
  | { type: 'groups'; groups: string[][] }
  | { type: 'lock-set'; riddleId: string; config: LockConfig | null }
  | { type: 'comp'; riddleId: string; value: number }
  | { type: 'edit'; pageId: string; patch: Partial<PageEdit> }
  | { type: 'stage'; stage: StageId }
  | { type: 'focus'; faceId: string | null; pageId: string | null }
  | { type: 'inspected'; value: boolean }
  | { type: 'opened'; value: boolean }
  | { type: 'record-save'; record: BookRecord }
  | { type: 'record-delete'; id: string }
  | { type: 'record-open'; record: BookRecord }
  | { type: 'apply-remedy'; id: string }
  | { type: 'reset' };

function reorderByStack(stack: WorkshopState['stack'], groups: string[][]): string[][] {
  const order = new Map(stack.map((r, i) => [r.id, i]));
  return groups
    .map(g => [...g].filter(id => order.has(id)).sort((a, b) => (order.get(a)! - order.get(b)!)))
    .filter(g => g.length > 0);
}

export function reducer(state: WorkshopState, action: Action): WorkshopState {
  switch (action.type) {
    case 'setup':
      return { ...state, setup: { ...state.setup, ...action.patch }, inspected: false };
    case 'row-patch':
      return {
        ...state,
        stack: state.stack.map(r => (r.id === action.id ? { ...r, ...action.patch } : r)),
        inspected: false,
      };
    case 'row-add': {
      const row = makeRow('shu100');
      const stack = [...state.stack, row];
      const groups = state.sigGroups.length ? state.sigGroups.map(g => [...g]) : [[]];
      groups[groups.length - 1] = [...groups[groups.length - 1], row.id];
      return { ...state, stack, sigGroups: groups, inspected: false };
    }
    case 'row-remove': {
      if (state.stack.length <= 3) return state; // 十二页蓝图至少 3 张印张
      const stack = state.stack.filter(r => r.id !== action.id);
      const groups = reorderByStack(stack, state.sigGroups.map(g => g.filter(id => id !== action.id)));
      return { ...state, stack, sigGroups: groups.length ? groups : [stack.map(r => r.id)], inspected: false };
    }
    case 'row-move': {
      const idx = state.stack.findIndex(r => r.id === action.id);
      const target = idx + action.dir;
      if (idx < 0 || target < 0 || target >= state.stack.length) return state;
      const stack = [...state.stack];
      [stack[idx], stack[target]] = [stack[target], stack[idx]];
      return { ...state, stack, sigGroups: reorderByStack(stack, state.sigGroups), inspected: false };
    }
    case 'groups':
      return { ...state, sigGroups: action.groups, inspected: false };
    case 'lock-set':
      return { ...state, locks: { ...state.locks, [action.riddleId]: action.config }, inspected: false };
    case 'comp':
      return { ...state, comp: { ...state.comp, [action.riddleId]: Math.max(0, Math.min(4, action.value)) } };
    case 'edit': {
      const prev = state.edits[action.pageId] ?? { turn: 0 as const, dx: 0, dy: 0 };
      return { ...state, edits: { ...state.edits, [action.pageId]: { ...prev, ...action.patch } }, inspected: false };
    }
    case 'stage':
      return { ...state, stage: action.stage };
    case 'focus':
      return { ...state, focusFaceId: action.faceId, focusPageId: action.pageId, stage: 'plate' };
    case 'inspected':
      return { ...state, inspected: action.value };
    case 'opened':
      return { ...state, opened: action.value };
    case 'record-save':
      return { ...state, records: [action.record, ...state.records.filter(r => r.id !== action.record.id)], activeRecordId: action.record.id };
    case 'record-delete':
      return {
        ...state,
        records: state.records.filter(r => r.id !== action.id),
        activeRecordId: state.activeRecordId === action.id ? null : state.activeRecordId,
      };
    case 'record-open': {
      const p = action.record.plan;
      return {
        ...state,
        setup: { ...p.setup },
        stack: p.stack.map(r => ({ ...r })),
        sigGroups: p.sigGroups.map(g => [...g]),
        locks: JSON.parse(JSON.stringify(p.locks)),
        comp: { ...p.comp },
        edits: JSON.parse(JSON.stringify(p.edits)),
        activeRecordId: action.record.id,
        stage: 'archive',
        inspected: true,
        opened: Boolean(action.record.openedAt),
      };
    }
    case 'reset':
      return initialState();
    case 'apply-remedy':
      return { ...applyRemedy(state, action.id), inspected: false };
    default:
      return state;
  }
}
