import { useEffect, useMemo, useReducer, useRef } from 'react';
import {
  Printer, Layers, BookOpen, BoxSelect, BookOpenCheck, Scissors, Archive,
  BadgeCheck, CircleAlert, RotateCcw,
} from 'lucide-react';
import { buildIndex, buildPlan, makeRecord } from '../booklet/model/impose';
import { evaluate, marginReport } from '../booklet/model/diagnose';
import { persistState, reducer, loadState } from './session';
import type { StageId } from '../booklet/model/types';
import { SetupPanel } from '../booklet/ui/SetupPanel';
import { ContentPanel } from '../booklet/ui/ContentPanel';
import { PlateStage } from '../booklet/ui/PlateStage';
import { BindingInspector } from '../booklet/ui/BindingInspector';
import { TradeoffPanel } from '../booklet/ui/TradeoffPanel';
import { ArchivePanel } from '../booklet/ui/ArchivePanel';
import { PageArt } from '../booklet/ui/PageArt';
import { PlateCanvas } from '../booklet/ui/PlateCanvas';
import { toneForPage } from '../booklet/ui/BindingInspector';

const STAGES: { id: StageId; label: string; sub: string; icon: typeof Layers }[] = [
  { id: 'stock', label: '册料机台', sub: '纸厚 · 可印边 · 折线 · 裁切线 · 叠订厚度', icon: Layers },
  { id: 'content', label: '谜面锁纹', sub: '四则谜面 · 两组跨页锁纹', icon: BookOpen },
  { id: 'plate', label: '逐面排版', sub: '每一面拼版 · 旋转微调', icon: BoxSelect },
  { id: 'bind', label: '装订检视', sub: '真实页序 · 上下方向 · 锁纹接合', icon: BookOpenCheck },
  { id: 'trade', label: '裁齐取舍', sub: '裁前裁后边距 · 换纸/分帖/重排', icon: Scissors },
  { id: 'archive', label: '封册索引', sub: '真实页面 · 反查版位 · 正式机关', icon: Archive },
];

export function Workshop() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const sourceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { persistState(state); }, [state]);

  const plan = useMemo(() => buildPlan(state), [state]);
  const index = useMemo(() => buildIndex(plan), [plan]);
  const diagnosis = useMemo(() => evaluate(state, plan), [state, plan]);
  const passCount = diagnosis.checks.filter(c => c.ok).length;

  function archiveCurrent() {
    const root = sourceRef.current;
    const pageSvgs: Record<string, string> = {};
    const faceSvgs: Record<string, string> = {};
    if (root) {
      plan.pages.forEach(p => {
        const el = root.querySelector<SVGSVGElement>(`[data-page-art="${p.id}"]`);
        if (el) pageSvgs[p.id] = el.outerHTML;
      });
      plan.faces.forEach(f => {
        const el = root.querySelector<SVGSVGElement>(`[data-face-svg="${f.id}"]`);
        if (el) faceSvgs[f.id] = el.outerHTML;
      });
    }
    const report = marginReport(diagnosis, index);
    const record = makeRecord(state, plan, index, pageSvgs, faceSvgs, report);
    dispatch({ type: 'record-save', record });
  }

  return (
    <main className="workshop">
      <header className="masthead">
        <div className="wordmark">
          <Printer size={22} aria-hidden="true" />
          <strong>字印局</strong>
          <span className="wordmark-sub">折订册坊 · 机关四则谜面</span>
        </div>
        <div className="mast-right">
          <span className={'global-pill ' + (diagnosis.overallPass ? 'pass' : 'warn')}>
            {diagnosis.overallPass ? <BadgeCheck size={15} /> : <CircleAlert size={15} />}
            装订总检 {passCount}/{diagnosis.checks.length}
            {state.inspected ? ' · 试装已过' : ' · 未试装'}
          </span>
          <button type="button" className="btn small ghost" onClick={() => { if (window.confirm('重置全部设置与册库？（已导出的文件不受影响）')) dispatch({ type: 'reset' }); }}>
            <RotateCcw size={14} /> 重置
          </button>
        </div>
      </header>

      <nav className="stage-stepper" aria-label="制作流程">
        {STAGES.map((st, i) => {
          const Icon = st.icon;
          const active = state.stage === st.id;
          const reachable = true;
          return (
            <button
              key={st.id} type="button"
              className={'step' + (active ? ' active' : '')}
              aria-current={active ? 'step' : undefined}
              disabled={!reachable}
              onClick={() => dispatch({ type: 'stage', stage: st.id })}
            >
              <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
              <Icon size={18} className="step-icon" />
              <span className="step-text"><strong>{st.label}</strong><small>{st.sub}</small></span>
            </button>
          );
        })}
      </nav>

      <div className="stage-view" key={state.stage}>
        {state.stage === 'stock' && <SetupPanel state={state} dispatch={dispatch} plan={plan} />}
        {state.stage === 'content' && <ContentPanel state={state} dispatch={dispatch} />}
        {state.stage === 'plate' && <PlateStage state={state} dispatch={dispatch} plan={plan} />}
        {state.stage === 'bind' && <BindingInspector state={state} dispatch={dispatch} plan={plan} diagnosis={diagnosis} />}
        {state.stage === 'trade' && <TradeoffPanel state={state} dispatch={dispatch} diagnosis={diagnosis} />}
        {state.stage === 'archive' && <ArchivePanel state={state} dispatch={dispatch} plan={plan} diagnosis={diagnosis} onArchive={archiveCurrent} />}
      </div>

      <footer className="workshop-foot">
        字印局折订册坊 · 所有边距均按 mm 实时计算 ｜ 试装翻页与正式机关共用同一装订结果 ｜ 封册后可导出真实页面 HTML 与版位反查索引
      </footer>

      {/* 归档用：全部真实页面与印面的离屏 SVG 源 */}
      <div ref={sourceRef} className="svg-source" aria-hidden="true">
        {plan.pages.map(p => (
          <div key={p.id} data-page-source={p.id} style={{ width: 205, height: 287 }}>
            <PageArt page={p} lock={state.locks[p.riddleId ?? ''] ?? null} tone={toneForPage(state, plan, p.id)} />
          </div>
        ))}
        {plan.faces.map(f => (
          <div key={f.id} data-face-source={f.id} style={{ width: state.setup.sheetW, height: state.setup.sheetH }}>
            <PlateCanvas face={f} plan={plan} state={state} setup={state.setup} selectedPageId={null} onSelectPage={() => {}} mirrorInner={true} />
          </div>
        ))}
      </div>
    </main>
  );
}
