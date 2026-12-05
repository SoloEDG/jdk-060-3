// 字印局 · 折订册坊 —— 领域模型（单位统一为毫米 mm）

export type Turn = 0 | 1 | 2 | 3;

export type LockStyleId = 'bronze' | 'mortise' | 'chain';

export type FaceKind = 'outer' | 'inner';
export type PanelSide = 'L' | 'R';

/** 纸样（可复用的纸张规格） */
export type Stock = {
  id: string;
  name: string;
  thickness: number; // 单张厚度 mm
  gsm: number; // 克重
  tone: string; // 纸面底色（SVG/CSS）
};

/** 纸叠中的一行 = 一张印张（折一次得四页），行序即帖内由外到内的嵌套次序 */
export type PaperRow = {
  id: string;
  stockId: string;
  name: string;
  thickness: number;
};

/** 印机与折订设置 */
export type PressSetup = {
  sheetW: number; // 印张宽（横向，垂直于折线）
  sheetH: number; // 印张高（沿折线方向）
  printableMargin: number; // 可印边 pm：印机距纸边的硬不可印带
  trimInset: number; // 裁切线距纸边内缩 ct
  foldX: number; // 折线在印张坐标系中的 x（距左纸边）
  stapleCapacity: number; // 可用叠订厚度（订书机可穿透的折叠总厚 mm）
  creepFactor: number; // 爬移系数（本坊经验公式系数）
  safety: number; // 锁纹笔画距裁口的安全余量 mm
  cutterTol: number; // 裁刀对位公差 mm
};

/** 四则谜面 */
export type Riddle = {
  id: string;
  no: number;
  title: string;
  place: string;
  clue: string;
  symbols: readonly string[];
  answer: string; // 四字谜句（亦是机关诀）
  unlock: string;
};

/** 逻辑页面（阅读顺序中的真实页面） */
export type PageKind =
  | 'cover'
  | 'riddle-left'
  | 'riddle-right'
  | 'coda'
  | 'blank'
  | 'back';

export type LogicalPage = {
  id: string; // p01 ...
  no: number; // 装订本真实页序（1 起）
  kind: PageKind;
  riddleId?: string;
  title: string;
  /** 该页在摊开跨页中位于左页还是右页（封面/封底按装订边约定） */
  spineSide: 'left' | 'right';
};

/** 用户在逐面试排中对某页版位的手动调整 */
export type PageEdit = {
  turn: Turn; // 在印面视图上顺时针旋转 90° 的次数
  dx: number; // 面板内水平微调 mm（印面坐标）
  dy: number; // 面板内垂直微调 mm
};

export type PanelRect = { x: number; y: number; w: number; h: number };

/** 一页到印张版位的反查记录 */
export type Placement = {
  pageId: string;
  pageNo: number;
  sigIndex: number; // 第几帖（0 起）
  sigLabel: string;
  sheetRowId: string; // 纸叠行 id
  sheetName: string;
  sheetIndexInSig: number; // 帖内嵌套深度 k（0 最外）
  face: FaceKind; // 印张的哪一面
  faceLabel: string; // 外面 / 内面
  faceId: string; // 版位编号，如 B-01
  panel: PanelSide; // 左/右面板
  panelLabel: string;
  plateLabel: string; // 完整版位名
  panelRect: PanelRect;
  impTurn: Turn; // 拼版 canonical 旋转（使折后正读）
  edit: PageEdit;
  effectivePlateTurn: Turn; // impTurn + 用户旋转
  plateCode: string; // 版位反查码（与所属印面一致）
};

export type PlateFace = {
  id: string; // faceId
  sigIndex: number;
  sheetRowId: string;
  sheetIndexInSig: number;
  face: FaceKind;
  label: string;
  plateCode: string; // 版位反查码
  placements: Placement[]; // 恰好两个面板
};

export type Signature = {
  index: number;
  label: string; // 帖一 / 帖二 …
  rowIds: string[];
  pages: number; // 该帖承载的逻辑页数 = 4 * 行数
};

export type Plan = {
  pages: LogicalPage[];
  faces: PlateFace[];
  placementsByPage: Record<string, Placement>;
  signatures: Signature[];
  pageW: number; // 成品页宽（由几何导出）
  pageH: number; // 成品页高
  totalSheets: number;
  totalFaces: number;
};

/** 每个谜组的锁纹配置 */
export type LockConfig = {
  style: LockStyleId;
  clearance: number; // 裁前临界笔画余量 m0（mm，试排设定）
  scale: number; // 锁纹尺度倍率
};

export type WorkshopState = {
  setup: PressSetup;
  stack: PaperRow[];
  sigGroups: string[][]; // 每帖包含的纸行 id（顺序即嵌套外→内）
  locks: Record<string, LockConfig | null>; // riddleId -> 锁纹
  comp: Record<string, number>; // 各组锁纹向内补偿量 mm
  edits: Record<string, PageEdit>; // pageId -> 调整
  stage: StageId;
  inspected: boolean; // 试装翻页校验是否跑完
  opened: boolean; // 正式机关是否已开启
  records: BookRecord[];
  activeRecordId: string | null;
  focusFaceId: string | null;
  focusPageId: string | null;
};

export type StageId = 'stock' | 'content' | 'plate' | 'bind' | 'trade' | 'archive';

export type IndexRow = {
  pageNo: number;
  pageId: string;
  pageTitle: string;
  kind: PageKind;
  riddleId?: string;
  plateCode: string;
  plateLabel: string;
  signature: string;
  sheet: string;
  face: string;
  panel: string;
  plateX: number; // 面板在印张上的坐标 mm
  plateY: number;
  plateW: number;
  plateH: number;
  foldAfterDirection: string;
  lock?: string;
  glyphSources: { tile: number; glyph: string; sortId: string; turn: number }[];
};

export type BookRecord = {
  id: string;
  createdAt: string;
  title: string;
  plan: {
    setup: PressSetup;
    stack: PaperRow[];
    sigGroups: string[][];
    locks: Record<string, LockConfig | null>;
    comp: Record<string, number>;
    edits: Record<string, PageEdit>;
  };
  pages: { id: string; no: number; title: string; svg: string }[];
  faces: { id: string; code: string; label: string; svg: string }[];
  index: IndexRow[];
  marginReport: unknown;
  passedAt: string;
  openedAt?: string;
};

/* ---------- 诊断报告类型 ---------- */

export type CheckItem = { id: string; label: string; ok: boolean; detail: string };

export type JoinCheck = {
  riddleId: string;
  name: string;
  ok: boolean;
  gapMm: number;
  offsetMm: number;
  leftPageId: string;
  rightPageId: string;
  reason: string;
};

export type MarginRow = { stage: string; margin: number; note: string };

export type LockTradeoff = {
  riddleId: string;
  name: string;
  styleName: string;
  faceCode: string;
  sheetLabel: string;
  sigLabel: string;
  depthK: number;
  thicknessesInSig: number[];
  creepMm: number;
  clearanceBefore: number;
  compApplied: number;
  marginBefore: number;
  marginAfterRaw: number;
  marginAfterComp: number;
  compRequired: number;
  printBase: number;
  printHeadroom: number;
  printMarginAfterComp: number;
  printableMargin: number;
  feasibleMinComp: number;
  feasibleMaxComp: number;
  dilemma: boolean;
  status: 'clip' | 'critical' | 'ok';
  rows: MarginRow[];
};

export type Diagnosis = {
  checks: CheckItem[];
  joins: JoinCheck[];
  tradeoffs: LockTradeoff[];
  stapleThickness: number;
  stapleOk: boolean;
  minPrintMargin: number;
  overallPass: boolean;
  blockers: string[];
};
