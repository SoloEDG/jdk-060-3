import { useState } from 'react';
import { Archive, Download, FileJson, FileCode2, Printer, Trash2, FolderOpen, BadgeCheck, LockKeyhole, Sparkles, ScrollText } from 'lucide-react';
import { RIDDLES } from '../model/content';
import { buildIndexJson, buildStandaloneHtml } from '../model/exportBook';
import { downloadText } from '../model/geometry';
import type { BookRecord, Diagnosis, Plan, WorkshopState } from '../model/types';
import type { Action } from '../../app/session';

function RecordGallery({ record }: { record: BookRecord }) {
  const [showIndex, setShowIndex] = useState(true);
  return (
    <div className="record-detail">
      <div className="record-pages">
        {record.pages.map(p => (
          <figure className="record-page" key={p.id}>
            <div className="record-page-svg" dangerouslySetInnerHTML={{ __html: p.svg }} />
            <figcaption>P{String(p.no).padStart(2, '0')} · {p.title}</figcaption>
          </figure>
        ))}
      </div>
      <div className="record-tools">
        <button type="button" className="btn" onClick={() => downloadText(`字印局-版位索引-${record.id}.json`, buildIndexJson(record), 'application/json')}>
          <FileJson size={16} /> 下载反查索引 JSON
        </button>
        <button type="button" className="btn primary" onClick={() => downloadText(`字印局-机关四则小册子-${record.id}.html`, buildStandaloneHtml(record), 'text/html')}>
          <FileCode2 size={16} /> 下载自包含小册子 HTML
        </button>
        <button type="button" className="btn" onClick={() => {
          const w = window.open('', '_blank');
          if (w) { w.document.write(buildStandaloneHtml(record)); w.document.close(); setTimeout(() => w.print(), 600); }
        }}>
          <Printer size={16} /> 打印 / 另存 PDF
        </button>
        <button type="button" className="btn ghost" onClick={() => setShowIndex(v => !v)}>
          <ScrollText size={16} /> {showIndex ? '收起' : '查看'}版位反查索引
        </button>
      </div>
      {showIndex && (
        <div className="index-table-wrap">
          <table className="index-table">
            <thead>
              <tr>
                <th>页序</th><th>真实页面</th><th>帖</th><th>印张</th><th>印面</th><th>面板</th><th>版位码</th><th>面板坐标 mm</th><th>折后方向</th><th>字块/符引</th>
              </tr>
            </thead>
            <tbody>
              {record.index.map(r => (
                <tr key={r.pageId}>
                  <td className="mono">P{String(r.pageNo).padStart(2, '0')}</td>
                  <td>{r.pageTitle}</td>
                  <td>{r.signature}</td>
                  <td>{r.sheet}</td>
                  <td>{r.face}</td>
                  <td>{r.panel}</td>
                  <td><b className="plate-code">{r.plateCode}</b></td>
                  <td className="mono">{r.plateX},{r.plateY} / {r.plateW}×{r.plateH}</td>
                  <td>{r.foldAfterDirection}</td>
                  <td className="glyph-src">{r.glyphSources.map(g => `${g.glyph}·${g.sortId === '—' ? '符引' : g.sortId}`).join(' / ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MechanismConsole({ record, state, dispatch }: { record: BookRecord; state: WorkshopState; dispatch: React.Dispatch<Action> }) {
  const opened = state.opened || Boolean(record.openedAt);
  return (
    <section className={'panel mechanism ' + (opened ? 'opened' : '')}>
      <div className="panel-head">
        <h2><LockKeyhole size={18} /> 正式机关 · 同一装订结果</h2>
        <span>{opened ? '机关已开' : '待合拢双锁'}</span>
      </div>
      <p className="note">
        试装翻页与正式机关调用的是同一份装订计划与已保存册页（{record.id}）。两组锁纹在展开处精确对接、四则谜句页序方向无误后，方可落印开启。
      </p>
      <div className="mechanism-riddles">
        {RIDDLES.map((r, i) => (
          <div key={r.id} className={'mech-riddle ' + (opened ? 'unlocked' : '')} style={{ animationDelay: `${i * 160}ms` }}>
            <span className="mech-no">{String(r.no).padStart(2, '0')}</span>
            <div><strong>{r.title}</strong><small>{r.place}</small></div>
            <b className="mech-answer">{r.answer}</b>
            {opened ? <BadgeCheck size={18} /> : <LockKeyhole size={16} />}
          </div>
        ))}
      </div>
      {!opened ? (
        <button type="button" className="btn primary wide big" onClick={() => {
          dispatch({ type: 'opened', value: true });
          dispatch({ type: 'record-save', record: { ...record, openedAt: new Date().toISOString() } });
        }}>
          <Sparkles size={18} /> 合拢两组锁纹 · 开动正式机关
        </button>
      ) : (
        <div className="mechanism-opened">
          <Sparkles size={20} />
          <div>
            <strong>册匣开启 · 四则谜面已成折订小册子</strong>
            <p>{RIDDLES[3].unlock} 真实页面与每一面的版位反查索引已随册留存，可随时导出 HTML / JSON / PDF。</p>
          </div>
        </div>
      )}
    </section>
  );
}

export function ArchivePanel({ state, dispatch, plan, diagnosis, onArchive }: {
  state: WorkshopState; dispatch: React.Dispatch<Action>; plan: Plan; diagnosis: Diagnosis; onArchive: () => void;
}) {
  const canArchive = diagnosis.overallPass && state.inspected;
  const active = state.records.find(r => r.id === state.activeRecordId) ?? state.records[0] ?? null;

  return (
    <div className="archive-stage">
      <section className={'panel archive-gate ' + (canArchive ? 'ready' : '')}>
        <div className="panel-head"><h2><Archive size={18} /> 封册归档 · 保留真实页面与版位索引</h2><span>{state.records.length} 册已藏</span></div>
        <div className="archive-gate-body">
          <div>
            <p>过关后把当前小册子的 <b>{plan.pages.length} 个真实页面 SVG</b>、<b>{plan.faces.length} 个印面拼版</b> 与 <b>{plan.pages.length} 行反查索引</b> 存入册库（浏览器本地），并可导出自包含 HTML 与 JSON。</p>
            {!canArchive && (
              <ul className="gate-todo">
                {!diagnosis.overallPass && <li>装订/裁边检查未全部通过：{diagnosis.blockers.join('、') || '见裁齐取舍页'}</li>}
                {!state.inspected && <li>尚未完成「试装翻页」逐面校验（装订检视页）</li>}
              </ul>
            )}
          </div>
          <button type="button" className="btn primary big" disabled={!canArchive} onClick={onArchive}>
            <Archive size={18} /> {state.activeRecordId && state.records.some(r => r.id === state.activeRecordId) ? '重新封册保存当前结果' : '过关封册 · 保存页面与索引'}
          </button>
        </div>
      </section>

      {state.records.length > 0 && (
        <section className="panel record-list-panel">
          <div className="panel-head"><h2><FolderOpen size={18} /> 册库</h2><span>点击「调阅」恢复该册的全部设置与页面</span></div>
          <div className="record-list">
            {state.records.map(r => (
              <div key={r.id} className={'record-item' + (active?.id === r.id ? ' active' : '')}>
                <span className="record-seal"><Archive size={18} /></span>
                <div className="record-meta">
                  <strong>{r.title}</strong>
                  <small>封存 {new Date(r.passedAt).toLocaleString('zh-CN')} ｜ {r.pages.length} 页 ｜ {r.faces.length} 面 ｜ {r.index.length} 条索引{r.openedAt ? ' ｜ 机关已开' : ''}</small>
                </div>
                <div className="record-actions">
                  <button type="button" className="btn small" onClick={() => dispatch({ type: 'record-open', record: r })}><FolderOpen size={14} /> 调阅</button>
                  <button type="button" className="icon-btn danger" aria-label="删除该册" onClick={() => dispatch({ type: 'record-delete', id: r.id })}><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {active && (
        <>
          <RecordGallery record={active} />
          <MechanismConsole record={active} state={state} dispatch={dispatch} />
        </>
      )}
    </div>
  );
}
