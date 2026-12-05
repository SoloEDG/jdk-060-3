import { RIDDLES, RIDDLE_BY_ID, SORT_BY_GLYPH } from './content';
import { panelGeometry } from './geometry';
import type {
  BookRecord, IndexRow, LogicalPage, PageEdit, Plan, PlateFace, Placement,
  PressSetup, PaperRow, Signature, Turn, WorkshopState,
} from './types';

const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八'];

/** 构造固定的十二页内容蓝图；纸行多于 3 张时在封底前补白页（每张印张 +4 页） */
export function buildLogicalPages(totalSheets: number): LogicalPage[] {
  const pages: LogicalPage[] = [
    { id: 'p01', no: 1, kind: 'cover', title: '封面 · 字印局', spineSide: 'left' },
    { id: 'p02', no: 2, kind: 'riddle-left', riddleId: 'rain', title: '第一则 · 谜面', spineSide: 'right' },
    { id: 'p03', no: 3, kind: 'riddle-right', riddleId: 'rain', title: '第一则 · 谜句', spineSide: 'left' },
    { id: 'p04', no: 4, kind: 'riddle-left', riddleId: 'moon', title: '第二则 · 谜面', spineSide: 'right' },
    { id: 'p05', no: 5, kind: 'riddle-right', riddleId: 'moon', title: '第二则 · 谜句', spineSide: 'left' },
    { id: 'p06', no: 6, kind: 'riddle-left', riddleId: 'river', title: '第三则 · 谜面', spineSide: 'right' },
    { id: 'p07', no: 7, kind: 'riddle-right', riddleId: 'river', title: '第三则 · 谜句', spineSide: 'left' },
    { id: 'p08', no: 8, kind: 'riddle-left', riddleId: 'seal', title: '第四则 · 谜面', spineSide: 'right' },
    { id: 'p09', no: 9, kind: 'riddle-right', riddleId: 'seal', title: '第四则 · 谜句', spineSide: 'left' },
    { id: 'p10', no: 10, kind: 'coda', title: '四谜连诀 · 机关总图', spineSide: 'right' },
    { id: 'p11', no: 11, kind: 'coda', title: '版位反查 · 折订凡例', spineSide: 'left' },
  ];
  const core = pages.length; // 11（封底另置）
  const totalPages = totalSheets * 4;
  let no = core + 1;
  while (pages.length + 1 < totalPages) {
    pages.push({ id: `p${String(no).padStart(2, '0')}`, no, kind: 'blank', title: `空白护页 ${no - core}`, spineSide: no % 2 === 0 ? 'right' : 'left' });
    no += 1;
  }
  pages.push({ id: `p${String(totalPages).padStart(2, '0')}`, no: totalPages, kind: 'back', title: '封底 · 字印局', spineSide: 'right' });
  return pages;
}

/** 把 sigGroups 规范化为覆盖全部纸行的帖分组 */
export function normalizeGroups(stack: PaperRow[], groups: string[][]): string[][] {
  const ids = new Set(stack.map(r => r.id));
  const clean = groups
    .map(g => g.filter(id => ids.has(id)))
    .filter(g => g.length > 0);
  const assigned = new Set(clean.flat());
  const missing = stack.filter(r => !assigned.has(r.id)).map(r => r.id);
  if (missing.length) {
    if (clean.length === 0) clean.push(missing);
    else clean[clean.length - 1] = [...clean[clean.length - 1], ...missing];
  }
  if (clean.length === 0) clean.push(stack.map(r => r.id));
  return clean;
}

export function buildPlan(state: Pick<WorkshopState, 'setup' | 'stack' | 'sigGroups' | 'edits'>): Plan {
  const { setup, stack, edits } = state;
  const groups = normalizeGroups(stack, state.sigGroups);
  const pages = buildLogicalPages(stack.length);
  const geo = panelGeometry(setup);

  const signatures: Signature[] = [];
  const faces: PlateFace[] = [];
  const placementsByPage: Record<string, Placement> = {};
  let faceSeq = 0;
  let pageBlockStart = 1;

  groups.forEach((rowIds, sigIndex) => {
    const sigRows = rowIds.map(id => stack.find(r => r.id === id)!).filter(Boolean);
    const sigLabel = `帖${CN_NUM[sigIndex] ?? sigIndex + 1}`;
    signatures.push({ index: sigIndex, label: sigLabel, rowIds: sigRows.map(r => r.id), pages: sigRows.length * 4 });

    sigRows.forEach((row, k) => {
      // pageBlockStart 为该帖本地 q=1 对应的全局页号（1 起）；数组下标需 -1
      const assign = (qLocal: number): LogicalPage => {
        const idx = (pageBlockStart - 1) + (qLocal - 1);
        return pages[idx] ?? pages[pages.length - 1];
      };
      const faceDefs: { face: Placement['face']; faceLabel: string; defs: { panel: 'L' | 'R'; q: number; rect: typeof geo.left }[] }[] = [
        {
          face: 'outer', faceLabel: '外面（帖外）',
          defs: [
            { panel: 'L', q: 4 * sigRows.length - 2 * k, rect: geo.left },
            { panel: 'R', q: 2 * k + 1, rect: geo.right },
          ],
        },
        {
          face: 'inner', faceLabel: '内面（帖内）',
          defs: [
            { panel: 'L', q: 4 * sigRows.length - 2 * k - 1, rect: geo.left },
            { panel: 'R', q: 2 * k + 2, rect: geo.right },
          ],
        },
      ];

      faceDefs.forEach(fd => {
        faceSeq += 1;
        const code = `B-${String(faceSeq).padStart(2, '0')}`;
        const faceId = `face-${code}`;
        const facePlacements: Placement[] = [];
        fd.defs.forEach(d => {
          const page = assign(d.q);
          const edit: PageEdit = edits[page.id] ?? { turn: 0, dx: 0, dy: 0 };
          const placement: Placement = {
            pageId: page.id,
            pageNo: page.no,
            sigIndex,
            sigLabel,
            sheetRowId: row.id,
            sheetName: row.name,
            sheetIndexInSig: k,
            face: fd.face,
            faceLabel: fd.faceLabel,
            faceId,
            panel: d.panel,
            panelLabel: d.panel === 'L' ? '左面板' : '右面板',
            plateLabel: `${sigLabel} · ${row.name} · ${fd.faceLabel} · ${d.panel === 'L' ? '左' : '右'}版`,
            plateCode: code,
            panelRect: { ...d.rect },
            impTurn: 0,
            edit,
            effectivePlateTurn: ((edit.turn % 4) + 4) % 4 as Turn,
          };
          facePlacements.push(placement);
          placementsByPage[page.id] = placement;
        });
        faces.push({
          id: faceId,
          plateCode: code,
          sigIndex,
          sheetRowId: row.id,
          sheetIndexInSig: k,
          face: fd.face,
          label: `${sigLabel} · ${row.name} · ${fd.faceLabel}`,
          placements: facePlacements.sort((a, b) => (a.panel === 'L' ? -1 : 1)),
        });
      });
    });
    pageBlockStart += sigRows.length * 4;
  });

  return {
    pages,
    faces,
    placementsByPage,
    signatures,
    pageW: Math.round(geo.pageW * 10) / 10,
    pageH: Math.round(geo.pageH * 10) / 10,
    totalSheets: stack.length,
    totalFaces: faces.length,
  };
}

/** 生成「每一面反查版位」索引 */
export function buildIndex(plan: Plan): IndexRow[] {
  return plan.pages.map(page => {
    const p = plan.placementsByPage[page.id];
    const riddle = page.riddleId ? RIDDLE_BY_ID[page.riddleId] : undefined;
    const glyphSources: IndexRow['glyphSources'] = [];
    if (page.kind === 'riddle-right' && riddle) {
      [...riddle.answer].forEach((glyph, tile) => {
        const sort = SORT_BY_GLYPH[glyph];
        if (sort) glyphSources.push({ tile: tile + 1, glyph, sortId: sort.id, turn: 0 });
      });
    }
    if (page.kind === 'riddle-left' && riddle) {
      riddle.symbols.forEach((sym, tile) => {
        glyphSources.push({ tile: tile + 1, glyph: sym, sortId: '—', turn: 0 });
      });
    }
    return {
      pageNo: page.no,
      pageId: page.id,
      pageTitle: page.title,
      kind: page.kind,
      riddleId: page.riddleId,
      plateCode: p?.plateCode ?? '—',
      plateLabel: p?.plateLabel ?? '未排版',
      signature: p?.sigLabel ?? '—',
      sheet: p?.sheetName ?? '—',
      face: p?.faceLabel ?? '—',
      panel: p?.panelLabel ?? '—',
      plateX: p ? Math.round(p.panelRect.x * 10) / 10 : 0,
      plateY: p ? Math.round(p.panelRect.y * 10) / 10 : 0,
      plateW: p ? Math.round(p.panelRect.w * 10) / 10 : 0,
      plateH: p ? Math.round(p.panelRect.h * 10) / 10 : 0,
      foldAfterDirection: p && p.edit.turn !== 0 ? `折后${['正向', '顺转90°', '倒置180°', '逆转90°'][p.edit.turn]}` : '折后正读',
      lock: riddle ? undefined : undefined,
      glyphSources,
    };
  });
}

export function lockCount(locks: WorkshopState['locks']) {
  return RIDDLES.filter(r => locks[r.id]).length;
}

export function makeRecord(state: WorkshopState, plan: Plan, index: IndexRow[], pageSvgs: Record<string, string>, faceSvgs: Record<string, string>, marginReport: unknown): BookRecord {
  const id = `book-${Date.now().toString(36)}`;
  return {
    id,
    createdAt: new Date().toISOString(),
    title: '字印局 · 机关四则谜面折订册',
    plan: {
      setup: { ...state.setup },
      stack: state.stack.map(r => ({ ...r })),
      sigGroups: state.sigGroups.map(g => [...g]),
      locks: JSON.parse(JSON.stringify(state.locks)),
      comp: { ...state.comp },
      edits: JSON.parse(JSON.stringify(state.edits)),
    },
    pages: plan.pages.map(p => ({ id: p.id, no: p.no, title: p.title, svg: pageSvgs[p.id] ?? '' })),
    faces: plan.faces.map(f => ({ id: f.id, code: f.plateCode, label: f.label, svg: faceSvgs[f.id] ?? '' })),
    index,
    marginReport,
    passedAt: new Date().toISOString(),
  };
}
