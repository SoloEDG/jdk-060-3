import type { LockConfig, PaperRow, PressSetup, Riddle, Stock } from './types';

/** 机关的四则谜面（继承原三扇机关，补第四则「朱印归册」） */
export const RIDDLES: readonly Riddle[] = [
  {
    id: 'rain',
    no: 1,
    title: '听雨开门',
    place: '木门机关 · 第一则',
    clue: '第一字是云里落下的水，第二字说它往哪里去；末两字是对门闩下的命令。',
    symbols: ['云下之水', '从高到低', '解闩之令', '木门'],
    answer: '雨落开门',
    unlock: '木门横闩抬起，雨气顺着檐角入堂。',
  },
  {
    id: 'moon',
    no: 2,
    title: '门后见月',
    place: '月窗机关 · 第二则',
    clue: '先写门的状态，再写视线遇见的天上来客。',
    symbols: ['初启木门', '卸下门闩', '目中所及', '夜间圆盘'],
    answer: '门开见月',
    unlock: '月窗铜轴转过，一轮清辉落在排版台上。',
  },
  {
    id: 'river',
    no: 3,
    title: '山河照影',
    place: '册匣机关 · 第三则',
    clue: '把上一间房看见的光带来。它正照着远峰和坡脚的长水。',
    symbols: ['夜间圆盘', '投下清光', '远峰', '坡脚长水'],
    answer: '月照山河',
    unlock: '册匣弹开，露出第四道朱红封缄。',
  },
  {
    id: 'seal',
    no: 4,
    title: '朱印归册',
    place: '正印机关 · 第四则',
    clue: '四则谜句已齐，最后一字是落纸的红印；印信一定，小册子便成机关总钥。',
    symbols: ['朱砂', '印面', '落纸', '册页'],
    answer: '印定册成',
    unlock: '朱印落定，四则谜面折订成册，机关全开。',
  },
];

export const RIDDLE_BY_ID: Record<string, Riddle> = Object.fromEntries(RIDDLES.map(r => [r.id, r]));

/** 可用纸样（厚度为单张实测 mm） */
export const STOCKS: readonly Stock[] = [
  { id: 'dao80', name: '道林纸 80g', thickness: 0.1, gsm: 80, tone: '#f7f1e1' },
  { id: 'shu100', name: '米黄书纸 100g', thickness: 0.12, gsm: 100, tone: '#f3e8cf' },
  { id: 'xuan250', name: '厚宣卡 250g', thickness: 0.34, gsm: 250, tone: '#ecd9b4' },
  { id: 'niu300', name: '牛皮卡 300g', thickness: 0.42, gsm: 300, tone: '#d9bd8f' },
  { id: 'rice60', name: '宣纸 60g', thickness: 0.08, gsm: 60, tone: '#fbf6e9' },
  { id: 'tong120', name: '铜版纸 120g', thickness: 0.14, gsm: 120, tone: '#f4f2ea' },
];

export const STOCK_BY_ID: Record<string, Stock> = Object.fromEntries(STOCKS.map(s => [s.id, s]));

export const SHEET_PRESETS = [
  { id: 'a3', name: 'A3 横 420×297', w: 420, h: 297 },
  { id: 'a4', name: 'A4 横 297×210', w: 297, h: 210 },
  { id: 'a2', name: 'A2 横 594×420', w: 594, h: 420 },
  { id: 'b4', name: 'B4 横 364×257', w: 364, h: 257 },
] as const;

let rowSeq = 0;
export function makeRow(stockId: string, patch: Partial<PaperRow> = {}): PaperRow {
  const stock = STOCK_BY_ID[stockId] ?? STOCKS[0];
  rowSeq += 1;
  return {
    id: `row-${Date.now().toString(36)}-${rowSeq}-${Math.random().toString(36).slice(2, 6)}`,
    stockId: stock.id,
    name: stock.name,
    thickness: stock.thickness,
    ...patch,
  };
}

/** 默认纸叠：外薄、中常、内厚 —— 厚内页正是裁齐冲突的来源 */
export function defaultStack(): PaperRow[] {
  return [
    makeRow('dao80', { name: '外层印张 · 道林 80g' }),
    makeRow('shu100', { name: '中层印张 · 米黄书纸 100g' }),
    makeRow('xuan250', { name: '内层印张 · 厚宣卡 250g' }),
  ];
}

export function defaultSetup(): PressSetup {
  return {
    sheetW: 420,
    sheetH: 297,
    printableMargin: 6, // 普通印机约 5–6mm 不可印边
    trimInset: 5, // 裁切线距纸边 5mm（较紧的裁齐）
    foldX: 210, // A3 中线
    stapleCapacity: 2.5, // 订书机可用叠订厚度 2.5mm
    creepFactor: 1.6, // 本坊爬移经验系数（累积纸厚 × 系数）
    safety: 0.8, // 锁纹笔画裁后安全余量 mm
    cutterTol: 0.25, // 裁刀对位公差 mm
  };
}

/** 两组跨页锁纹：第一则铜锁（余量充足）、第三则榫卯（紧排 0.9mm，默认触发厚内页裁齐冲突） */
export function defaultLocks(): Record<string, LockConfig | null> {
  return {
    rain: { style: 'bronze', clearance: 1.6, scale: 1 },
    moon: null,
    river: { style: 'mortise', clearance: 0.9, scale: 1 },
    seal: null,
  };
}

/** 活字字箱：四句谜的字块 + 备用字，反查索引记录 sortId */
export type TypeSort = { id: string; glyph: string };
export const TYPE_CASE: readonly TypeSort[] = [
  { id: 'sort-01', glyph: '雨' }, { id: 'sort-02', glyph: '落' }, { id: 'sort-03', glyph: '开' }, { id: 'sort-04', glyph: '门' },
  { id: 'sort-05', glyph: '见' }, { id: 'sort-06', glyph: '月' }, { id: 'sort-07', glyph: '照' }, { id: 'sort-08', glyph: '山' },
  { id: 'sort-09', glyph: '河' }, { id: 'sort-10', glyph: '印' }, { id: 'sort-11', glyph: '定' }, { id: 'sort-12', glyph: '册' },
  { id: 'sort-13', glyph: '成' }, { id: 'sort-14', glyph: '云' }, { id: 'sort-15', glyph: '水' }, { id: 'sort-16', glyph: '光' },
];

export const SORT_BY_GLYPH: Record<string, TypeSort> = Object.fromEntries(TYPE_CASE.map(s => [s.glyph, s]));

export const LOCK_STYLE_META: Record<string, { name: string; desc: string }> = {
  bronze: { name: '铜锁纹', desc: '锁梁与锁身中剖，齿口上下相衔' },
  mortise: { name: '榫卯纹', desc: '阴阳榫头沿中缝咬合，展开即合榫' },
  chain: { name: '锁子纹', desc: '连环锁甲纹跨页连续，中缝环环相扣' },
};
