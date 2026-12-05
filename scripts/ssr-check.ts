import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { initialState, reducer } from '../src/app/session.ts';
import { buildPlan, buildIndex, makeRecord } from '../src/booklet/model/impose.ts';
import { evaluate, marginReport } from '../src/booklet/model/diagnose.ts';
import { buildStandaloneHtml, buildIndexJson } from '../src/booklet/model/exportBook.ts';
import { Workshop } from '../src/app/Workshop.tsx';
import { SetupPanel } from '../src/booklet/ui/SetupPanel.tsx';
import { ContentPanel } from '../src/booklet/ui/ContentPanel.tsx';
import { PlateStage } from '../src/booklet/ui/PlateStage.tsx';
import { BindingInspector } from '../src/booklet/ui/BindingInspector.tsx';
import { TradeoffPanel } from '../src/booklet/ui/TradeoffPanel.tsx';
import { ArchivePanel } from '../src/booklet/ui/ArchivePanel.tsx';
import { PageArt } from '../src/booklet/ui/PageArt.tsx';
import { PlateCanvas } from '../src/booklet/ui/PlateCanvas.tsx';

const noop = () => {};
let failures = 0;
function tryRender(name: string, el: React.ReactElement) {
  try {
    const html = renderToStaticMarkup(el);
    console.log(`OK  ${name} (${html.length} chars)`);
    return html;
  } catch (e) {
    failures += 1;
    console.error(`FAIL ${name}:`, e && e.stack ? e.stack.split('\n').slice(0, 4).join('\n') : e);
    return '';
  }
}

const state = initialState();
const plan = buildPlan(state);
const index = buildIndex(plan);
const dx = evaluate(state, plan);

tryRender('Workshop(shell, stock stage)', React.createElement(Workshop));
tryRender('SetupPanel', React.createElement(SetupPanel, { state, dispatch: noop, plan }));
tryRender('ContentPanel', React.createElement(ContentPanel, { state, dispatch: noop }));
tryRender('PlateStage', React.createElement(PlateStage, { state, dispatch: noop, plan }));
tryRender('BindingInspector', React.createElement(BindingInspector, { state, dispatch: noop, plan, diagnosis: dx }));
tryRender('TradeoffPanel', React.createElement(TradeoffPanel, { state, dispatch: noop, diagnosis: dx }));

// 所有页面与印面 SVG 单独渲染
for (const p of plan.pages) {
  tryRender(`PageArt ${p.id}`, React.createElement(PageArt, { page: p, lock: state.locks[p.riddleId ?? ''] ?? null }));
}
for (const f of plan.faces) {
  tryRender(`PlateCanvas ${f.plateCode}`, React.createElement(PlateCanvas, { face: f, plan, state, setup: state.setup, selectedPageId: null, onSelectPage: noop, mirrorInner: true }));
}

// 修复后的状态（重分两帖 + 试装完成）下渲染各阶段
let fixed = reducer(state, { type: 'apply-remedy', id: 'sig-split2' });
fixed = reducer(fixed, { type: 'inspected', value: true });
const plan2 = buildPlan(fixed);
const dx2 = evaluate(fixed, plan2);
console.log('fixed overallPass', dx2.overallPass, 'inspected', fixed.inspected);
tryRender('TradeoffPanel(fixed)', React.createElement(TradeoffPanel, { state: fixed, dispatch: noop, diagnosis: dx2 }));
tryRender('BindingInspector(fixed)', React.createElement(BindingInspector, { state: fixed, dispatch: noop, plan: plan2, diagnosis: dx2 }));

// 归档 + 导出
const report = marginReport(dx2, buildIndex(plan2));
const record = makeRecord(fixed, plan2, buildIndex(plan2), {}, {}, report);
record.pages = plan2.pages.map(p => ({ id: p.id, no: p.no, title: p.title, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 205 287"><rect width="205" height="287" fill="#f8efd9"/></svg>' }));
record.faces = plan2.faces.map(f => ({ id: f.id, code: f.plateCode, label: f.label, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297"><rect width="420" height="297" fill="#f3e8cf"/></svg>' }));
const archState = { ...fixed, records: [record], activeRecordId: record.id };
tryRender('ArchivePanel(with record)', React.createElement(ArchivePanel, { state: archState, dispatch: noop, plan: plan2, diagnosis: dx2, onArchive: noop }));
tryRender('ArchivePanel(empty)', React.createElement(ArchivePanel, { state, dispatch: noop, plan, diagnosis: dx, onArchive: noop }));
try {
  const json = buildIndexJson(record);
  const html = buildStandaloneHtml(record);
  console.log('OK  export JSON', json.length, 'HTML', html.length, 'html has index rows', (html.match(/<tr>/g) || []).length);
} catch (e) { failures += 1; console.error('FAIL export', e); }

// 旋转错误状态下的检视渲染
const bad = reducer(state, { type: 'edit', pageId: 'p03', patch: { turn: 2 } });
const dxBad = evaluate(bad);
tryRender('BindingInspector(bad orientation)', React.createElement(BindingInspector, { state: bad, dispatch: noop, plan, diagnosis: dxBad }));

console.log(failures === 0 ? '\nALL SSR CHECKS PASSED' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
