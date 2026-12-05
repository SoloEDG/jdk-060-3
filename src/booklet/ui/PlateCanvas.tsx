import { ART_H, ART_W } from '../model/art';
import { STOCK_BY_ID } from '../model/content';
import { TURN_DEG } from '../model/geometry';
import type { PlateFace, Plan, PressSetup, WorkshopState } from '../model/types';
import { PageArt } from './PageArt';

type Props = {
  face: PlateFace;
  plan: Plan;
  state: WorkshopState;
  setup: PressSetup;
  selectedPageId: string | null;
  onSelectPage: (pageId: string) => void;
  mirrorInner: boolean;
  svgRef?: (el: SVGSVGElement | null) => void;
};

export function PlateCanvas({ face, plan, state, setup, selectedPageId, onSelectPage, mirrorInner, svgRef }: Props) {
  const W = setup.sheetW;
  const H = setup.sheetH;
  const pm = setup.printableMargin;
  const ct = setup.trimInset;
  const foldX = setup.foldX;
  const row = state.stack.find(r => r.id === face.sheetRowId);
  const tone = row ? STOCK_BY_ID[row.stockId]?.tone ?? '#efe6d0' : '#efe6d0';

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="plate-svg"
      xmlns="http://www.w3.org/2000/svg"
      data-face-svg={face.id}
      role="img"
      aria-label={`印面 ${face.plateCode}：${face.label}`}
      style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
    >
      {/* 印张纸面 */}
      <rect x={0} y={0} width={W} height={H} fill={tone} stroke="#6b563c" strokeWidth={1.2} />
      {/* 可印边（印机硬不可印带） */}
      <rect x={pm} y={pm} width={W - pm * 2} height={H - pm * 2} fill="none" stroke="#274d6a" strokeWidth={1} strokeDasharray="7 4" />
      {/* 裁切线 */}
      <rect x={ct} y={ct} width={W - ct * 2} height={H - ct * 2} fill="none" stroke="#9c2e20" strokeWidth={1.6} />
      {[[ct, ct], [W - ct, ct], [ct, H - ct], [W - ct, H - ct]].map(([x, y], i) => (
        <g key={i} stroke="#9c2e20" strokeWidth={1.4}>
          <line x1={x - 7} y1={y} x2={x + 7} y2={y} />
          <line x1={x} y1={y - 7} x2={x} y2={y + 7} />
        </g>
      ))}
      {/* 折线 */}
      <line x1={foldX} y1={ct - 6} x2={foldX} y2={H - ct + 6} stroke="#3f6b46" strokeWidth={1.8} strokeDasharray="10 4 2 4" />
      {/* 面板与页面 */}
      {face.placements.map(p => {
        const page = plan.pages.find(pg => pg.id === p.pageId);
        if (!page) return null;
        const r = p.panelRect;
        const scale = Math.min(r.w / ART_W, r.h / ART_H);
        const boxW = ART_W * scale;
        const boxH = ART_H * scale;
        const cx = r.x + r.w / 2 + p.edit.dx;
        const cy = r.y + r.h / 2 + p.edit.dy;
        const deg = TURN_DEG[p.effectivePlateTurn];
        const mirror = mirrorInner && face.face === 'inner' ? -1 : 1;
        const selected = selectedPageId === p.pageId;
        const lock = state.locks[page.riddleId ?? ''] ?? null;
        return (
          <g
            key={p.pageId}
            className="plate-page"
            onClick={() => onSelectPage(p.pageId)}
            role="button"
            aria-label={`版位 ${p.plateCode} ${p.panelLabel}：第 ${page.no} 页 ${page.title}`}
            style={{ cursor: 'pointer' }}
          >
            <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#fffaf0" fillOpacity={0.35} stroke={selected ? '#e5be7a' : '#8b6d50'} strokeWidth={selected ? 2.4 : 1} strokeDasharray={selected ? undefined : '4 3'} />
            <g transform={`translate(${cx} ${cy}) rotate(${deg}) scale(${mirror} 1) translate(${-boxW / 2} ${-boxH / 2})`}>
              <svg x={0} y={0} width={boxW} height={boxH} viewBox={`0 0 ${ART_W} ${ART_H}`} overflow="hidden">
                <PageArt page={page} lock={lock} tone="#f8efd9" />
              </svg>
            </g>
            <g pointerEvents="none">
              <rect x={r.x + 2} y={r.y + 2} width={Math.min(158, r.w - 4)} height={17} fill={selected ? '#92382a' : '#32261d'} opacity={0.92} rx={2} />
              <text x={r.x + 7} y={r.y + 14} fontSize={9.5} fill="#f5e9cf" fontFamily="monospace">
                {p.plateCode}·{p.panel === 'L' ? '左' : '右'}版 → P{String(page.no).padStart(2, '0')} {page.title.length > 8 ? page.title.slice(0, 8) : page.title}
              </text>
              {p.edit.turn !== 0 && (
                <g>
                  <rect x={r.x + r.w - 46} y={r.y + 2} width={44} height={17} fill="#9c2e20" rx={2} />
                  <text x={r.x + r.w - 24} y={r.y + 14} textAnchor="middle" fontSize={9.5} fill="#fff" fontFamily="monospace">转{p.edit.turn * 90}°</text>
                </g>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}
