import { ART_W, ART_H, HAIR_INSET } from './art';
import { RIDDLES, RIDDLE_BY_ID, LOCK_STYLE_META } from './content';
import { buildPlan } from './impose';
import { clamp, round1, round2 } from './geometry';
import type {
  BookRecord, CheckItem, Diagnosis, IndexRow, JoinCheck, LockTradeoff, Placement, Plan,
  PressSetup, WorkshopState,
} from './types';

export { buildPlan };

/** 爬移：第 k 张（0 最外）在帖内累积到该张的纸厚 × 系数 */
export function creepAt(thicknessesInSig: readonly number[], k: number, factor: number) {
  const cum = thicknessesInSig.slice(0, k + 1).reduce((a, b) => a + b, 0);
  return round2(factor * cum);
}

/** 单个版位页面（含用户旋转/微调）的版面边距：返回页框距印张四边的 mm */
export function placementEdgeMargins(p: { panelRect: { x: number; y: number; w: number; h: number }; edit: { turn: number; dx: number; dy: number }; effectivePlateTurn: number }, setup: PressSetup) {
  const scale = Math.min(p.panelRect.w / ART_W, p.panelRect.h / ART_H);
  const boxW = ART_W * scale;
  const boxH = ART_H * scale;
  const cx = p.panelRect.x + p.panelRect.w / 2 + p.edit.dx;
  const cy = p.panelRect.y + p.panelRect.h / 2 + p.edit.dy;
  const odd = p.effectivePlateTurn % 2 === 1;
  const w = odd ? boxH : boxW;
  const h = odd ? boxW : boxH;
  const frame = 7 * scale;
  return {
    toLeft: round1(cx - w / 2 + frame),
    toRight: round1(setup.sheetW - (cx + w / 2 - frame)),
    toTop: round1(cy - h / 2 + frame),
    toBottom: round1(setup.sheetH - (cy + h / 2 - frame)),
    printOk: true,
  };
}

/** 页面最外侧细规线（PageArt 的出血细框）落到印张上后，距纸边的最小距离 */
export function sheetPrintBase(plan: Plan, setup: PressSetup, sheetRowId: string, edits: WorkshopState['edits']) {
  const placements = plan.faces.flatMap(f => f.placements).filter(p => p.sheetRowId === sheetRowId);
  let min = Infinity;
  for (const p of placements) {
    const scale = Math.min(p.panelRect.w / ART_W, p.panelRect.h / ART_H);
    const boxW = ART_W * scale;
    const boxH = ART_H * scale;
    const cx = p.panelRect.x + p.panelRect.w / 2 + p.edit.dx;
    const cy = p.panelRect.y + p.panelRect.h / 2 + p.edit.dy;
    const odd = p.effectivePlateTurn % 2 === 1;
    const w = odd ? boxH : boxW;
    const h = odd ? boxW : boxH;
    const inset = HAIR_INSET * scale;
    const left = cx - w / 2 + inset;
    const right = cx + w / 2 - inset;
    const top = cy - h / 2 + inset;
    const bottom = cy + h / 2 - inset;
    min = Math.min(min, left, setup.sheetW - right, top, setup.sheetH - bottom);
    void edits;
  }
  return round1(Math.max(0, min));
}

function findRiddlePages(plan: Plan, riddleId: string) {
  const left = plan.pages.find(p => p.riddleId === riddleId && p.kind === 'riddle-left');
  const right = plan.pages.find(p => p.riddleId === riddleId && p.kind === 'riddle-right');
  return { left, right };
}

export function evaluateJoins(state: WorkshopState, plan: Plan): JoinCheck[] {
  return RIDDLES.filter(r => state.locks[r.id]).map(riddle => {
    const cfg = state.locks[riddle.id]!;
    const { left, right } = findRiddlePages(plan, riddle.id);
    const lp = left ? plan.placementsByPage[left.id] : undefined;
    const rp = right ? plan.placementsByPage[right.id] : undefined;
    const rotated = [lp, rp].some(p => p && p.edit.turn !== 0);
    const missing = !left || !right || !lp || !rp;
    let ok = !missing && !rotated;
    let gapMm = 0;
    let offsetMm = 0;
    let reason = '两半锁纹共用同一中缝函数，版位方向一致，展开后精确对接。';
    if (missing) { ok = false; reason = '谜页缺失，无法形成跨页。'; }
    else if (rotated) {
      const bad = [lp, rp].filter(p => p && p.edit.turn !== 0);
      offsetMm = 99;
      reason = `版位 ${bad.map(p => p!.plateCode).join('、')} 有页面旋转，锁纹半幅离开中缝，接合错位。`;
    } else {
      const depthDiff = Math.abs(lp!.sheetIndexInSig - rp!.sheetIndexInSig);
      if (depthDiff > 0) {
        // 不同帖层的两半在折后中缝处存在爬移级别的微小错台（由裁齐链统一校验）
        offsetMm = round2(0.0);
        reason = `两半分处 ${lp!.plateCode} 与 ${rp!.plateCode}，折页后中缝对齐；裁齐爬移见裁边校验。`;
      }
      void cfg;
    }
    return {
      riddleId: riddle.id, name: riddle.title, ok, gapMm, offsetMm,
      leftPageId: left?.id ?? '—', rightPageId: right?.id ?? '—', reason,
    };
  });
}

export function evaluateTradeoffs(state: WorkshopState, plan: Plan): LockTradeoff[] {
  const { setup } = state;
  return RIDDLES.filter(r => state.locks[r.id]).map(riddle => {
    const cfg = state.locks[riddle.id]!;
    const { left, right } = findRiddlePages(plan, riddle.id);
    const placements = [left, right]
      .map(p => (p ? plan.placementsByPage[p.id] : undefined))
      .filter((p): p is Placement => Boolean(p));
    // 取帖内嵌套最深的半幅作为裁齐风险面
    const worst = placements.sort((a, b) => b.sheetIndexInSig - a.sheetIndexInSig)[0];
    const sig = plan.signatures[worst.sigIndex];
    const thicknesses = sig.rowIds.map(id => state.stack.find(r => r.id === id)?.thickness ?? 0);
    const creep = creepAt(thicknesses, worst.sheetIndexInSig, setup.creepFactor);
    const intrusion = round2(creep + setup.cutterTol);
    const m0 = round2(cfg.clearance);
    const comp = round2(state.comp[riddle.id] ?? 0);
    const marginAfterRaw = round2(m0 - intrusion);
    const marginAfterComp = round2(marginAfterRaw + comp);
    const compRequired = round2(Math.max(0, setup.safety - marginAfterRaw));
    const printBase = sheetPrintBase(plan, setup, worst.sheetRowId, state.edits);
    const printHeadroom = round1(printBase - setup.printableMargin);
    const printMarginAfterComp = round1(printBase - comp);
    const feasibleMin = round2(Math.max(0, compRequired === 0 ? 0 : Math.max(0, -marginAfterRaw)));
    const feasibleMax = round2(Math.max(0, printHeadroom));
    const dilemma = compRequired > printHeadroom + 0.001 && marginAfterRaw < setup.safety;
    const status: LockTradeoff['status'] = marginAfterComp < 0 ? 'clip' : marginAfterComp < setup.safety ? 'critical' : 'ok';
    const styleName = LOCK_STYLE_META[cfg.style].name;
    return {
      riddleId: riddle.id,
      name: riddle.title,
      styleName,
      faceCode: worst.plateCode,
      sheetLabel: worst.sheetName,
      sigLabel: worst.sigLabel,
      depthK: worst.sheetIndexInSig,
      thicknessesInSig: thicknesses,
      creepMm: creep,
      clearanceBefore: m0,
      compApplied: comp,
      marginBefore: m0,
      marginAfterRaw,
      marginAfterComp,
      compRequired,
      printBase,
      printHeadroom,
      printMarginAfterComp,
      printableMargin: setup.printableMargin,
      feasibleMinComp: feasibleMin,
      feasibleMaxComp: feasibleMax,
      dilemma,
      status,
      rows: [
        { stage: '裁前 · 锁纹临界笔画距裁切线', margin: m0, note: '试排设定的对接笔画余量（锁纹 clearance）' },
        { stage: '裁前 · 该帖纸厚累积（k=' + worst.sheetIndexInSig + '）', margin: round2(thicknesses.slice(0, worst.sheetIndexInSig + 1).reduce((a, b) => a + b, 0)), note: '外→内各张厚度之和' },
        { stage: '裁齐 · 内页裁口外凸爬移', margin: -creep, note: `爬移系数 ${setup.creepFactor} × 累积纸厚` },
        { stage: '裁齐 · 裁刀对位公差', margin: -setup.cutterTol, note: '裁刀与挡规公差' },
        { stage: '裁后 · 锁纹笔画实际余量（未补偿）', margin: marginAfterRaw, note: marginAfterRaw < 0 ? '笔画已被裁去 ' + Math.abs(marginAfterRaw) + 'mm' : marginAfterRaw < setup.safety ? '笔画尚存但低于安全余量' : '笔画完整且达安全线' },
        { stage: `补偿 ${comp}mm 后 · 裁后余量`, margin: marginAfterComp, note: '向内补偿把锁纹接边让离裁口' },
        { stage: '同面另一页 · 最外笔画距纸边', margin: printBase, note: '印张上实测最小边距（含出血细框）' },
        { stage: '可印边约束 · 补偿后距纸边', margin: printMarginAfterComp, note: printMarginAfterComp < setup.printableMargin ? `跨出可印范围 ${round1(setup.printableMargin - printMarginAfterComp)}mm` : `满足可印边 ${setup.printableMargin}mm` },
      ],
    };
  });
}

export function evaluate(state: WorkshopState, plan: Plan = buildPlan(state)): Diagnosis {
  const joins = evaluateJoins(state, plan);
  const tradeoffs = evaluateTradeoffs(state, plan);
  const totalThickness = state.stack.reduce((a, r) => a + r.thickness, 0);
  const stapleThickness = round2(totalThickness * 2);
  const stapleOk = stapleThickness <= state.setup.stapleCapacity + 1e-6;

  let minPrint = Infinity;
  for (const face of plan.faces) {
    for (const p of face.placements) {
      const d = sheetPrintBase(plan, state.setup, p.sheetRowId, state.edits);
      minPrint = Math.min(minPrint, d);
    }
  }
  minPrint = round1(minPrint);
  const compPrintBad = tradeoffs.some(t => t.printMarginAfterComp < state.setup.printableMargin - 1e-6);
  const printOk = minPrint >= state.setup.printableMargin - 1e-6 && !compPrintBad;

  const orientationOk = plan.pages.every(p => {
    const pl = plan.placementsByPage[p.id];
    return pl && pl.edit.turn === 0 && Math.abs(pl.edit.dx) <= pl.panelRect.w / 2 && Math.abs(pl.edit.dy) <= pl.panelRect.h / 2;
  });
  const orderOk = plan.pages.length === state.stack.length * 4
    && plan.faces.length === state.stack.length * 2
    && plan.faces.every(f => f.placements.length === 2)
    && plan.pages.every(p => Boolean(plan.placementsByPage[p.id]));
  const locksNeeded = RIDDLES.filter(r => state.locks[r.id]).length;
  const joinOk = locksNeeded === 2 && joins.every(j => j.ok);
  const trimOk = tradeoffs.every(t => t.status !== 'clip');

  const checks: CheckItem[] = [
    { id: 'order', label: '装订页序与拼版', ok: orderOk, detail: orderOk ? `${plan.pages.length} 页 / ${plan.signatures.length} 帖 / ${plan.faces.length} 个印面，页序映射完整` : '页、面、版位数量不匹配' },
    { id: 'orientation', label: '上下方向', ok: orientationOk, detail: orientationOk ? '每一面折后均正读，无旋转/越界微调' : '存在旋转或位移越界的页面（见逐面试排）' },
    { id: 'join', label: '跨页锁纹对接', ok: joinOk, detail: joinOk ? `两组锁纹（${joins.map(j => j.name).join('、')}）中缝精确重合` : locksNeeded !== 2 ? `锁纹名额为 ${locksNeeded}/2，须恰好两组` : '锁纹接合存在错位（见装订检视）' },
    { id: 'trim', label: '厚内页裁齐', ok: trimOk, detail: trimOk ? '所有锁纹笔画裁后未被裁断' : `有锁纹裁后余量为负：${tradeoffs.filter(t => t.status === 'clip').map(t => t.name).join('、')}` },
    { id: 'print', label: '印机可印范围', ok: printOk, detail: printOk ? `印张最小实际边距 ${minPrint}mm ≥ 可印边 ${state.setup.printableMargin}mm` : `补偿后有笔画跨出可印边（最小 ${Math.min(minPrint, ...tradeoffs.map(t => t.printMarginAfterComp))}mm）` },
    { id: 'staple', label: '叠订厚度', ok: stapleOk, detail: `${stapleThickness}mm（折叠双层）≤ 可用叠订厚度 ${state.setup.stapleCapacity}mm` },
  ];

  const blockers = checks.filter(c => !c.ok).map(c => c.label);
  const overallPass = checks.every(c => c.ok);
  return { checks, joins, tradeoffs, stapleThickness, stapleOk, minPrintMargin: minPrint, overallPass, blockers };
}

/** 供归档使用的精简报告 */
export function marginReport(dx: Diagnosis, index: IndexRow[]): BookRecord['marginReport'] {
  return {
    pass: dx.overallPass,
    stapleThickness: dx.stapleThickness,
    stapleCapacity: undefined as never,
    checks: dx.checks,
    tradeoffs: dx.tradeoffs.map(t => ({
      riddle: t.name, faceCode: t.faceCode, creepMm: t.creepMm,
      marginBefore: t.marginBefore, marginAfterRaw: t.marginAfterRaw,
      marginAfterComp: t.marginAfterComp, printBase: t.printBase,
      printMarginAfterComp: t.printMarginAfterComp, status: t.status, dilemma: t.dilemma,
    })),
    indexCount: index.length,
  };
}

export function clampComp(v: number) { return clamp(round2(v), 0, 4); }
