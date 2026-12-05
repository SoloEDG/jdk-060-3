import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCw, Undo2, CheckCircle2, AlertTriangle, Eye } from 'lucide-react';
import { placementEdgeMargins } from '../model/diagnose';
import { TURN_LABEL } from '../model/geometry';
import type { Action } from '../../app/session';
import type { Plan, WorkshopState } from '../model/types';
import { PlateCanvas } from './PlateCanvas';

export function PlateStage({ state, dispatch, plan }: { state: WorkshopState; dispatch: React.Dispatch<Action>; plan: Plan }) {
  const faces = plan.faces;
  const [faceId, setFaceId] = useState(state.focusFaceId ?? faces[0]?.id ?? '');
  const [selectedPageId, setSelectedPageId] = useState<string | null>(state.focusPageId);
  const [mirrorInner, setMirrorInner] = useState(true);

  const face = useMemo(() => faces.find(f => f.id === faceId) ?? faces[0], [faces, faceId]);
  const faceIndex = faces.findIndex(f => f.id === face?.id);

  useEffect(() => {
    if (state.focusFaceId) setFaceId(state.focusFaceId);
    if (state.focusPageId) setSelectedPageId(state.focusPageId);
  }, [state.focusFaceId, state.focusPageId]);

  useEffect(() => {
    if (face && !face.placements.some(p => p.pageId === selectedPageId)) {
      setSelectedPageId(face.placements[0]?.pageId ?? null);
    }
  }, [face, selectedPageId]);

  const selectedPlacement = face?.placements.find(p => p.pageId === selectedPageId) ?? null;
  const selectedPage = plan.pages.find(p => p.id === selectedPageId) ?? null;
  const margins = selectedPlacement ? placementEdgeMargins(selectedPlacement, state.setup) : null;
  const pm = state.setup.printableMargin;

  function gotoFace(dir: number) {
    const next = faces[(faceIndex + dir + faces.length) % faces.length];
    if (next) { setFaceId(next.id); setSelectedPageId(next.placements[0]?.pageId ?? null); }
  }

  return (
    <div className="plate-stage">
      <div className="face-rail" role="tablist" aria-label="印面导航">
        {faces.map((f, i) => {
          const edited = f.placements.some(p => p.edit.turn !== 0 || p.edit.dx !== 0 || p.edit.dy !== 0);
          const active = f.id === face?.id;
          return (
            <button
              key={f.id} type="button" role="tab" aria-selected={active}
              className={'face-tab' + (active ? ' active' : '')}
              onClick={() => { setFaceId(f.id); setSelectedPageId(f.placements[0]?.pageId ?? null); }}
            >
              <b>{f.plateCode}</b>
              <span>{f.face === 'outer' ? '外面' : '内面'} · {f.sheetIndexInSig + 1}张</span>
              {edited ? <AlertTriangle size={13} className="edited-dot" /> : <CheckCircle2 size={13} className="ok-dot" />}
              <small>第{i + 1}/{faces.length}面</small>
            </button>
          );
        })}
      </div>

      <div className="stage-grid plate-grid">
        <section className="panel plate-canvas-panel">
          <div className="panel-head">
            <h2>逐面试排 · {face?.plateCode}</h2>
            <span>{face?.label}</span>
          </div>
          <div className="line-legend" aria-label="版图线型图例">
            <span><svg width="34" height="8"><line x1="0" y1="4" x2="34" y2="4" stroke="#274d6a" strokeWidth="2" strokeDasharray="7 4" /></svg>可印边 pm={pm}mm</span>
            <span><svg width="34" height="8"><line x1="0" y1="4" x2="34" y2="4" stroke="#9c2e20" strokeWidth="2" /></svg>裁切线 内缩 {state.setup.trimInset}mm</span>
            <span><svg width="34" height="8"><line x1="0" y1="4" x2="34" y2="4" stroke="#3f6b46" strokeWidth="2" strokeDasharray="10 4 2 4" /></svg>折线 x={state.setup.foldX}mm</span>
            <span className="legend-note">深色版签＝版位码 → 真实页号；内面默认反像显示</span>
          </div>
          <div className="canvas-wrap">
            {face && <PlateCanvas
              face={face} plan={plan} state={state} setup={state.setup}
              selectedPageId={selectedPageId} onSelectPage={setSelectedPageId} mirrorInner={mirrorInner}
            />}
          </div>
          <div className="canvas-toolbar">
            <button type="button" className="btn small" onClick={() => gotoFace(-1)}><ArrowLeft size={15} /> 上一面</button>
            <label className="toggle-line">
              <input type="checkbox" checked={mirrorInner} onChange={e => setMirrorInner(e.target.checked)} />
              内面按印版反像显示（折后还原正读）
            </label>
            <button type="button" className="btn small" onClick={() => gotoFace(1)}>下一面 <ArrowRight size={15} /></button>
          </div>
          <p className="note">点版面中的页面选中；红实线为裁切线、蓝虚线为可印边、绿点划线为折线。版位标签给出该面板对应的真实页号。</p>
        </section>

        <aside className="column plate-side">
          <section className="panel">
            <div className="panel-head"><h2><Eye size={17} /> 选中版位</h2><span>{selectedPlacement?.plateCode}</span></div>
            {selectedPage && selectedPlacement ? (
              <div className="edit-panel">
                <h3>P{String(selectedPage.no).padStart(2, '0')} · {selectedPage.title}</h3>
                <p className="plate-loc">
                  {selectedPlacement.sigLabel}｜{selectedPlacement.sheetName}｜{selectedPlacement.faceLabel}｜{selectedPlacement.panelLabel}
                </p>
                <div className="edit-actions">
                  <button type="button" className="btn" onClick={() => dispatch({ type: 'edit', pageId: selectedPage.id, patch: { turn: ((selectedPlacement.edit.turn + 1) % 4) as 0 | 1 | 2 | 3 } })}>
                    <RotateCw size={16} /> 旋转 90°（当前：{TURN_LABEL[selectedPlacement.edit.turn]}）
                  </button>
                  <button type="button" className="btn ghost" onClick={() => dispatch({ type: 'edit', pageId: selectedPage.id, patch: { turn: 0, dx: 0, dy: 0 } })}>
                    <Undo2 size={15} /> 复位本页
                  </button>
                </div>
                <label className="slider-row">
                  <span>水平微调 dx <b>{selectedPlacement.edit.dx.toFixed(1)}mm</b></span>
                  <input type="range" min={-12} max={12} step={0.5} value={selectedPlacement.edit.dx}
                    onChange={e => dispatch({ type: 'edit', pageId: selectedPage.id, patch: { dx: e.currentTarget.valueAsNumber } })} />
                </label>
                <label className="slider-row">
                  <span>垂直微调 dy <b>{selectedPlacement.edit.dy.toFixed(1)}mm</b></span>
                  <input type="range" min={-12} max={12} step={0.5} value={selectedPlacement.edit.dy}
                    onChange={e => dispatch({ type: 'edit', pageId: selectedPage.id, patch: { dy: e.currentTarget.valueAsNumber } })} />
                </label>
                {margins && (
                  <table className="margin-table">
                    <thead><tr><th>裁前实际边距</th><th>距纸边</th><th>对可印边 {pm}mm</th></tr></thead>
                    <tbody>
                      {([['左', margins.toLeft], ['右', margins.toRight], ['上', margins.toTop], ['下', margins.toBottom]] as const).map(([dir, v]) => (
                        <tr key={dir} className={v < pm ? 'bad' : ''}>
                          <td>{dir}侧</td><td>{v.toFixed(1)}mm</td>
                          <td>{v >= pm ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />} {v >= pm ? '在可印范围内' : `越界 ${(pm - v).toFixed(1)}mm`}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ) : <p className="note">选择一个版位页面开始校版。</p>}
          </section>

          <section className="panel">
            <div className="panel-head"><h2>本面两页</h2></div>
            <div className="face-page-list">
              {face?.placements.map(p => {
                const pg = plan.pages.find(x => x.id === p.pageId);
                return (
                  <button key={p.pageId} type="button" className={'face-page-item' + (selectedPageId === p.pageId ? ' active' : '')} onClick={() => setSelectedPageId(p.pageId)}>
                    <b>{p.panel === 'L' ? '左面板' : '右面板'}</b>
                    <span>P{String(p.pageNo).padStart(2, '0')} {pg?.title}</span>
                    {p.edit.turn !== 0 && <em>已旋转</em>}
                  </button>
                );
              })}
            </div>
            <div className="panel-actions">
              <button type="button" className="btn primary" onClick={() => dispatch({ type: 'stage', stage: 'bind' })}>
                排完各面 · 查看装订本 →
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
