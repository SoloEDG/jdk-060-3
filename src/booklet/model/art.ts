import type { LockStyleId } from './types';

/** PageArt 设计坐标系（单位与 mm 等比，默认面板恰好 205×287） */
export const ART_W = 205;
export const ART_H = 287;
export const FRAME_INSET = 7; // 页面装饰框距页边（成品边）的设计余量
export const HAIR_INSET = 1.9; // 靠近裁口的出血细规线距页边（用于可印边实测）

/** 锁纹半幅设计尺寸 */
export const LOCK_HALF_W = 42;
export const LOCK_H = 158;

export const LOCK_STYLE_COLOR: Record<LockStyleId, { main: string; deep: string; accent: string }> = {
  bronze: { main: '#a8762e', deep: '#6e4a17', accent: '#d9b36a' },
  mortise: { main: '#7d4a33', deep: '#4a2a1c', accent: '#c08a5e' },
  chain: { main: '#3f5d63', deep: '#243c42', accent: '#7fa3a8' },
};

/**
 * 锁纹在「整跨页坐标」中的共同中缝锚点（x=0 为对接线）。
 * 两组半纹由同一函数生成，因此在版位正确时中缝精确重合。
 * 返回中缝上的关键对接点（设计单位），供接合校验与标注使用。
 */
export function seamAnchors(_style: LockStyleId): { y: number; tooth: number }[] {
  return [
    { y: 30, tooth: 0 },
    { y: 62, tooth: 1 },
    { y: 96, tooth: -1 },
    { y: 130, tooth: 1 },
  ];
}

/** 把设计单位换算成实际 mm（锁纹尺度 scale 与页面缩放） */
export function artUnitToMm(scale: number, pageScale: number) {
  return scale * pageScale;
}
