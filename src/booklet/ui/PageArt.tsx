import { ART_H, ART_W, FRAME_INSET, HAIR_INSET } from '../model/art';
import { RIDDLES, RIDDLE_BY_ID, SORT_BY_GLYPH } from '../model/content';
import type { LockConfig, LogicalPage } from '../model/types';
import { LockHalf } from './LockMotif';

const SONG = "'Songti SC','Noto Serif CJK SC','STSong','SimSun',serif";
const MONO = "'IBM Plex Mono',Consolas,monospace";
const INK = '#302219';
const RED = '#8b3527';
const MUTED = '#6e5e4d';

export function wrapChars(text: string, max: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const ch of text) {
    line += ch;
    if (line.length >= max) { out.push(line); line = ''; }
  }
  if (line) out.push(line);
  return out;
}

function Folio({ no }: { no: number }) {
  return (
    <text x={ART_W / 2} y={ART_H - 12} textAnchor="middle" fontFamily={MONO} fontSize={9} fill={MUTED} letterSpacing={2}>
      {String(no).padStart(2, '0')}
    </text>
  );
}

function Frame({ tone }: { tone: string }) {
  return (
    <g>
      <rect x={0} y={0} width={ART_W} height={ART_H} fill={tone} />
      <rect x={HAIR_INSET} y={HAIR_INSET} width={ART_W - HAIR_INSET * 2} height={ART_H - HAIR_INSET * 2} fill="none" stroke="#c9b489" strokeWidth={0.6} />
      <rect x={FRAME_INSET} y={FRAME_INSET} width={ART_W - FRAME_INSET * 2} height={ART_H - FRAME_INSET * 2} fill="none" stroke="#8b6d50" strokeWidth={1.3} />
      <rect x={FRAME_INSET + 2.4} y={FRAME_INSET + 2.4} width={ART_W - (FRAME_INSET + 2.4) * 2} height={ART_H - (FRAME_INSET + 2.4) * 2} fill="none" stroke="#b4a083" strokeWidth={0.5} />
    </g>
  );
}

function Seal({ x, y, size = 40, char = '印' }: { x: number; y: number; size?: number; char?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={3} fill={RED} />
      <rect x={-size / 2 + 3} y={-size / 2 + 3} width={size - 6} height={size - 6} rx={1.5} fill="none" stroke="#f6e7c8" strokeWidth={1.4} />
      <text x={0} y={size * 0.34} textAnchor="middle" fontFamily={SONG} fontWeight={700} fontSize={size * 0.62} fill="#f6e7c8">{char}</text>
    </g>
  );
}

function CoverPage() {
  return (
    <g>
      <text x={ART_W / 2} y={30} textAnchor="middle" fontFamily={SONG} fontSize={12} fill={MUTED} letterSpacing={6}>字印局 · 折订册坊</text>
      <line x1={40} y1={42} x2={ART_W - 40} y2={42} stroke={RED} strokeWidth={1} />
      <Seal x={ART_W / 2} y={86} size={46} char="册" />
      <text x={ART_W / 2} y={146} textAnchor="middle" fontFamily={SONG} fontWeight={700} fontSize={34} fill={INK} letterSpacing={4}>机关四则</text>
      <text x={ART_W / 2} y={190} textAnchor="middle" fontFamily={SONG} fontWeight={700} fontSize={34} fill={RED} letterSpacing={4}>谜面折订册</text>
      <text x={ART_W / 2} y={222} textAnchor="middle" fontFamily={SONG} fontSize={11} fill={MUTED} letterSpacing={3}>两组跨页锁纹 · 展开精确对接</text>
      <text x={ART_W / 2} y={246} textAnchor="middle" fontFamily={MONO} fontSize={9.5} fill={MUTED} letterSpacing={1.5}>FOLD · STAPLE · REGISTER</text>
      <Folio no={1} />
    </g>
  );
}

function BackPage({ no }: { no: number }) {
  return (
    <g>
      <Seal x={ART_W / 2} y={120} size={52} char="局" />
      <text x={ART_W / 2} y={196} textAnchor="middle" fontFamily={SONG} fontWeight={700} fontSize={20} fill={INK} letterSpacing={8}>字印局</text>
      <text x={ART_W / 2} y={222} textAnchor="middle" fontFamily={SONG} fontSize={10.5} fill={MUTED}>试装翻页与正式机关 · 同一装订结果</text>
      <text x={ART_W / 2} y={240} textAnchor="middle" fontFamily={MONO} fontSize={9} fill={MUTED}>每一面均可反查版位 B-01 … B-0N</text>
      <Folio no={no} />
    </g>
  );
}

function RiddleLeft({ riddleId, lock }: { riddleId: string; lock: LockConfig | null }) {
  const r = RIDDLE_BY_ID[riddleId];
  const locked = Boolean(lock);
  const rightBound = locked ? ART_W - 34 : ART_W - 16;
  const lines = wrapChars(r.clue, locked ? 13 : 17);
  let y = 104;
  return (
    <g>
      <g transform="translate(20 24)">
        <rect x={0} y={0} width={26} height={20} fill={RED} />
        <text x={13} y={15} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill="#f8efd9">{String(r.no).padStart(2, '0')}</text>
        <text x={34} y={16} fontFamily={SONG} fontWeight={700} fontSize={19} fill={INK}>{r.title}</text>
      </g>
      <text x={20} y={60} fontFamily={SONG} fontSize={10} fill={RED} letterSpacing={1}>{r.place}</text>
      <line x1={20} y1={70} x2={rightBound} y2={70} stroke="#b4a083" strokeWidth={1} />
      <text x={20} y={90} fontFamily={SONG} fontWeight={700} fontSize={12} fill={RED} letterSpacing={4}>谜 面</text>
      {lines.map((ln, i) => (
        <text key={i} x={20} y={y + i * 17} fontFamily={SONG} fontSize={11.5} fill={INK}>{ln}</text>
      ))}
      <text x={20} y={172} fontFamily={SONG} fontWeight={700} fontSize={12} fill={RED} letterSpacing={4}>符 引</text>
      {r.symbols.map((sym, i) => {
        const ry = 188 + i * 21;
        return (
          <g key={sym}>
            <rect x={20} y={ry - 12} width={17} height={15} rx={2} fill="none" stroke="#8b6d50" strokeWidth={1} />
            <text x={28.5} y={ry} textAnchor="middle" fontFamily={SONG} fontSize={9.5} fill="#8b6d50">{['一', '二', '三', '四'][i]}</text>
            <text x={44} y={ry} fontFamily={SONG} fontSize={12} fill={INK}>{sym}</text>
          </g>
        );
      })}
      {locked && lock && (
        <LockHalf style={lock.style} side="left" x={ART_W - 30} y={86} width={30} height={113 * lock.scale} />
      )}
      <Folio no={r.no * 2} />
    </g>
  );
}

function RiddleRight({ riddleId, lock }: { riddleId: string; lock: LockConfig | null }) {
  const r = RIDDLE_BY_ID[riddleId];
  const chars = [...r.answer];
  const locked = Boolean(lock);
  const tile = locked ? 33 : 40;
  const gap = locked ? 6 : 10;
  const totalW = chars.length * tile + (chars.length - 1) * gap;
  const startX = locked ? 40 + (ART_W - 40 - 14 - totalW) / 2 : (ART_W - totalW) / 2;
  const tileY = 118;
  return (
    <g>
      <g transform="translate(20 24)">
        <rect x={0} y={0} width={26} height={20} fill={RED} />
        <text x={13} y={15} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={12} fill="#f8efd9">{String(r.no).padStart(2, '0')}</text>
        <text x={34} y={16} fontFamily={SONG} fontWeight={700} fontSize={19} fill={INK}>{r.title}</text>
      </g>
      <text x={20} y={60} fontFamily={SONG} fontSize={10} fill={RED} letterSpacing={1}>谜句 · 活字印格</text>
      <line x1={20} y1={70} x2={ART_W - 16} y2={70} stroke="#b4a083" strokeWidth={1} />
      {chars.map((ch, i) => {
        const x = startX + i * (tile + gap);
        const sort = SORT_BY_GLYPH[ch];
        return (
          <g key={i}>
            <rect x={x} y={tileY} width={tile} height={tile} rx={3} fill="url(#tileGrad)" stroke="#3c2c20" strokeWidth={1.2} />
            <rect x={x + 2.5} y={tileY + 2.5} width={tile - 5} height={tile - 5} rx={2} fill="none" stroke="#efd9b0" strokeWidth={0.7} opacity={0.6} />
            <text x={x + tile / 2} y={tileY + tile * 0.72} textAnchor="middle" fontFamily={SONG} fontWeight={700} fontSize={tile * 0.62} fill="#fae8cb">{ch}</text>
            <text x={x + tile - 3} y={tileY + tile - 3.5} textAnchor="end" fontFamily={MONO} fontSize={6.5} fill="#e0c8a9">{sort ? sort.id.slice(5) : '—'}</text>
          </g>
        );
      })}
      <text x={ART_W / 2 + (locked ? 14 : 0)} y={tileY + tile + 30} textAnchor="middle" fontFamily={SONG} fontSize={11} fill={MUTED}>
        依符引取字 · 版位顺序与纸页次序相反
      </text>
      <text x={ART_W / 2 + (locked ? 14 : 0)} y={tileY + tile + 50} textAnchor="middle" fontFamily={SONG} fontSize={11} fill={RED}>
        四字诀：{r.answer}
      </text>
      {locked && lock && (
        <LockHalf style={lock.style} side="right" x={0} y={86} width={30} height={113 * lock.scale} />
      )}
      <Folio no={r.no * 2 + 1} />
      <defs>
        <linearGradient id="tileGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9e8265" />
          <stop offset="55%" stopColor="#574537" />
          <stop offset="100%" stopColor="#3a2a20" />
        </linearGradient>
      </defs>
    </g>
  );
}

function CodaPage({ variant }: { variant: 'chain' | 'index' }) {
  if (variant === 'chain') {
    return (
      <g>
        <text x={ART_W / 2} y={42} textAnchor="middle" fontFamily={SONG} fontWeight={700} fontSize={20} fill={INK} letterSpacing={4}>四谜连诀</text>
        <line x1={40} y1={56} x2={ART_W - 40} y2={56} stroke={RED} strokeWidth={1} />
        {RIDDLES.map((r, i) => {
          const y = 98 + i * 42;
          return (
            <g key={r.id}>
              <text x={28} y={y} fontFamily={MONO} fontWeight={700} fontSize={13} fill={RED}>{String(r.no).padStart(2, '0')}</text>
              <text x={52} y={y} fontFamily={SONG} fontSize={14} fill={INK}>{r.title}</text>
              <text x={ART_W - 20} y={y} textAnchor="end" fontFamily={SONG} fontWeight={700} fontSize={15} fill={RED} letterSpacing={2}>{r.answer}</text>
              {i < 3 && <path d={`M ${ART_W / 2} ${y + 12} l 0 12 m -4 -4 l 4 4 l 4 -4`} stroke="#b4a083" strokeWidth={1.2} fill="none" />}
            </g>
          );
        })}
        <text x={ART_W / 2} y={252} textAnchor="middle" fontFamily={SONG} fontSize={10.5} fill={MUTED}>四句连读，即开册匣总机关</text>
        <Folio no={10} />
      </g>
    );
  }
  const rules = [
    '印张沿中线对折，两面四页',
    '页序以真实翻阅为准',
    '版位顺序与纸页相反',
    '两组锁纹跨中缝对接',
    '裁前裁后边距并行列验',
    '封册留存每面版位索引',
  ];
  return (
    <g>
      <text x={ART_W / 2} y={42} textAnchor="middle" fontFamily={SONG} fontWeight={700} fontSize={19} fill={INK} letterSpacing={3}>折订凡例 · 版位反查</text>
      <line x1={34} y1={56} x2={ART_W - 34} y2={56} stroke={RED} strokeWidth={1} />
      {rules.map((t, i) => {
        const y = 92 + i * 27;
        return (
          <g key={i}>
            <rect x={22} y={y - 11} width={7} height={7} fill={RED} />
            <text x={38} y={y - 4} fontFamily={SONG} fontSize={12} fill={INK}>{t}</text>
          </g>
        );
      })}
      <Seal x={ART_W / 2} y={246} size={32} char="印" />
      <Folio no={11} />
    </g>
  );
}

function BlankPage({ no }: { no: number }) {
  return (
    <g>
      <text x={ART_W / 2} y={ART_H / 2} textAnchor="middle" fontFamily={SONG} fontSize={15} fill="#c6b394" letterSpacing={6}>护 页</text>
      <Folio no={no} />
    </g>
  );
}

export type PageArtProps = {
  page: LogicalPage;
  lock?: LockConfig | null;
  tone?: string;
  className?: string;
};

/** 真实页面 SVG：所有检视、排版、归档与导出都以它为准 */
export function PageArt({ page, lock = null, tone = '#f8efd9', className }: PageArtProps) {
  return (
    <svg
      viewBox={`0 0 ${ART_W} ${ART_H}`}
      width="100%"
      height="100%"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      data-page-art={page.id}
      role="img"
      aria-label={`真实页面 ${page.no}：${page.title}`}
    >
      <Frame tone={tone} />
      {page.kind === 'cover' && <CoverPage />}
      {page.kind === 'back' && <BackPage no={page.no} />}
      {page.kind === 'riddle-left' && page.riddleId && <RiddleLeft riddleId={page.riddleId} lock={lock} />}
      {page.kind === 'riddle-right' && page.riddleId && <RiddleRight riddleId={page.riddleId} lock={lock} />}
      {page.kind === 'coda' && <CodaPage variant={page.no === 10 ? 'chain' : 'index'} />}
      {page.kind === 'blank' && <BlankPage no={page.no} />}
    </svg>
  );
}
