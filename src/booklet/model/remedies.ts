import { STOCK_BY_ID } from './content';
import { evaluate } from './diagnose';
import { buildPlan } from './impose';
import type { WorkshopState } from './types';

export type RemedyFamily = '换纸' | '重分帖' | '重排';

export type RemedyDef = {
  id: string;
  family: RemedyFamily;
  title: string;
  desc: string;
  effect: string;
};

export const REMEDIES: readonly RemedyDef[] = [
  {
    id: 'paper-thick-replace',
    family: '换纸',
    title: '厚内页换薄纸（250g 厚宣卡 → 80g 道林）',
    desc: '保留纸行与帖序，只把最厚的内页印张换成 0.10mm 道林纸；累积爬移随纸厚下降，锁纹笔画不再被裁。',
    effect: '厚行 0.34mm → 0.10mm，裁后余量立即回升',
  },
  {
    id: 'paper-all-thin',
    family: '换纸',
    title: '整叠统一换 60g 宣纸（0.08mm）',
    desc: '一叠不同厚度的纸全部换成最薄宣纸，叠订厚度与爬移同时最小；适合锁纹要求极高的试装册。',
    effect: '全叠 ≤0.10mm，订厚与爬移大幅下降',
  },
  {
    id: 'sig-split2',
    family: '重分帖',
    title: '三纸一帖 → 两帖（外两张一帖，厚页单独成帖）',
    desc: '把厚内页拆到独立帖中，锁纹所在的中心跨页改由薄/中纸帖承载；每帖嵌套层数减少，爬移按帖内累积重算。',
    effect: '锁纹半幅最深 k=2 → k=0/1，爬移显著减小',
  },
  {
    id: 'sig-split3',
    family: '重分帖',
    title: '一纸一帖（每张印张独立成帖）',
    desc: '彻底取消多纸嵌套，每张折成一个四页帖；任何锁纹都落在单张折页的中缝上，无层间爬移。',
    effect: '帖内累积纸厚仅自身，爬移最小',
  },
  {
    id: 'layout-clearance',
    family: '重排',
    title: '锁纹重排：对接笔画内移，安全余量加到 2.2mm',
    desc: '不换纸、不分帖，直接在逐面版面上把两组锁纹的临界笔画向页内收 1.3mm，并略缩锁纹尺度；裁后余量回到安全线内。',
    effect: '锁纹裁前余量 0.9mm → 2.2mm',
  },
  {
    id: 'layout-trim',
    family: '重排',
    title: '裁切线内缩 5mm → 9mm 并重新拼版',
    desc: '把裁切线向纸内移动 4mm（增加裁边浪费），所有版面与可印边之间的实际边距同步增加；为向内补偿腾出可印范围。',
    effect: '最外笔画距纸边 +4mm，可印窗口打开',
  },
];

const POS_LABEL = ['外层', '中层', '内层', '第四层', '第五层', '第六层'];

export function applyRemedy(state: WorkshopState, remedyId: string): WorkshopState {
  const next: WorkshopState = structuredClone(state);

  if (remedyId === 'paper-thick-replace') {
    // 最厚的纸行即问题厚内页
    let target = next.stack[0];
    for (const row of next.stack) if (row.thickness >= target.thickness) target = row;
    const stock = STOCK_BY_ID['dao80'];
    target.stockId = stock.id;
    target.thickness = stock.thickness;
    const idx = next.stack.indexOf(target);
    target.name = `${POS_LABEL[idx] ?? `第${idx + 1}层`}印张 · 道林 80g（换纸）`;
  } else if (remedyId === 'paper-all-thin') {
    next.stack = next.stack.map((row, i) => {
      const stock = STOCK_BY_ID['rice60'];
      return {
        ...row,
        stockId: stock.id,
        thickness: stock.thickness,
        name: `${POS_LABEL[i] ?? `第${i + 1}层`}印张 · 宣纸 60g（换纸）`,
      };
    });
  } else if (remedyId === 'sig-split2') {
    const ids = next.stack.map(r => r.id);
    const cut = Math.max(1, Math.ceil(ids.length / 2));
    next.sigGroups = [ids.slice(0, cut), ids.slice(cut)];
    if (next.sigGroups[1].length === 0) next.sigGroups = [ids];
  } else if (remedyId === 'sig-split3') {
    next.sigGroups = next.stack.map(r => [r.id]);
  } else if (remedyId === 'layout-clearance') {
    const plan = buildPlan(next);
    const dx = evaluate(next, plan);
    for (const t of dx.tradeoffs) {
      const cfg = next.locks[t.riddleId];
      if (cfg && t.status !== 'ok') {
        next.locks[t.riddleId] = { ...cfg, clearance: Math.max(cfg.clearance, 2.2), scale: 0.85 };
        next.comp[t.riddleId] = 0;
      }
    }
  } else if (remedyId === 'layout-trim') {
    next.setup = { ...next.setup, trimInset: Math.min(12, Math.round((next.setup.trimInset + 4) * 10) / 10) };
  }
  return next;
}

/** 方案应用后的 projected 诊断（供卡片展示「应用后」数字） */
export function projectRemedy(state: WorkshopState, remedyId: string) {
  const next = applyRemedy(state, remedyId);
  const plan = buildPlan(next);
  return { next, plan, diagnosis: evaluate(next, plan) };
}
