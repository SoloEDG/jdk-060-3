import type { PanelRect, PressSetup, Turn } from './types';

export const mm = (v: number) => `${round1(v)}mm`;
export const round1 = (v: number) => Math.round(v * 10) / 10;
export const round2 = (v: number) => Math.round(v * 100) / 100;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function asTurn(v: number): Turn {
  return ((((Math.round(v) % 4) + 4) % 4)) as Turn;
}

export const TURN_DEG: Record<Turn, number> = { 0: 0, 1: 90, 2: 180, 3: 270 };
export const TURN_LABEL: Record<Turn, string> = { 0: '正向', 1: '顺转 90°', 2: '倒置 180°', 3: '逆转 90°' };

/** 由印机设置导出的四个面板矩形与成品页尺寸 */
export function panelGeometry(setup: PressSetup) {
  const { sheetW: W, sheetH: H, trimInset: ct, foldX } = setup;
  const y = ct;
  const h = H - ct * 2;
  const left: PanelRect = { x: ct, y, w: Math.max(10, foldX - ct), h };
  const right: PanelRect = { x: foldX, y, w: Math.max(10, W - ct - foldX), h };
  const pageW = Math.min(left.w, right.w); // 成品页宽按较窄面板计（对称时相等）
  const pageH = h;
  return { left, right, pageW, pageH, trimRect: { x: ct, y: ct, w: W - ct * 2, h: H - ct * 2 }, printableRect: { x: setup.printableMargin, y: setup.printableMargin, w: W - setup.printableMargin * 2, h: H - setup.printableMargin * 2 } };
}

/** 折叠后整册在订书处的叠订厚度：每张印张对折后贡献两个叶层 */
export function foldedStackThickness(thicknesses: readonly number[]) {
  return round2(thicknesses.reduce((sum, t) => sum + t, 0) * 2);
}

/**
 * 爬移（creep）模型：
 * 同一帖内嵌套折叠时，第 k 张（0=最外）的裁口相对裁齐基准面外凸。
 * p_k = 系数 ×（帖内所有外层纸厚之和 + 自身半厚（折弯半径贡献））+ 刀差
 * 返回每张纸的裁口外凸量 mm。
 */
export function creepPerSheet(thicknessesInSig: readonly number[], factor: number, cutterTol: number) {
  const out: number[] = [];
  let outside = 0;
  thicknessesInSig.forEach((t, k) => {
    const bend = k === 0 ? t * 0.5 : t * 0.5;
    const p = factor * (outside + bend) + cutterTol * 0.35;
    out.push(round2(p));
    outside += t;
  });
  return out;
}

/** 点到矩形四边的最小距离（点在矩形内时为到最近边的正距离） */
export function distanceToRectEdges(px: number, py: number, r: PanelRect) {
  return Math.min(px - r.x, r.x + r.w - px, py - r.y, r.y + r.h - py);
}

/** 两点/两段在一维轴上的差 */
export const gap = (a: number, b: number) => round2(a - b);

/** 生成可下载文本文件 */
export function downloadText(filename: string, text: string, mime = 'application/json') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
