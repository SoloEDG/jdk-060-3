import { BookOpen, LockKeyhole, LockOpen, Check } from 'lucide-react';
import { LOCK_STYLE_META, RIDDLES } from '../model/content';
import type { LockStyleId, WorkshopState } from '../model/types';
import type { Action } from '../../app/session';
import { LockFull } from './LockMotif';

const STYLE_IDS: LockStyleId[] = ['bronze', 'mortise', 'chain'];

export function ContentPanel({ state, dispatch }: { state: WorkshopState; dispatch: React.Dispatch<Action> }) {
  const lockedCount = RIDDLES.filter(r => state.locks[r.id]).length;

  function chooseStyle(riddleId: string, style: LockStyleId) {
    const current = state.locks[riddleId];
    if (current?.style === style) {
      dispatch({ type: 'lock-set', riddleId, config: null });
      return;
    }
    if (!current && lockedCount >= 2) return; // 名额恰好两组
    dispatch({ type: 'lock-set', riddleId, config: { style, clearance: 1.6, scale: 1 } });
  }

  return (
    <div className="content-stage">
      <section className="panel content-intro">
        <div className="panel-head">
          <h2><BookOpen size={18} /> 机关四则谜面</h2>
          <span className={lockedCount === 2 ? 'quota ok' : 'quota bad'}>跨页锁纹名额 {lockedCount} / 2</span>
        </div>
        <p className="note">
          每则谜句占一个真实跨页（左页谜面、右页四字诀）。为其中 <b>两组</b> 谜句加装跨页锁纹：
          两半纹理由同一中缝函数生成，装订展开后必须精确对接。点选锁式即给该组加锁；名额满时先解除一组。
        </p>
      </section>

      <div className="riddle-grid">
        {RIDDLES.map(r => {
          const cfg = state.locks[r.id];
          return (
            <article className={'panel riddle-card' + (cfg ? ' locked' : '')} key={r.id}>
              <div className="riddle-head">
                <span className="riddle-no">{String(r.no).padStart(2, '0')}</span>
                <div>
                  <h3>{r.title}</h3>
                  <small>{r.place}</small>
                </div>
                {cfg
                  ? <span className="lock-badge"><LockKeyhole size={14} /> 跨页锁纹</span>
                  : <span className="lock-badge muted"><LockOpen size={14} /> 无锁</span>}
              </div>
              <p className="riddle-clue">{r.clue}</p>
              <ul className="riddle-symbols">
                {r.symbols.map((s, i) => <li key={s}><em>{['一', '二', '三', '四'][i]}</em>{s}</li>)}
              </ul>
              <div className="riddle-answer">
                <span>四字谜句</span>
                <strong>{r.answer}</strong>
              </div>

              <div className="lock-picker">
                <div className="lock-style-row" role="group" aria-label={`${r.title} 锁纹样式`}>
                  {STYLE_IDS.map(id => {
                    const active = cfg?.style === id;
                    const disabled = !cfg && lockedCount >= 2;
                    return (
                      <button
                        key={id} type="button"
                        className={'lock-style-btn' + (active ? ' active' : '')}
                        aria-pressed={active}
                        disabled={disabled && !active}
                        onClick={() => chooseStyle(r.id, id)}
                        title={LOCK_STYLE_META[id].desc}
                      >
                        <span className="lock-mini"><LockFull style={id} width={26} height={40} seam={false} /></span>
                        <span>{LOCK_STYLE_META[id].name}</span>
                        {active && <Check size={13} className="tick" />}
                      </button>
                    );
                  })}
                  {cfg && (
                    <button type="button" className="btn small ghost" onClick={() => dispatch({ type: 'lock-set', riddleId: r.id, config: null })}>
                      <LockOpen size={14} /> 去锁
                    </button>
                  )}
                </div>
                {cfg && (
                  <div className="lock-config">
                    <div className="lock-preview">
                      <LockFull style={cfg.style} width={74} height={138} />
                      <small>中缝对接线</small>
                    </div>
                    <div className="lock-sliders">
                      <label className="slider-row">
                        <span>裁前临界余量 <b>{cfg.clearance.toFixed(1)}mm</b></span>
                        <input
                          type="range" min={0.3} max={3} step={0.1} value={cfg.clearance}
                          onChange={e => dispatch({ type: 'lock-set', riddleId: r.id, config: { ...cfg, clearance: e.currentTarget.valueAsNumber } })}
                        />
                        <small>锁纹对接笔画距裁切线的试排余量；厚内页裁齐后按爬移重算</small>
                      </label>
                      <div className="scale-row">
                        <span>锁纹尺度</span>
                        {[0.85, 1, 1.15].map(sc => (
                          <button key={sc} type="button" className={'chip-btn tiny' + (cfg.scale === sc ? ' active' : '')}
                            onClick={() => dispatch({ type: 'lock-set', riddleId: r.id, config: { ...cfg, scale: sc } })}>
                            {sc === 0.85 ? '小' : sc === 1 ? '标准' : '大'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="panel content-actions">
        <button type="button" className="btn primary" onClick={() => dispatch({ type: 'stage', stage: 'plate' })}>
          进入试印 · 逐面排版 →
        </button>
        <button type="button" className="btn" onClick={() => dispatch({ type: 'lock-set', riddleId: 'rain', config: { style: 'bronze', clearance: 1.6, scale: 1 } })}>
          重置第一则锁（铜锁·余量 1.6）
        </button>
        <button type="button" className="btn" onClick={() => dispatch({ type: 'lock-set', riddleId: 'river', config: { style: 'mortise', clearance: 0.9, scale: 1 } })}>
          重置第三则锁（榫卯·紧排 0.9）
        </button>
      </div>
    </div>
  );
}
