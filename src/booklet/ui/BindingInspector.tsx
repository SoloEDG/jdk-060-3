import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, ChevronLeft, ChevronRight, ScanSearch, BadgeCheck, XCircle, BookOpenCheck, LockKeyhole } from 'lucide-react';
import { LOCK_STYLE_META, STOCK_BY_ID } from '../model/content';
import type { Diagnosis, JoinCheck, Plan, WorkshopState } from '../model/types';
import type { Action } from '../../app/session';
import { PageArt } from './PageArt';
import { LockFull } from './LockMotif';

type ViewItem =
  | { kind: 'cover'; pageNo: number }
  | { kind: 'spread'; leftNo: number; rightNo: number; riddleId?: string }
  | { kind: 'back'; pageNo: number };

export function buildViewItems(plan: Plan): ViewItem[] {
  const n = plan.pages.length;
  const items: ViewItem[] = [{ kind: 'cover', pageNo: 1 }];
  for (let k = 1; 2 * k + 1 <= n; k += 1) {
    const left = plan.pages[2 * k - 1]; // 页号 2k 的下标
    const right = plan.pages[2 * k]; // 页号 2k+1
    items.push({ kind: 'spread', leftNo: 2 * k, rightNo: 2 * k + 1, riddleId: left?.riddleId ?? right?.riddleId });
  }
  items.push({ kind: 'back', pageNo: n });
  return items;
}

export function toneForPage(state: WorkshopState, plan: Plan, pageId: string) {
  const p = plan.placementsByPage[pageId];
  const row = p ? state.stack.find(r => r.id === p.sheetRowId) : undefined;
  return row ? STOCK_BY_ID[row.stockId]?.tone ?? '#f8efd9' : '#f8efd9';
}

function LockJoinCard({ join, state }: { join: JoinCheck; state: WorkshopState }) {
  const cfg = state.locks[join.riddleId];
  if (!cfg) return null;
  return (
    <div className={'lock-join-card ' + (join.ok ? 'ok' : 'bad')}>
      <div className="lock-join-visual">
        <LockFull style={cfg.style} width={86} height={150} />
        <div className="join-measures">
          <p>接合间隙 <b>{join.ok ? '0.00' : '—'}mm</b></p>
          <p>中缝错位 <b>{join.ok ? '0.00' : '>90'}mm</b></p>
          <p>对接线 <b>同一中缝函数</b></p>
        </div>
      </div>
      <div className="lock-join-text">
        <h4><LockKeyhole size={15} /> {join.name} · {LOCK_STYLE_META[cfg.style].name}</h4>
        <p>{join.reason}</p>
        {join.ok
          ? <span className="verdict ok"><BadgeCheck size={15} /> 展开后精确对接</span>
          : <span className="verdict bad"><XCircle size={15} /> 接合失败，回逐面试排校正方向</span>}
      </div>
    </div>
  );
}

export function BindingInspector({ state, dispatch, plan, diagnosis }: {
  state: WorkshopState; dispatch: React.Dispatch<Action>; plan: Plan; diagnosis: Diagnosis;
}) {
  const items = useMemo(() => buildViewItems(plan), [plan]);
  const [itemIdx, setItemIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [zoomLock, setZoomLock] = useState(false);
  const timer = useRef<number | null>(null);
  const item = items[Math.min(itemIdx, items.length - 1)];

  useEffect(() => { setItemIdx(0); setPlaying(false); }, [plan]);

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setInterval(() => {
      setItemIdx(i => {
        if (i >= items.length - 1) {
          setPlaying(false);
          dispatch({ type: 'inspected', value: true });
          return i;
        }
        return i + 1;
      });
    }, 1150);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [playing, items.length, dispatch]);

  const pageById = (no: number) => plan.pages.find(p => p.no === no);
  const currentRiddle = item.kind === 'spread' ? item.riddleId : undefined;
  const currentLocked = currentRiddle ? Boolean(state.locks[currentRiddle]) : false;

  function goTo(idx: number) {
    const next = Math.max(0, Math.min(items.length - 1, idx));
    setItemIdx(next);
    // 手动翻到末页（封底）同样记为试装完成
    if (next >= items.length - 1) dispatch({ type: 'inspected', value: true });
  }

  function jumpToPage(no: number) {
    if (no === 1) goTo(0);
    else if (no === plan.pages.length) goTo(items.length - 1);
    else {
      const k = Math.floor(no / 2);
      const idx = items.findIndex(it => it.kind === 'spread' && (it.leftNo === 2 * k || it.rightNo === 2 * k + 1 || it.leftNo === no || it.rightNo === no));
      if (idx >= 0) goTo(idx);
    }
  }

  const assemblyChecks = diagnosis.checks.filter(c => ['order', 'orientation', 'join'].includes(c.id));

  return (
    <div className="bind-stage">
      {/* 真实页序条 */}
      <section className="panel order-strip-panel">
        <div className="panel-head">
          <h2><BookOpenCheck size={18} /> 装订本真实页序（点击页码可翻到该处）</h2>
          <span>共 {plan.pages.length} 页 · {items.length} 个翻阅面 · 缩略图即真实页面</span>
        </div>
        <div className="order-strip">
          {plan.pages.map(p => {
            const pl = plan.placementsByPage[p.id];
            const active =
              (item.kind === 'cover' && p.no === 1) ||
              (item.kind === 'back' && p.no === plan.pages.length) ||
              (item.kind === 'spread' && (p.no === item.leftNo || p.no === item.rightNo));
            const badDir = pl && pl.edit.turn !== 0;
            return (
              <button
                key={p.id} type="button"
                className={'order-thumb' + (active ? ' active' : '') + (badDir ? ' bad-dir' : '')}
                onClick={() => jumpToPage(p.no)}
                title={`P${String(p.no).padStart(2, '0')} ${p.title}｜${pl?.plateCode} ${pl?.plateLabel ?? ''}`}
                aria-label={`第 ${p.no} 页 ${p.title}`}
              >
                <span className="thumb-art"><PageArt page={p} lock={state.locks[p.riddleId ?? ''] ?? null} tone={toneForPage(state, plan, p.id)} /></span>
                <span className="thumb-no">P{String(p.no).padStart(2, '0')}</span>
                <span className="thumb-plate">{pl?.plateCode ?? '—'}{badDir ? ' · 向错' : ''}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="stage-grid bind-grid">
        <section className="panel book-panel">
          <div className="panel-head">
            <h2>试装翻页 · 折订本</h2>
            <span>与正式机关共用当前装订结果（同一 plan）</span>
          </div>
          <div className="book-toolbar">
            <button type="button" className="btn small" onClick={() => goTo(itemIdx - 1)} disabled={itemIdx === 0}><ChevronLeft size={16} /> 前一面</button>
            <button type="button" className={'btn small primary' + (playing ? ' playing' : '')} onClick={() => {
              if (playing) setPlaying(false);
              else { if (itemIdx >= items.length - 1) setItemIdx(0); setPlaying(true); }
            }}>
              {playing ? <Pause size={15} /> : <Play size={15} />} {playing ? '暂停试装' : state.inspected ? '再跑一遍翻页' : '自动试装翻页'}
            </button>
            <button type="button" className="btn small" onClick={() => goTo(itemIdx + 1)} disabled={itemIdx === items.length - 1}>后一面 <ChevronRight size={16} /></button>
            <button type="button" className={'btn small' + (zoomLock ? ' active' : '')} onClick={() => setZoomLock(z => !z)}><ScanSearch size={15} /> 锁纹接合放大</button>
            <span className="book-pos">{itemIdx + 1} / {items.length}</span>
          </div>

          <div className="book-stage" key={itemIdx}>
            {item.kind === 'cover' && (
              <div className="book-single cover-view">
                <div className="book-page"><PageArt page={pageById(1)!} tone={toneForPage(state, plan, 'p01')} /></div>
                <div className="book-caption">封面 · P01（版位 {plan.placementsByPage['p01']?.plateCode}）</div>
              </div>
            )}
            {item.kind === 'back' && (
              <div className="book-single back-view">
                <div className="book-page"><PageArt page={pageById(plan.pages.length)!} tone={toneForPage(state, plan, pageById(plan.pages.length)!.id)} /></div>
                <div className="book-caption">封底 · P{String(plan.pages.length).padStart(2, '0')}（版位 {plan.placementsByPage[plan.pages[plan.pages.length - 1].id]?.plateCode}）</div>
              </div>
            )}
            {item.kind === 'spread' && (
              <div className={'book-spread' + (currentLocked ? ' has-lock' : '')}>
                <div className="book-page left-page">
                  <PageArt page={pageById(item.leftNo)!} lock={state.locks[pageById(item.leftNo)!.riddleId ?? ''] ?? null} tone={toneForPage(state, plan, pageById(item.leftNo)!.id)} />
                </div>
                <div className="book-gutter" aria-hidden="true"><span /></div>
                <div className="book-page right-page">
                  <PageArt page={pageById(item.rightNo)!} lock={state.locks[pageById(item.rightNo)!.riddleId ?? ''] ?? null} tone={toneForPage(state, plan, pageById(item.rightNo)!.id)} />
                </div>
                {currentLocked && <div className="lock-seam-hint">◈ 跨页锁纹中缝 · 展开对接处</div>}
              </div>
            )}
          </div>

          {zoomLock && (
            <div className="lock-zoom-layer">
              <h3>锁纹接合放大（按当前版位方向实时计算）</h3>
              <div className="lock-zoom-grid">
                {diagnosis.joins.map(j => <LockJoinCard key={j.riddleId} join={j} state={state} />)}
                {diagnosis.joins.length === 0 && <p className="note">当前没有加装锁纹的谜组（需要恰好两组）。</p>}
              </div>
            </div>
          )}
        </section>

        <aside className="column bind-side">
          <section className="panel">
            <div className="panel-head"><h2>装订三验</h2><span>页序 · 方向 · 锁纹</span></div>
            <ul className="check-list">
              {assemblyChecks.map(c => (
                <li key={c.id} className={c.ok ? 'pass' : 'fail'}>
                  {c.ok ? <BadgeCheck size={18} /> : <XCircle size={18} />}
                  <div><strong>{c.label}</strong><span>{c.detail}</span></div>
                </li>
              ))}
            </ul>
            <div className={'inspect-receipt ' + (state.inspected ? 'passed' : '')} role="status">
              {state.inspected
                ? <><BadgeCheck size={18} /><div><strong>试装翻页已跑完</strong><span>页序、上下方向与锁纹接合已逐面过目；此结果即正式机关所用装订。</span></div></>
                : <><ScanSearch size={18} /><div><strong>尚未完成试装</strong><span>点「自动试装翻页」逐面翻阅，或手动翻到末页后即记为试装通过。</span></div></>}
            </div>
            <button type="button" className="btn primary wide" onClick={() => dispatch({ type: 'stage', stage: 'trade' })}>
              查看裁齐取舍与边距 →
            </button>
          </section>

          <section className="panel">
            <div className="panel-head"><h2><LockKeyhole size={17} /> 两组锁纹接合</h2></div>
            <div className="lock-join-list">
              {diagnosis.joins.map(j => <LockJoinCard key={j.riddleId} join={j} state={state} />)}
              {diagnosis.joins.length === 0 && <p className="note">请先在「谜面与锁纹」中为两组谜句加锁。</p>}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
