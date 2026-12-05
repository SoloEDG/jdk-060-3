import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Wrench, ArrowRight, Paperclip, FolderTree, LayoutTemplate, ShieldCheck } from 'lucide-react';
import { REMEDIES, projectRemedy } from '../model/remedies';
import type { Diagnosis, LockTradeoff, WorkshopState } from '../model/types';
import type { Action } from '../../app/session';

const FAMILY_ICON = { 换纸: Paperclip, 重分帖: FolderTree, 重排: LayoutTemplate } as const;

function MarginRuler({ t }: { t: LockTradeoff }) {
  // 裁齐链标尺：定义域 [-1.2, 3.2] mm
  const d0 = -1.2, d1 = 3.2;
  const X = (v: number) => 56 + ((v - d0) / (d1 - d0)) * 470;
  const yA = 64;
  const YB = 158;
  const PX = (v: number) => 56 + (v / 12) * 470;
  return (
    <svg viewBox="0 0 560 196" className="margin-ruler" role="img" aria-label="裁前裁后边距标尺">
      {/* 裁齐行 */}
      <rect x={X(0)} y={yA - 26} width={X(d1) - X(0)} height={52} fill="#e3ead9" opacity={0.7} />
      <rect x={X(d0)} y={yA - 26} width={X(0) - X(d0)} height={52} fill="#f0d4cd" opacity={0.8} />
      <line x1={X(d0)} y1={yA} x2={X(d1)} y2={yA} stroke="#6e5e4d" strokeWidth={1} />
      <line x1={X(0)} y1={yA - 30} x2={X(0)} y2={yA + 30} stroke="#9c2e20" strokeWidth={2} />
      <text x={X(0) + 4} y={yA - 32} fontSize={10} fill="#9c2e20" fontFamily="monospace">裁切线 0</text>
      {[-1, 0, 1, 2, 3].map(v => (
        <g key={v}>
          <line x1={X(v)} y1={yA - 4} x2={X(v)} y2={yA + 4} stroke="#6e5e4d" />
          <text x={X(v)} y={yA + 16} textAnchor="middle" fontSize={9} fill="#6e5e4d" fontFamily="monospace">{v}</text>
        </g>
      ))}
      <text x={10} y={yA - 18} fontSize={11} fill="#302219" fontWeight={700}>裁齐余量</text>
      {/* 裁前 m0 */}
      <polygon points={`${X(t.marginBefore)},${yA - 12} ${X(t.marginBefore) - 7},${yA - 24} ${X(t.marginBefore) + 7},${yA - 24}`} fill="#274d6a" />
      <text x={X(t.marginBefore)} y={yA - 28} textAnchor="middle" fontSize={10} fill="#274d6a" fontFamily="monospace">裁前 {t.marginBefore.toFixed(1)}</text>
      {/* 裁后（未补偿） */}
      <circle cx={X(t.marginAfterRaw)} cy={yA} r={7} fill={t.marginAfterRaw < 0 ? '#9c2e20' : t.marginAfterRaw < 0.8 ? '#c08a2e' : '#476042'} stroke="#fff8e6" strokeWidth={1.5} />
      <text x={X(t.marginAfterRaw)} y={yA + 34} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={t.marginAfterRaw < 0 ? '#9c2e20' : '#302219'} fontFamily="monospace">
        裁后 {t.marginAfterRaw.toFixed(2)}{t.marginAfterRaw < 0 ? '（裁断）' : ''}
      </text>
      {/* 补偿后 */}
      {t.compApplied > 0 && (
        <g>
          <line x1={X(t.marginAfterRaw)} y1={yA} x2={X(t.marginAfterComp)} y2={yA} stroke="#c08a2e" strokeWidth={2.5} markerEnd="url(#arrowGold)" />
          <rect x={X(t.marginAfterComp) - 6} y={yA - 6} width={12} height={12} rx={2} fill="#c08a2e" />
          <text x={X(t.marginAfterComp)} y={yA - 12} textAnchor="middle" fontSize={10} fill="#8a6218" fontFamily="monospace">补偿后 {t.marginAfterComp.toFixed(2)}</text>
        </g>
      )}
      <defs>
        <marker id="arrowGold" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#c08a2e" />
        </marker>
      </defs>

      {/* 可印边行：定义域 [0,12] */}
      <rect x={PX(0)} y={YB - 22} width={PX(12) - PX(0)} height={44} fill="#eef1f4" />
      <rect x={PX(0)} y={YB - 22} width={PX(t.printableMargin) - PX(0)} height={44} fill="#d7e2ec" opacity={0.9} />
      <line x1={PX(0)} y1={YB} x2={PX(12)} y2={YB} stroke="#6e5e4d" strokeWidth={1} />
      <line x1={PX(t.printableMargin)} y1={YB - 26} x2={PX(t.printableMargin)} y2={YB + 26} stroke="#274d6a" strokeWidth={2} strokeDasharray="4 3" />
      <text x={PX(t.printableMargin) + 4} y={YB - 28} fontSize={10} fill="#274d6a" fontFamily="monospace">可印边 {t.printableMargin.toFixed(1)}</text>
      {[0, 3, 6, 9, 12].map(v => (
        <text key={v} x={PX(v)} y={YB + 16} textAnchor="middle" fontSize={9} fill="#6e5e4d" fontFamily="monospace">{v}</text>
      ))}
      <text x={10} y={YB - 16} fontSize={11} fill="#302219" fontWeight={700}>距纸边</text>
      <circle cx={PX(t.printBase)} cy={YB} r={6} fill="#533c2c" stroke="#fff8e6" strokeWidth={1.4} />
      <text x={PX(t.printBase)} y={YB - 10} textAnchor="middle" fontSize={10} fill="#533c2c" fontFamily="monospace">实测 {t.printBase.toFixed(1)}</text>
      {t.compApplied > 0 && (
        <rect x={PX(t.printMarginAfterComp) - 5} y={YB - 5} width={10} height={10} rx={2} fill={t.printMarginAfterComp < t.printableMargin ? '#9c2e20' : '#476042'} />
      )}
    </svg>
  );
}

function TradeoffCard({ t, state, dispatch }: { t: LockTradeoff; state: WorkshopState; dispatch: React.Dispatch<Action> }) {
  const statusMeta = {
    clip: { text: '笔画被裁', cls: 'bad' },
    critical: { text: '余量偏紧', cls: 'warn' },
    ok: { text: '边距合格', cls: 'ok' },
  }[t.status];
  return (
    <article className={'panel trade-card ' + statusMeta.cls}>
      <div className="panel-head">
        <h2>{t.name} · {t.styleName}</h2>
        <span className={'status-pill ' + statusMeta.cls}>
          {t.status === 'ok' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />} {statusMeta.text}
        </span>
      </div>
      <div className="trade-loc">
        风险版位 <b>{t.faceCode}</b>（{t.sigLabel} · {t.sheetLabel} · 帖内第 {t.depthK + 1} 张）｜帖内纸厚累积 {t.thicknessesInSig.slice(0, t.depthK + 1).reduce((a, b) => a + b, 0).toFixed(2)}mm → 爬移 {t.creepMm.toFixed(2)}mm
      </div>
      <MarginRuler t={t} />
      <table className="margin-table wide">
        <thead><tr><th>边距项（裁前 / 裁后实测）</th><th>数值</th><th>判定</th></tr></thead>
        <tbody>
          {t.rows.map((r, i) => (
            <tr key={i} className={r.margin < 0 ? 'bad' : r.margin < state.setup.safety && r.stage.includes('裁后') ? 'warn' : ''}>
              <td>{r.stage}<small>{r.note}</small></td>
              <td className="num">{r.margin >= 0 ? '+' : ''}{r.margin.toFixed(2)}mm</td>
              <td>{r.margin < 0 ? <XCircle size={15} /> : r.margin < state.setup.safety && r.stage.includes('裁后') ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="comp-control">
        <label className="slider-row">
          <span>向内补偿量 s（把锁纹接边让离裁口）<b>{t.compApplied.toFixed(1)}mm</b></span>
          <input type="range" min={0} max={4} step={0.1} value={t.compApplied}
            onChange={e => dispatch({ type: 'comp', riddleId: t.riddleId, value: e.currentTarget.valueAsNumber })} />
        </label>
        <div className="window-hint">
          <span>救回笔画需 s ≥ <b>{Math.max(0, -t.marginAfterRaw).toFixed(2)}mm</b></span>
          <span>达安全线 {state.setup.safety}mm 需 s ≥ <b>{t.compRequired.toFixed(2)}mm</b></span>
          <span>可印边只允许 s ≤ <b>{t.printHeadroom.toFixed(2)}mm</b>（当前补偿后距纸边 {t.printMarginAfterComp.toFixed(1)}mm）</span>
        </div>
        {t.dilemma && (
          <div className="dilemma-banner">
            <AlertTriangle size={17} />
            <span><b>取舍成立：</b>达到安全余量所需补偿（{t.compRequired.toFixed(2)}mm）超过可印边让出的空间（{t.printHeadroom.toFixed(2)}mm）——继续向内补，另一页最外笔画就会跨出 {state.setup.printableMargin}mm 可印范围。请采用下方换纸 / 重分帖 / 重排方案。</span>
          </div>
        )}
      </div>
    </article>
  );
}

export function TradeoffPanel({ state, dispatch, diagnosis }: { state: WorkshopState; dispatch: React.Dispatch<Action>; diagnosis: Diagnosis }) {
  const remedyProjections = useMemo(() => REMEDIES.map(r => ({ def: r, projection: projectRemedy(state, r.id) })), [state]);

  return (
    <div className="trade-stage">
      <section className="panel check-overview">
        <div className="panel-head"><h2><ShieldCheck size={18} /> 裁齐与装订总检</h2><span>{diagnosis.checks.filter(c => c.ok).length} / {diagnosis.checks.length} 项通过</span></div>
        <div className="check-chips">
          {diagnosis.checks.map(c => (
            <div key={c.id} className={'check-chip ' + (c.ok ? 'pass' : 'fail')} title={c.detail}>
              {c.ok ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
              <div><strong>{c.label}</strong><span>{c.detail}</span></div>
            </div>
          ))}
        </div>
      </section>

      {diagnosis.tradeoffs.map(t => <TradeoffCard key={t.riddleId} t={t} state={state} dispatch={dispatch} />)}

      <section className="panel remedies-panel">
        <div className="panel-head">
          <h2><Wrench size={18} /> 可行方案 · 换纸 / 重分帖 / 重排</h2>
          <span>每张卡片给出应用后的实测边距预测，点击即采用</span>
        </div>
        <div className="remedy-grid">
          {remedyProjections.map(({ def, projection }) => {
            const Icon = FAMILY_ICON[def.family];
            const dx = projection.diagnosis;
            const worst = dx.tradeoffs.reduce<LockTradeoff | null>((acc, t) => (!acc || t.marginAfterRaw < acc.marginAfterRaw ? t : acc), null);
            const printMin = Math.min(dx.minPrintMargin, ...dx.tradeoffs.map(t => t.printMarginAfterComp));
            const willPass = dx.overallPass;
            return (
              <article className={'remedy-card family-' + def.family} key={def.id}>
                <div className="remedy-family"><Icon size={15} /> {def.family}</div>
                <h3>{def.title}</h3>
                <p>{def.desc}</p>
                <div className="remedy-effect">{def.effect}</div>
                <div className="remedy-projection">
                  <span>应用后最紧裁后余量：<b className={worst && worst.marginAfterRaw < 0 ? 'bad-text' : 'ok-text'}>{worst ? worst.marginAfterRaw.toFixed(2) : '—'}mm</b></span>
                  <span>应用后最小可印边距：<b className={printMin < state.setup.printableMargin ? 'bad-text' : 'ok-text'}>{printMin.toFixed(1)}mm</b> / pm {state.setup.printableMargin}mm</span>
                  <span className={willPass ? 'ok-text' : 'warn-text'}>{willPass ? '✓ 全部检查可通过' : '· 仍有未过项（可与其他方案组合）'}</span>
                </div>
                <button type="button" className={'btn ' + (willPass ? 'primary' : '') + ' wide'} onClick={() => dispatch({ type: 'apply-remedy', id: def.id })}>
                  采用此方案 <ArrowRight size={15} />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className={'panel gate-bar ' + (diagnosis.overallPass && state.inspected ? 'passed' : '')}>
        {diagnosis.overallPass && state.inspected ? (
          <>
            <ShieldCheck size={22} />
            <div><strong>装订结果过关：页序、方向、锁纹、裁边、可印范围与叠订厚度全部合格，且试装翻页已完成。</strong>
            <span>下一步封册，保留小册子真实页面与每一面反查版位的索引。</span></div>
            <button type="button" className="btn primary" onClick={() => dispatch({ type: 'stage', stage: 'archive' })}>封册 · 保存页面与索引 →</button>
          </>
        ) : (
          <>
            <AlertTriangle size={22} />
            <div><strong>尚未达到封册条件</strong>
              <span>待办：{[...diagnosis.blockers, ...(!state.inspected ? ['完成试装翻页（装订检视页）'] : [])].join('；') || '无'}</span></div>
            <button type="button" className="btn" onClick={() => dispatch({ type: 'stage', stage: diagnosis.blockers.includes('装订页序与拼版') || diagnosis.blockers.includes('上下方向') || diagnosis.blockers.includes('跨页锁纹对接') ? 'bind' : 'plate' })}>回去处理</button>
          </>
        )}
      </section>
    </div>
  );
}
