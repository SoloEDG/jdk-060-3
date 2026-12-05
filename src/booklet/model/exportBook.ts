import { panelGeometry } from './geometry';
import type { BookRecord } from './types';

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function buildIndexJson(record: BookRecord): string {
  return JSON.stringify({
    booklet: record.title,
    createdAt: record.createdAt,
    passedAt: record.passedAt,
    openedAt: record.openedAt ?? null,
    binding: {
      setup: record.plan.setup,
      stack: record.plan.stack,
      sigGroups: record.plan.sigGroups,
      locks: record.plan.locks,
    },
    reverseIndex: record.index,
    marginReport: record.marginReport,
    pages: record.pages.map(p => ({ id: p.id, no: p.no, title: p.title })),
    plateFaces: record.faces.map(f => ({ id: f.id, code: f.code, label: f.label })),
  }, null, 2);
}

export function buildStandaloneHtml(record: BookRecord): string {
  const setup = record.plan.setup;
  const geo = panelGeometry(setup);
  const pw = Math.round(geo.pageW * 10) / 10;
  const ph = Math.round(geo.pageH * 10) / 10;
  const indexRows = record.index.map(r => `
    <tr>
      <td>P${String(r.pageNo).padStart(2, '0')}</td>
      <td>${escapeHtml(r.pageTitle)}</td>
      <td>${escapeHtml(r.signature)}</td>
      <td>${escapeHtml(r.sheet)}</td>
      <td>${escapeHtml(r.face)}</td>
      <td>${escapeHtml(r.panel)}</td>
      <td><b>${escapeHtml(r.plateCode)}</b></td>
      <td>${r.plateX},${r.plateY} / ${r.plateW}×${r.plateH}mm</td>
      <td>${escapeHtml(r.foldAfterDirection)}</td>
      <td>${r.glyphSources.map(g => `${g.glyph}(${g.sortId})`).join('、') || '—'}</td>
    </tr>`).join('');

  const pageSections = record.pages.map(p => `
    <section class="page" data-page="${p.no}">
      <div class="page-svg">${p.svg}</div>
      <div class="page-caption">P${String(p.no).padStart(2, '0')} · ${escapeHtml(p.title)} ｜ 反查版位 ${record.index.find(i => i.pageId === p.id)?.plateCode ?? '—'}</div>
    </section>`).join('\n');

  const faceSections = record.faces.map(f => `
    <section class="plate-face">
      <h3>${escapeHtml(f.code)} · ${escapeHtml(f.label)}</h3>
      <div class="face-svg">${f.svg}</div>
    </section>`).join('\n');

  const report = record.marginReport as { tradeoffs?: { riddle: string; status: string; marginAfterRaw: number; marginAfterComp: number; printBase: number; printMarginAfterComp: number }[] } | null;
  const reportRows = (report?.tradeoffs ?? []).map(t => `
    <tr><td>${escapeHtml(t.riddle)}</td><td>${t.status}</td><td>${t.marginAfterRaw.toFixed(2)}</td><td>${t.marginAfterComp.toFixed(2)}</td><td>${t.printBase.toFixed(1)}</td><td>${t.printMarginAfterComp.toFixed(1)}</td></tr>`).join('');

  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<title>${escapeHtml(record.title)} · 真实页面与版位索引</title>
<style>
  :root { --ink:#302219; --red:#8b3527; --line:#b4a083; --paper:#f8efd9; }
  * { box-sizing: border-box; }
  body { margin:0; background:#e9dfc8; color:var(--ink); font-family:'Songti SC','Noto Serif CJK SC','SimSun',serif; }
  .cover-head { max-width: 900px; margin: 0 auto; padding: 48px 24px 24px; text-align:center; }
  .cover-head h1 { font-size: 34px; letter-spacing: .12em; margin: 0 0 10px; }
  .cover-head p { color:#6e5e4d; font-size: 14px; }
  .pages { display:flex; flex-wrap:wrap; gap: 22px; justify-content:center; padding: 24px; }
  .page { width: ${pw}mm; background:#fff; box-shadow:0 3px 14px #7a623855; page-break-after: always; break-after: page; }
  .page-svg { width:${pw}mm; height:${ph}mm; }
  .page-svg svg { width:100%; height:100%; display:block; }
  .page-caption { font: 12px/1.6 monospace; color:#6e5e4d; padding:6px 10px; border-top:1px solid #d8c9ad; }
  .index-wrap { max-width: 1180px; margin: 30px auto; padding: 0 20px; }
  h2.section { border-bottom:3px double var(--line); padding-bottom:8px; font-size:24px; }
  table { width:100%; border-collapse:collapse; background:var(--paper); font-size:12.5px; }
  th,td { border:1px solid #c6b394; padding:6px 8px; text-align:left; vertical-align:top; }
  th { background:#412a1d; color:#f2e5c9; }
  .plates { max-width: 1200px; margin: 30px auto; padding: 0 20px 60px; }
  .plate-face { background:var(--paper); border:1px solid var(--line); margin-bottom:22px; padding:12px; overflow:auto; }
  .face-svg svg { width:100%; height:auto; min-width: 640px; }
  .report-table td.num, .report-table td { font-family:monospace; }
  .toolbar { position:sticky; top:0; background:#302219; color:#f5e9cf; padding:10px 18px; display:flex; gap:12px; align-items:center; z-index:10; }
  .toolbar button { min-height:40px; padding:0 18px; border:0; border-radius:3px; background:var(--red); color:#fff9e9; font-size:14px; cursor:pointer; }
  @page { size: ${pw}mm ${ph}mm; margin: 0; }
  @media print {
    body { background:#fff; }
    .toolbar, .index-wrap, .plates, .cover-head { display:none; }
    .pages { padding:0; gap:0; }
    .page { box-shadow:none; width:${pw}mm; }
    .page-caption { display:none; }
  }
</style></head>
<body>
  <div class="toolbar"><strong>字印局 · 机关四则谜面折订册</strong><span>生成于 ${new Date(record.createdAt).toLocaleString('zh-CN')}</span>
    <button onclick="window.print()">打印 / 另存 PDF</button></div>
  <header class="cover-head">
    <h1>机关四则谜面 · 折订小册子</h1>
    <p>过关时间 ${new Date(record.passedAt).toLocaleString('zh-CN')}${record.openedAt ? `｜机关开启 ${new Date(record.openedAt).toLocaleString('zh-CN')}` : ''}</p>
    <p>成品页 ${pw}×${ph}mm ｜ 印张 ${record.plan.stack.length} 张 ｜ 印面 ${record.faces.length} 个 ｜ 锁纹两组</p>
  </header>
  <main class="pages">${pageSections}</main>
  <section class="index-wrap">
    <h2 class="section">每一面反查版位索引</h2>
    <table>
      <thead><tr><th>页序</th><th>页面</th><th>帖</th><th>印张</th><th>印面</th><th>面板</th><th>版位码</th><th>面板坐标(mm)</th><th>折后方向</th><th>字块/符引来源</th></tr></thead>
      <tbody>${indexRows}</tbody>
    </table>
    <h2 class="section" style="margin-top:34px">裁前 / 裁后边距报告</h2>
    <table class="report-table">
      <thead><tr><th>锁纹谜组</th><th>状态</th><th>裁后余量(未补偿)</th><th>补偿后余量</th><th>实测距纸边</th><th>补偿后可印边距</th></tr></thead>
      <tbody>${reportRows || '<tr><td colspan="6">无</td></tr>'}</tbody>
    </table>
  </section>
  <section class="plates">
    <h2 class="section">全部印面拼版（裁切线 / 折线 / 可印边）</h2>
    ${faceSections}
  </section>
</body></html>`;
}
