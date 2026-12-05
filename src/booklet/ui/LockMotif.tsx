import { LOCK_H, LOCK_HALF_W, LOCK_STYLE_COLOR } from '../model/art';
import type { LockStyleId } from '../model/types';

type GlyphProps = { style: LockStyleId };

/** 完整锁纹（居中坐标：x=0 即跨页中缝，y 0..LOCK_H） */
export function LockGlyph({ style }: GlyphProps) {
  const c = LOCK_STYLE_COLOR[style];
  if (style === 'bronze') {
    return (
      <g>
        {/* 锁梁 */}
        <path d="M -15 60 L -15 36 A 15 15 0 0 1 15 36 L 15 60" fill="none" stroke={c.deep} strokeWidth={8} strokeLinecap="round" />
        <path d="M -15 60 L -15 36 A 15 15 0 0 1 15 36 L 15 60" fill="none" stroke={c.accent} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        {/* 锁身 */}
        <rect x={-31} y={56} width={62} height={92} rx={11} fill={c.main} stroke={c.deep} strokeWidth={3.5} />
        <rect x={-23} y={66} width={46} height={72} rx={7} fill={c.accent} opacity={0.28} />
        {/* 钥匙孔（跨中缝） */}
        <circle cx={0} cy={94} r={7.5} fill={c.deep} />
        <rect x={-3.6} y={94} width={7.2} height={24} rx={3} fill={c.deep} />
        {/* 中缝相衔榫齿 */}
        {[72, 106, 132].map((y, i) => (
          <g key={y}>
            <rect x={-6} y={y - 4.5} width={12} height={9} rx={1.5} fill={i % 2 ? c.accent : c.deep} stroke={c.deep} strokeWidth={1.4} />
            <line x1={0} y1={y - 4.5} x2={0} y2={y + 4.5} stroke="#f8efd9" strokeWidth={1.1} strokeDasharray="2 1.6" />
          </g>
        ))}
        {/* 铆钉 */}
        {[[-22, 70], [22, 70], [-22, 134], [22, 134]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill={c.deep} />
        ))}
      </g>
    );
  }
  if (style === 'mortise') {
    return (
      <g>
        {/* 外框 */}
        <rect x={-35} y={26} width={70} height={118} rx={5} fill="none" stroke={c.deep} strokeWidth={7} />
        <rect x={-30} y={31} width={60} height={108} rx={3} fill={c.main} opacity={0.16} />
        {/* 贯穿榫 */}
        <rect x={-9} y={26} width={18} height={118} fill={c.main} stroke={c.deep} strokeWidth={2.5} />
        {/* 横向卯梁 */}
        <rect x={-35} y={66} width={70} height={17} fill={c.main} stroke={c.deep} strokeWidth={2.5} />
        <rect x={-35} y={104} width={70} height={15} fill={c.accent} opacity={0.85} stroke={c.deep} strokeWidth={2.5} />
        {/* 中缝咬合齿 */}
        {[48, 88, 126].map((y, i) => (
          <g key={y}>
            <path d={`M 0 ${y - 7} L ${i % 2 ? 9 : -9} ${y - 7} L ${i % 2 ? 9 : -9} ${y + 7} L 0 ${y + 7} Z`} fill={c.accent} stroke={c.deep} strokeWidth={1.6} />
            <line x1={0} y1={y - 7} x2={0} y2={y + 7} stroke="#f8efd9" strokeWidth={1.1} strokeDasharray="2 1.6" />
          </g>
        ))}
        {/* 木纹 */}
        {[40, 56, 96, 136].map(y => (
          <path key={y} d={`M -28 ${y} q 14 -4 28 0 t 28 0`} fill="none" stroke={c.deep} strokeWidth={1} opacity={0.4} />
        ))}
      </g>
    );
  }
  // chain 锁子纹：沿中缝连环相扣
  const links = [16, 40, 64, 88, 112, 136];
  return (
    <g>
      {links.map((y, i) => (
        <g key={y}>
          <ellipse cx={0} cy={y} rx={12} ry={10} fill="none" stroke={c.deep} strokeWidth={5.5} />
          <ellipse cx={0} cy={y} rx={12} ry={10} fill="none" stroke={c.accent} strokeWidth={2} opacity={0.8} />
          {i % 2 === 0 && <>
            <ellipse cx={-24} cy={y + 12} rx={9} ry={8} fill="none" stroke={c.main} strokeWidth={4.5} />
            <ellipse cx={24} cy={y + 12} rx={9} ry={8} fill="none" stroke={c.main} strokeWidth={4.5} />
          </>}
        </g>
      ))}
      <line x1={0} y1={6} x2={0} y2={152} stroke="#f8efd9" strokeWidth={1.2} strokeDasharray="3 2.5" />
    </g>
  );
}

/** 单半幅锁纹，嵌入页面 gutter 一侧；side=left 时中缝在右缘，side=right 时在左缘 */
export function LockHalf({ style, side, x, y, width = LOCK_HALF_W, height = LOCK_H, opacity = 1 }: {
  style: LockStyleId; side: 'left' | 'right'; x: number; y: number; width?: number; height?: number; opacity?: number;
}) {
  const vb = side === 'left' ? `-${LOCK_HALF_W} 0 ${LOCK_HALF_W} ${LOCK_H}` : `0 0 ${LOCK_HALF_W} ${LOCK_H}`;
  return (
    <svg x={x} y={y} width={width} height={height} viewBox={vb} overflow="hidden" opacity={opacity} aria-hidden="true">
      <LockGlyph style={style} />
    </svg>
  );
}

/** 完整对接锁纹（试装接合放大图 / 归档缩略） */
export function LockFull({ style, width = 84, height = LOCK_H, seam = true }: {
  style: LockStyleId; width?: number; height?: number; seam?: boolean;
}) {
  return (
    <svg width={width} height={height} viewBox={`-${LOCK_HALF_W} 0 ${LOCK_HALF_W * 2} ${LOCK_H}`} role="img" aria-label="跨页锁纹完整对接">
      <LockGlyph style={style} />
      {seam && <line x1={0} y1={4} x2={0} y2={LOCK_H - 4} stroke="#8b3527" strokeWidth={1.4} strokeDasharray="5 3" />}
    </svg>
  );
}
