import { ArrowDown, ArrowUp, Plus, Trash2, Layers, Ruler, Scissors, FoldVertical } from 'lucide-react';
import { SHEET_PRESETS, STOCKS } from '../model/content';
import { foldedStackThickness, round1 } from '../model/geometry';
import type { Action } from '../../app/session';
import type { Plan, WorkshopState } from '../model/types';

function NumberField({ label, unit, value, min, max, step = 0.1, onChange, hint }: {
  label: string; unit: string; value: number; min?: number; max?: number; step?: number;
  onChange: (v: number) => void; hint?: string;
}) {
  return (
    <label className="num-field">
      <span className="num-label">{label}{hint && <small>{hint}</small>}</span>
      <span className="num-input">
        <input
          type="number" inputMode="decimal" value={value} min={min} max={max} step={step}
          onChange={e => { const n = e.currentTarget.valueAsNumber; if (Number.isFinite(n)) onChange(n); }}
          aria-label={label}
        />
        <em>{unit}</em>
      </span>
    </label>
  );
}

export function SetupPanel({ state, dispatch, plan }: { state: WorkshopState; dispatch: React.Dispatch<Action>; plan: Plan }) {
  const staple = foldedStackThickness(state.stack.map(r => r.thickness));
  const stapleOk = staple <= state.setup.stapleCapacity;
  const s = state.setup;
  const isPreset = SHEET_PRESETS.find(p => p.w === s.sheetW && p.h === s.sheetH);

  return (
    <div className="stage-grid two-col">
      <section className="panel">
        <div className="panel-head">
          <h2><Layers size={18} /> 纸叠 · 不同厚度的印张</h2>
          <span>{state.stack.length} 张 · 行序＝帖内由外到内</span>
        </div>
        <p className="note">每张印张对折一次得四页；厚度不同会产生裁齐爬移。用上下箭头调整嵌套次序，或直接换纸样。</p>
        <div className="paper-rows">
          {state.stack.map((row, i) => (
            <div className="paper-row" key={row.id}>
              <div className="paper-order">
                <b>{String(i + 1).padStart(2, '0')}</b>
                <small>{i === 0 ? '最外' : i === state.stack.length - 1 ? '最内' : '中层'}</small>
              </div>
              <div className="paper-fields">
                <label className="stock-select">
                  <span>纸样</span>
                  <select
                    value={row.stockId}
                    onChange={e => {
                      const stock = STOCKS.find(x => x.id === e.target.value);
                      if (stock) dispatch({ type: 'row-patch', id: row.id, patch: { stockId: stock.id, thickness: stock.thickness, name: stock.name } });
                    }}
                  >
                    {STOCKS.map(st => <option key={st.id} value={st.id}>{st.name}（{st.thickness}mm）</option>)}
                    <option value="custom">自定义厚度</option>
                  </select>
                </label>
                <label className="thick-field">
                  <span>厚度</span>
                  <input
                    type="number" step={0.01} min={0.05} max={1.2} value={row.thickness}
                    onChange={e => { const n = e.currentTarget.valueAsNumber; if (Number.isFinite(n)) dispatch({ type: 'row-patch', id: row.id, patch: { thickness: n, stockId: 'custom', name: row.name } }); }}
                    aria-label={`第 ${i + 1} 张纸厚度`}
                  />
                  <em>mm</em>
                </label>
                <div className="row-actions">
                  <button type="button" className="icon-btn" aria-label="向外移" disabled={i === 0} onClick={() => dispatch({ type: 'row-move', id: row.id, dir: -1 })}><ArrowUp size={16} /></button>
                  <button type="button" className="icon-btn" aria-label="向内移" disabled={i === state.stack.length - 1} onClick={() => dispatch({ type: 'row-move', id: row.id, dir: 1 })}><ArrowDown size={16} /></button>
                  <button type="button" className="icon-btn danger" aria-label="删除该印张" disabled={state.stack.length <= 3} onClick={() => dispatch({ type: 'row-remove', id: row.id })}><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="paper-name">{row.name}</div>
            </div>
          ))}
        </div>
        <div className="panel-actions">
          <button type="button" className="btn" onClick={() => dispatch({ type: 'row-add' })}><Plus size={16} /> 加一张印张（+4 页护页）</button>
        </div>
        <div className={'capacity-strip ' + (stapleOk ? 'ok' : 'bad')}>
          <Layers size={18} />
          <div>
            <strong>可用叠订厚度 {s.stapleCapacity}mm</strong>
            <span>当前折叠订厚（双层叶层）＝ 2 × Σ纸厚 = <b>{staple}mm</b>　{stapleOk ? '✓ 订书机可穿透' : `✗ 超出 ${round1(staple - s.stapleCapacity)}mm，请换薄纸或减张`}</span>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2><Ruler size={18} /> 印机边距 · 折线 · 裁切线</h2>
          <span>单位 mm</span>
        </div>
        <div className="sheet-presets">
          {SHEET_PRESETS.map(p => (
            <button
              key={p.id} type="button"
              className={'chip-btn' + (isPreset?.id === p.id ? ' active' : '')}
              onClick={() => dispatch({ type: 'setup', patch: { sheetW: p.w, sheetH: p.h, foldX: p.w / 2 } })}
            >{p.name}</button>
          ))}
        </div>
        <div className="num-grid">
          <NumberField label="印张宽 W" value={s.sheetW} unit="mm" min={150} max={1000} onChange={v => dispatch({ type: 'setup', patch: { sheetW: v } })} />
          <NumberField label="印张高 H" value={s.sheetH} unit="mm" min={150} max={700} onChange={v => dispatch({ type: 'setup', patch: { sheetH: v } })} />
          <NumberField label="可印边 pm" hint="印机硬不可印带" value={s.printableMargin} unit="mm" min={0} max={20} onChange={v => dispatch({ type: 'setup', patch: { printableMargin: v } })} />
          <NumberField label="裁切线内缩 ct" hint="距纸边" value={s.trimInset} unit="mm" min={0} max={30} onChange={v => dispatch({ type: 'setup', patch: { trimInset: v } })} />
          <NumberField label="折线位置 x" hint="距左纸边" value={s.foldX} unit="mm" min={20} max={s.sheetW - 20} onChange={v => dispatch({ type: 'setup', patch: { foldX: v } })} />
          <button type="button" className="btn small align-center" onClick={() => dispatch({ type: 'setup', patch: { foldX: s.sheetW / 2 } })}><FoldVertical size={15} /> 折线居中</button>
          <NumberField label="叠订厚度上限" value={s.stapleCapacity} unit="mm" min={0.5} max={12} step={0.1} onChange={v => dispatch({ type: 'setup', patch: { stapleCapacity: v } })} />
          <NumberField label="爬移系数" value={s.creepFactor} unit="×" min={0} max={4} step={0.05} onChange={v => dispatch({ type: 'setup', patch: { creepFactor: v } })} />
          <NumberField label="锁纹安全余量" value={s.safety} unit="mm" min={0} max={5} step={0.1} onChange={v => dispatch({ type: 'setup', patch: { safety: v } })} />
          <NumberField label="裁刀公差" value={s.cutterTol} unit="mm" min={0} max={1} step={0.05} onChange={v => dispatch({ type: 'setup', patch: { cutterTol: v } })} />
        </div>
        <div className="geom-summary">
          <Scissors size={16} />
          <p>
            成品页尺寸约 <b>{plan.pageW} × {plan.pageH}mm</b>；当前拼版 <b>{plan.totalSheets}</b> 张印张、
            <b> {plan.signatures.length}</b> 帖、<b>{plan.totalFaces}</b> 个印面。
            裁切线内缩 {s.trimInset}mm、可印边 {s.printableMargin}mm、折线 x={s.foldX}mm。
            {s.trimInset < s.printableMargin && <span className="warn-text"> 注意：裁切线落在可印带内，拼版须把笔画收进 pm 线以内。</span>}
          </p>
        </div>
        <SetupDiagram state={state} />
      </section>
    </div>
  );
}

function SetupDiagram({ state }: { state: WorkshopState }) {
  const s = state.setup;
  const vw = 360;
  const scale = vw / s.sheetW;
  const vh = s.sheetH * scale + 26;
  const pm = s.printableMargin * scale;
  const ct = s.trimInset * scale;
  const fx = s.foldX * scale;
  return (
    <svg viewBox={`0 0 ${vw} ${vh}`} className="setup-diagram" role="img" aria-label="印张线条示意图">
      <rect x={0} y={13} width={vw} height={s.sheetH * scale} fill="#f3e8cf" stroke="#6b563c" strokeWidth={1} />
      <rect x={pm} y={13 + pm} width={vw - pm * 2} height={s.sheetH * scale - pm * 2} fill="none" stroke="#274d6a" strokeWidth={1} strokeDasharray="5 3" />
      <rect x={ct} y={13 + ct} width={vw - ct * 2} height={s.sheetH * scale - ct * 2} fill="none" stroke="#9c2e20" strokeWidth={1.4} />
      <line x1={fx} y1={13 + ct - 4} x2={fx} y2={13 + s.sheetH * scale - ct + 4} stroke="#3f6b46" strokeWidth={1.6} strokeDasharray="6 3 1 3" />
      <text x={vw / 2} y={10} textAnchor="middle" fontSize={10} fill="#302219" fontFamily="monospace">{s.sheetW}mm</text>
      <text x={fx + 3} y={13 + s.sheetH * scale + 10} fontSize={9} fill="#3f6b46" fontFamily="monospace">折线</text>
      <text x={ct + 2} y={13 + ct + 10} fontSize={8.5} fill="#9c2e20" fontFamily="monospace">裁</text>
      <text x={pm + 2} y={13 + pm + 10} fontSize={8.5} fill="#274d6a" fontFamily="monospace">印</text>
    </svg>
  );
}
