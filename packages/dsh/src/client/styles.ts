const STYLE_ID = 'docx-polisher-styles'

const CSS_TEXT = `
.dp-root {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  overflow: hidden;
  font-size: 13px;
  color: var(--dsh-text, #1f2937);
  background: var(--dsh-bg, transparent);
  box-sizing: border-box;
}
.dp-root * { box-sizing: border-box; }
.dp-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  background: var(--dsh-surface, rgba(128,128,128,0.05));
  flex-shrink: 0;
}
.dp-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.dp-seg {
  display: inline-flex;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.28));
  border-radius: 7px;
  overflow: hidden;
}
.dp-seg button {
  border: none;
  background: transparent;
  color: inherit;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}
.dp-seg button.active {
  background: #2563eb;
  color: #ffffff;
  font-weight: 500;
}
.dp-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.3));
  background: var(--dsh-surface, rgba(128,128,128,0.06));
  color: inherit;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.dp-btn:hover { opacity: 0.88; }
.dp-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.dp-btn-primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
  font-weight: 500;
}
.dp-btn-danger {
  border-color: rgba(220, 38, 38, 0.45);
  color: #dc2626;
}
.dp-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.25));
  background: var(--dsh-surface, rgba(128,128,128,0.08));
}
.dp-badge-good { color: #15803d; background: rgba(22, 163, 74, 0.12); border-color: rgba(22, 163, 74, 0.35); }
.dp-badge-warn { color: #b45309; background: rgba(217, 119, 6, 0.12); border-color: rgba(217, 119, 6, 0.35); }
.dp-badge-err { color: #b91c1c; background: rgba(220, 38, 38, 0.12); border-color: rgba(220, 38, 38, 0.35); }
.dp-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 14px;
  position: relative;
}
.dp-card {
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.24));
  border-radius: 10px;
  padding: 12px;
  background: var(--dsh-surface, rgba(128,128,128,0.04));
  margin-bottom: 12px;
}
.dp-card-title {
  font-size: 13px;
  font-weight: 600;
  margin: 0 0 8px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dp-input, .dp-select {
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.32));
  background: var(--dsh-bg, rgba(255,255,255,0.04));
  color: inherit;
  font-size: 12px;
  width: 100%;
}
.dp-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.dp-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.dp-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.dp-field label {
  display: block;
  font-size: 11px;
  opacity: 0.75;
  margin-bottom: 4px;
}
.dp-template-card {
  text-align: left;
  padding: 10px;
  border-radius: 9px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.28));
  background: var(--dsh-surface, rgba(128,128,128,0.04));
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.dp-template-card.active {
  border-color: #2563eb;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
}
.dp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.dp-table th, .dp-table td {
  padding: 6px 6px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.2));
  text-align: left;
}
.dp-preview-canvas {
  background: #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  user-select: text;
  -webkit-user-select: text;
}
.dp-preview-canvas .docx-wrapper {
  background: transparent !important;
  padding: 0 !important;
  user-select: text !important;
  -webkit-user-select: text !important;
}
.dp-preview-canvas .docx-wrapper * {
  user-select: text !important;
  -webkit-user-select: text !important;
}
.dp-preview-canvas .docx-wrapper section.docx {
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.14) !important;
  margin-bottom: 16px !important;
}
.dp-preview-canvas .docx-wrapper del {
  color: #b91c1c !important;
  background: rgba(254, 226, 226, 0.85) !important;
  text-decoration: line-through !important;
  text-decoration-color: #dc2626 !important;
}
.dp-preview-canvas .docx-wrapper ins {
  color: #1d4ed8 !important;
  background: rgba(219, 234, 254, 0.85) !important;
  text-decoration: underline !important;
  text-decoration-color: #2563eb !important;
}
.dp-docx-stage {
  width: 100%;
  overflow-x: auto;
  display: flex;
  justify-content: center;
}
.dp-rev-workspace {
  flex: 1;
  min-height: 0;
  display: flex;
  width: 100%;
  overflow: hidden;
  position: relative;
}
.dp-rev-main-scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow: auto;
  padding: 14px;
  position: relative;
}
.dp-rev-margin-pane {
  width: 332px;
  flex-shrink: 0;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-left: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  background: var(--dsh-surface, #f8fafc);
}
.dp-rev-margin-head {
  flex-shrink: 0;
  padding: 10px 12px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.2));
  background: var(--dsh-bg, #ffffff);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dp-rev-margin-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dp-rev-shell {
  display: flex;
  gap: 14px;
  width: 100%;
  align-items: flex-start;
}
.dp-rev-main {
  flex: 1;
  min-width: 0;
}
.dp-rev-margin {
  width: 310px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
@media (max-width: 860px) {
  .dp-rev-workspace { flex-direction: column; }
  .dp-rev-margin-pane {
    width: 100%;
    height: 42%;
    border-left: none;
    border-top: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  }
  .dp-rev-shell { flex-direction: column; }
  .dp-rev-margin { width: 100%; }
}
.dp-preview-canvas .docx-wrapper p.dp-linked-para {
  cursor: pointer;
  border-radius: 3px;
  transition: background-color 140ms ease, box-shadow 140ms ease;
}
.dp-preview-canvas .docx-wrapper p.dp-linked-para:hover {
  background-color: rgba(37, 99, 235, 0.06);
}
.dp-preview-canvas .docx-wrapper p.dp-linked-para-active {
  background-color: rgba(37, 99, 235, 0.09);
  box-shadow: -3px 0 0 0 #2563eb;
}
.dp-word-paper {
  width: 100%;
  background: #ffffff;
  color: #111827;
  border-radius: 6px;
  padding: 32px 38px;
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.12);
  user-select: text;
}
.dp-rev-para {
  position: relative;
  padding: 6px 10px 6px 14px;
  margin: 4px 0;
  border-radius: 4px;
  line-height: 1.85;
  border-left: 3px solid transparent;
}
.dp-rev-para.has-change {
  border-left-color: #dc2626;
  background: rgba(254, 242, 242, 0.45);
}
.dp-rev-para.has-draft {
  border-left-color: #2563eb;
  background: rgba(239, 246, 255, 0.55);
}
.dp-w-del {
  color: #b91c1c;
  background: #fee2e2;
  text-decoration: line-through;
  text-decoration-color: #dc2626;
  padding: 0 2px;
  border-radius: 2px;
}
.dp-w-ins {
  color: #1d4ed8;
  background: #dbeafe;
  text-decoration: underline;
  text-decoration-color: #2563eb;
  padding: 0 2px;
  border-radius: 2px;
}
.dp-w-ins-saved {
  color: #15803d;
  background: #dcfce7;
  text-decoration: underline;
  text-decoration-color: #16a34a;
  padding: 0 2px;
  border-radius: 2px;
}
.dp-split-grid {
  width: 100%;
  background: #ffffff;
  color: #111827;
  border-radius: 6px;
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.12);
  overflow: hidden;
  user-select: text;
}
.dp-split-head {
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: #f1f5f9;
  border-bottom: 1px solid #cbd5e1;
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}
.dp-split-head > div { padding: 8px 14px; }
.dp-split-head > div:first-child { border-right: 1px solid #cbd5e1; }
.dp-split-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-bottom: 1px solid #e2e8f0;
}
.dp-split-row.changed { background: #f8fafc; }
.dp-split-cell {
  padding: 10px 14px;
  line-height: 1.75;
  font-size: 13.5px;
  word-break: break-word;
}
.dp-split-cell:first-child { border-right: 1px solid #e2e8f0; }
.dp-margin-card {
  background: #ffffff;
  color: #111827;
  border: 1px solid #cbd5e1;
  border-left: 3px solid #2563eb;
  border-radius: 8px;
  padding: 9px 10px;
  font-size: 12px;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);
  transition: border-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease;
}
.dp-margin-card:hover {
  border-color: #93c5fd;
}
.dp-margin-card.is-active {
  border-color: #2563eb;
  border-left-width: 4px;
  background: #eff6ff;
  box-shadow: 0 3px 12px rgba(37, 99, 235, 0.16);
}
.dp-margin-card.saved-comment {
  border-left-color: #d97706;
  background: #fffbeb;
}
.dp-margin-card.saved-comment.is-active {
  border-color: #d97706;
  background: #fef3c7;
  box-shadow: 0 3px 12px rgba(217, 119, 6, 0.16);
}
.dp-btn-xs {
  padding: 2px 7px;
  font-size: 11px;
  border-radius: 5px;
}
.dp-sync-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.3));
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.dp-sync-pill.active {
  background: rgba(37, 99, 235, 0.12);
  border-color: rgba(37, 99, 235, 0.45);
  color: #1d4ed8;
  font-weight: 500;
}
.dp-structured-page {
  width: 100%;
  max-width: 780px;
  background: #ffffff;
  color: #111827;
  border-radius: 6px;
  padding: 36px 44px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}
.dp-para {
  position: relative;
  padding: 5px 8px;
  margin: 2px 0;
  border-radius: 5px;
  line-height: 1.75;
  border-left: 3px solid transparent;
}
.dp-para:hover { background: rgba(37, 99, 235, 0.04); }
.dp-para-error { border-left-color: #dc2626; background: rgba(220, 38, 38, 0.04); }
.dp-para-warning { border-left-color: #d97706; background: rgba(217, 119, 6, 0.04); }
.dp-para-meta {
  font-size: 10px;
  color: #6b7280;
  user-select: none;
  margin-bottom: 2px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.dp-comment-pill {
  font-size: 11px;
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
  border-radius: 5px;
  padding: 3px 7px;
  margin-top: 4px;
  user-select: none;
}
.dp-popover-bar {
  position: fixed;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 7px;
  border-radius: 10px;
  background: #ffffff;
  color: #111827;
  border: 1px solid rgba(15, 23, 42, 0.18);
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.24);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 12px;
}
.dp-popover-card {
  position: fixed;
  z-index: 2147483001;
  width: min(460px, calc(100vw - 24px));
  max-height: min(520px, calc(100vh - 32px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  background: #ffffff;
  color: #111827;
  border: 1px solid rgba(15, 23, 42, 0.2);
  box-shadow: 0 18px 44px rgba(15, 23, 42, 0.3);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 13px;
}
.dp-popover-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  cursor: move;
  user-select: none;
}
.dp-popover-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dp-popover-footer {
  flex-shrink: 0;
  padding: 9px 12px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.dp-dual-word {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  width: 100%;
  height: 100%;
  min-height: 0;
}
@media (max-width: 960px) {
  .dp-dual-word { grid-template-columns: 1fr; }
}
.dp-dual-pane {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border: 1px solid var(--dsh-border, rgba(128,128,128,0.28));
  border-radius: 8px;
  background: #e5e7eb;
  overflow: hidden;
}
.dp-dual-head {
  flex-shrink: 0;
  padding: 7px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #1e293b;
  background: #f1f5f9;
  border-bottom: 1px solid #cbd5e1;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.dp-dual-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px;
  user-select: text;
}
@keyframes dpFlashPulse {
  0% { background: rgba(250, 204, 21, 0.55); box-shadow: 0 0 0 3px rgba(234, 179, 8, 0.6); }
  70% { background: rgba(250, 204, 21, 0.25); box-shadow: 0 0 0 2px rgba(234, 179, 8, 0.35); }
  100% { background: transparent; box-shadow: none; }
}
.dp-flash-target {
  animation: dpFlashPulse 2.2s ease-out;
  border-radius: 4px;
}
.dp-diff-box {
  padding: 8px 10px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 13px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-word;
}
.dp-diff-del {
  background: #fee2e2;
  color: #991b1b;
  text-decoration: line-through;
  padding: 0 2px;
  border-radius: 3px;
}
.dp-diff-ins {
  background: #dcfce7;
  color: #166534;
  padding: 0 2px;
  border-radius: 3px;
}
.dp-status-banner {
  padding: 7px 12px;
  font-size: 12px;
  border-bottom: 1px solid var(--dsh-border, rgba(128,128,128,0.22));
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
`

export function ensurePolisherStyles(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS_TEXT
  document.head.appendChild(style)
}
