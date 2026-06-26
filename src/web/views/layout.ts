import { escapeHtml } from "./helpers";

type ThreePanelContent = {
  activeTab: "journal" | "projects" | "calendar";
  panel1: string;
  panel2: string;
  panel3: string;
};

type SingleContent = {
  body: string;
  activeTab?: "calendar";
};

type FullWidthContent = {
  fullBody: string;
  activeTab: "calendar";
};

type LayoutContent = ThreePanelContent | SingleContent | FullWidthContent;

function isThreePanel(c: LayoutContent): c is ThreePanelContent {
  return "panel1" in c;
}

function isFullWidth(c: LayoutContent): c is FullWidthContent {
  return "fullBody" in c;
}

export function renderLayout(title: string, content: LayoutContent): string {
  const activeTab = isThreePanel(content)
    ? content.activeTab
    : isFullWidth(content)
      ? content.activeTab
      : (content as SingleContent).activeTab;
  const journalActive = activeTab === "journal";
  const projectsActive = activeTab === "projects";
  const calendarActive = activeTab === "calendar";

  let bodyHtml: string;
  if (isThreePanel(content)) {
    bodyHtml = `
      <div class="panels">
        <div class="panel panel-index" id="panel-index">${content.panel1}</div>
        <div class="panel panel-entries" id="panel-entries">${content.panel2}</div>
        <div class="panel panel-detail" id="panel-detail">${content.panel3}</div>
      </div>`;
  } else if (isFullWidth(content)) {
    bodyHtml = `<div class="full-content">${content.fullBody}</div>`;
  } else {
    bodyHtml = `<div class="single-content">${content.body}</div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <script src="https://unpkg.com/htmx.org@2.0.4"></script>
  <script>
    // Apply the persisted (or system) theme before first paint to avoid a flash.
    // Runs once on full load; HTMX swaps body fragments and never re-runs <head>.
    (function () {
      try {
        var t = localStorage.getItem('theme');
        if (t !== 'light' && t !== 'dark') {
          t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        document.documentElement.setAttribute('data-theme', t);
        var clw = localStorage.getItem('calLabelW');
        if (clw) document.documentElement.style.setProperty('--cal-label-w', clw);
      } catch (e) {
        document.documentElement.setAttribute('data-theme',
          window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      }
    })();
  </script>
  <style>
    :root {
      color-scheme: light;
      /* Palette primitives — DataRobot cool neutrals + purple accent */
      --dr-neutral-0: #ffffff;
      --dr-neutral-50: #fafafc;
      --dr-neutral-100: #f4f4f7;
      --dr-neutral-200: #e6e6ec;
      --dr-neutral-300: #d4d4dd;
      --dr-neutral-400: #a0a0ad;
      --dr-neutral-500: #71717f;
      --dr-neutral-600: #52525e;
      --dr-neutral-700: #3a3a44;
      --dr-neutral-800: #26262e;
      --dr-neutral-900: #16161d;
      --dr-purple-100: #f0edff;
      --dr-purple-500: #7b61ff;
      --dr-purple-600: #6b54d6;
      --dr-purple-700: #5847bf;
      --dr-green-500: #16a34a;
      --dr-red-500: #dc2626;
      --dr-yellow-500: #ca8a04;

      /* Semantic role tokens — light theme (default) */
      --bg: var(--dr-neutral-0);
      --surface: var(--dr-neutral-50);
      --surface-2: var(--dr-neutral-100);
      --border: var(--dr-neutral-200);
      --border-subtle: var(--dr-neutral-100);
      --text: var(--dr-neutral-900);
      --text-secondary: var(--dr-neutral-800);
      --text-muted: var(--dr-neutral-600);
      --text-faint: var(--dr-neutral-500);
      --text-ghost: var(--dr-neutral-400);
      --accent: var(--dr-purple-600);
      --accent-strong: var(--dr-purple-700);
      --accent-tint: var(--dr-purple-100);
      --accent-fg: #ffffff;
      --success: var(--dr-green-500);
      --warning: var(--dr-yellow-500);
      --danger: var(--dr-red-500);
      --link: var(--accent);
      --mark-bg: #fde68a;
      --mark-fg: var(--dr-neutral-900);
      --ring: var(--dr-purple-500);
      --cal-label-w: 200px;

      --font-sans: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      --font-mono: ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace;
    }

    /* Dark theme — overrides semantic role tokens only */
    [data-theme="dark"] {
      color-scheme: dark;
      --bg: var(--dr-neutral-900);
      --surface: var(--dr-neutral-800);
      --surface-2: var(--dr-neutral-700);
      --border: var(--dr-neutral-700);
      --border-subtle: var(--dr-neutral-800);
      --text: var(--dr-neutral-100);
      --text-secondary: var(--dr-neutral-200);
      --text-muted: #c4c4cf;
      --text-faint: var(--dr-neutral-400);
      --text-ghost: var(--dr-neutral-500);
      --accent: #9a85ff;
      --accent-strong: #c9bdff;
      --accent-tint: #2a2540;
      --accent-fg: var(--dr-neutral-900);
      --success: #4ade80;
      --warning: #fbbf24;
      --danger: #f87171;
      --mark-bg: #6f5f1c;
      --mark-fg: #fff7d6;
      --ring: #9a85ff;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { height: 100%; overflow: hidden; }
    body {
      font-family: var(--font-sans);
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      display: flex;
      flex-direction: column;
    }

    /* Top bar */
    .top-bar {
      display: flex;
      align-items: center;
      padding: 0 20px;
      border-bottom: 1px solid var(--border);
      background: var(--bg);
      flex-shrink: 0;
      height: 44px;
    }
    .top-bar .logo {
      font-weight: 700;
      font-size: 15px;
      color: var(--text);
      font-family: var(--font-sans);
      margin-right: 32px;
      text-decoration: none;
    }
    .top-bar nav { display: flex; gap: 0; height: 100%; }
    .top-bar nav a {
      font-size: 13px;
      color: var(--text-faint);
      text-decoration: none;
      padding: 0 16px;
      display: flex;
      align-items: center;
      height: 100%;
      border-bottom: 2px solid transparent;
    }
    .top-bar nav a:hover { color: var(--text-muted); }
    .top-bar nav a.active {
      font-weight: 600;
      color: var(--accent);
      border-bottom-color: var(--accent);
    }
    .top-bar .spacer { flex: 1; }
    .top-bar .search-field {
      background: var(--surface);
      border: none;
      border-radius: 5px;
      padding: 6px 12px;
      font-size: 12px;
      color: var(--text);
      width: 180px;
      font-family: var(--font-sans);
    }
    .top-bar .search-field::placeholder { color: var(--text-ghost); }
    .top-bar .search-field:focus { outline: 1px solid var(--border); }
    .top-bar .settings-link {
      width: 28px;
      height: 28px;
      border-radius: 5px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-ghost);
      text-decoration: none;
      font-size: 16px;
      margin-left: 8px;
    }
    .top-bar .settings-link:hover { color: var(--text-muted); background: var(--surface); }
    .theme-toggle {
      width: 28px;
      height: 28px;
      border-radius: 5px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-ghost);
      background: none;
      border: none;
      cursor: pointer;
      font-size: 15px;
      margin-left: 4px;
    }
    .theme-toggle:hover { color: var(--text-muted); background: var(--surface); }

    /* Three-panel layout */
    .panels {
      display: flex;
      flex: 1;
      overflow: hidden;
    }
    .panel { overflow-y: auto; }
    .panel-index {
      width: 200px;
      background: var(--surface);
      border-right: 1px solid var(--border);
      flex-shrink: 0;
      padding: 12px 0;
    }
    .panel-entries {
      width: 400px;
      border-right: 1px solid var(--border);
      flex-shrink: 0;
      padding: 20px;
    }
    .panel-detail {
      flex: 1;
      padding: 20px 24px;
      position: relative;
    }
    .panel-dismiss {
      position: absolute;
      top: 12px;
      right: 16px;
      font-size: 18px;
      color: var(--text-ghost);
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 4px;
      line-height: 1;
    }
    .panel-dismiss:hover {
      color: var(--text-muted);
      background: var(--surface);
    }

    /* Single content (search, settings) */
    .single-content {
      flex: 1;
      max-width: 720px;
      margin: 0 auto;
      padding: 32px 24px;
      overflow-y: auto;
    }

    /* Index panel items */
    .index-section-label {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-ghost);
      padding: 8px 14px 4px;
    }
    .index-item {
      padding: 8px 14px;
      margin: 0 6px 2px;
      border-radius: 5px;
      cursor: pointer;
      text-decoration: none;
      display: block;
      color: inherit;
    }
    .index-item:hover { background: rgba(0,0,0,0.03); }
    .index-item.selected { background: var(--accent-tint); }
    .index-item-title {
      font-size: 13px;
      color: var(--text-muted);
    }
    .index-item.selected .index-item-title {
      font-weight: 600;
      color: var(--text);
    }
    .index-item-sub {
      font-size: 11px;
      color: var(--text-ghost);
      margin-top: 2px;
    }
    .index-item.selected .index-item-sub { color: var(--text-faint); }

    /* Entry cards in panel 2 */
    .entry-card {
      padding: 14px;
      margin-bottom: 12px;
      border-radius: 6px;
      cursor: pointer;
      text-decoration: none;
      display: block;
      color: inherit;
    }
    .entry-card:hover { background: var(--surface); }
    .entry-card.selected { background: var(--accent-tint); }
    .entry-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-ghost);
      margin-bottom: 4px;
    }
    .entry-headline {
      font-size: 15px;
      font-weight: 600;
      color: var(--text);
      font-family: var(--font-sans);
      margin-bottom: 6px;
    }
    .entry-summary {
      font-size: 13px;
      color: var(--text-muted);
      line-height: 1.5;
      font-weight: 300;
    }
    .entry-tags {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 6px;
    }
    .entry-tag {
      font-size: 10px;
      padding: 1px 6px;
      background: var(--accent-tint);
      border-radius: 3px;
      color: var(--accent-strong);
    }
    .entry-card.selected .entry-tag { background: var(--surface-2); }
    .entry-stats {
      font-size: 11px;
      color: var(--text-ghost);
      margin-top: 6px;
    }
    .entry-questions-label {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-ghost);
      margin-top: 8px;
    }
    .entry-questions {
      margin-top: 4px;
      padding-left: 14px;
      font-size: 12px;
      color: var(--text-faint);
      line-height: 1.5;
    }
    .entry-questions li {
      margin-bottom: 2px;
      list-style-type: '→ ';
    }

    /* Conversation transcript */
    .conversation-nav {
      font-size: 11px;
      color: var(--text-ghost);
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border-subtle);
    }
    .conversation-nav a {
      color: var(--text-ghost);
      text-decoration: underline;
      cursor: pointer;
    }
    .msg {
      padding: 10px 14px;
      border-radius: 8px;
      margin-bottom: 6px;
    }
    .msg-user { background: var(--surface); }
    .msg-speaker-change { margin-top: 14px; }
    .msg-meta {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 4px;
    }
    .msg-label {
      font-weight: 700;
      font-size: 13px;
      color: var(--text);
      overflow-wrap: anywhere;
    }
    .msg-time {
      font-size: 11px;
      color: var(--text-ghost);
    }
    .msg-body {
      font-size: 14px;
      line-height: 1.6;
      overflow-wrap: break-word;
    }
    .msg-user .msg-body { color: var(--text-secondary); }
    .msg-claude .msg-body { color: var(--text-muted); }

    /* Session footer */
    .session-footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid var(--border-subtle);
    }
    .session-footer-resume {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .session-footer-resume code {
      font-size: 12px;
      color: var(--text-faint);
      background: var(--surface);
      padding: 4px 8px;
      border-radius: 4px;
      user-select: all;
    }
    .copy-btn {
      font-size: 11px;
      padding: 2px 8px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 3px;
      color: var(--text-ghost);
      cursor: pointer;
    }
    .copy-btn:hover {
      color: var(--text-muted);
      border-color: var(--text-ghost);
    }
    .session-footer-source {
      font-size: 11px;
      color: var(--text-ghost);
    }

    /* Search page */
    .search-box {
      width: 100%;
      padding: 10px 14px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--text);
      font-size: 14px;
      font-family: var(--font-sans);
      margin-bottom: 24px;
    }
    .search-box:focus { border-color: var(--accent); }
    mark { background: var(--mark-bg); color: var(--mark-fg); padding: 1px 2px; border-radius: 2px; }

    /* Settings page */
    .settings-group { margin-bottom: 24px; }
    .settings-label {
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
      margin-bottom: 6px;
    }
    .settings-help {
      font-size: 12px;
      color: var(--text-ghost);
      margin-bottom: 8px;
    }
    .settings-input {
      width: 100%;
      padding: 8px 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 5px;
      color: var(--text);
      font-size: 13px;
      font-family: var(--font-sans);
    }
    .settings-input:focus { border-color: var(--accent); }
    textarea.settings-input { min-height: 80px; resize: vertical; }
    .settings-btn {
      padding: 8px 20px;
      background: var(--accent);
      color: var(--accent-fg);
      border: none;
      border-radius: 5px;
      font-size: 13px;
      cursor: pointer;
      font-family: var(--font-sans);
    }
    .settings-btn:hover { opacity: 0.85; }
    .settings-btn-secondary {
      padding: 6px 14px;
      background: var(--surface);
      color: var(--text-muted);
      border: 1px solid var(--border);
      border-radius: 5px;
      font-size: 12px;
      cursor: pointer;
      font-family: var(--font-sans);
    }
    .settings-btn-secondary:hover { border-color: var(--text-ghost); color: var(--text); }
    .settings-btn-danger {
      padding: 6px 14px;
      background: none;
      color: var(--text-ghost);
      border: 1px solid var(--border);
      border-radius: 5px;
      font-size: 12px;
      cursor: pointer;
      font-family: var(--font-sans);
    }
    .settings-btn-danger:hover { border-color: var(--danger); color: var(--danger); }

    /* Remote source cards */
    .remote-source-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 14px;
      margin-bottom: 10px;
    }
    .remote-source-fields {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 10px;
      margin-bottom: 10px;
    }
    .remote-source-field { display: flex; flex-direction: column; gap: 4px; }
    .remote-source-field-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-faint);
    }
    .remote-source-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
    }
    .remote-source-toggle {
      font-size: 12px;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
    }
    .connection-status { font-size: 12px; }
    .connection-ok { color: var(--success); }
    .connection-error { color: var(--danger); font-size: 11px; }

    /* Sync status */
    .sync-status-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 12px 14px;
      font-size: 12px;
      color: var(--text-muted);
    }
    .sync-status-spinner {
      color: var(--text-faint);
      font-style: italic;
    }
    .sync-results {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 6px;
    }
    .sync-result-ok { color: var(--success); }
    .sync-result-error { color: var(--danger); }
    .sync-stats {
      font-size: 12px;
      color: var(--text-faint);
      margin-top: 4px;
    }
    .sync-stats:first-child { margin-top: 0; }
    .entry-card-pending {
      opacity: 0.6;
      cursor: default;
    }
    @keyframes pulse-fade {
      0%, 100% { opacity: 0.6; }
      50% { opacity: 0.3; }
    }
    .entry-card-pending { animation: pulse-fade 2s ease-in-out infinite; }

    /* Full-width content (calendar) */
    .full-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* Calendar toolbar */
    .calendar-toolbar {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 8px 20px;
      border-bottom: 1px solid var(--border);
      background: var(--bg);
      flex-shrink: 0;
    }
    .calendar-period {
      font-weight: 600;
      font-family: var(--font-sans);
      font-size: 15px;
      min-width: 0;
    }
    .calendar-arrows {
      display: flex;
      gap: 2px;
    }
    .calendar-arrows a {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: 5px;
      color: var(--text-faint);
      text-decoration: none;
      font-size: 14px;
    }
    .calendar-arrows a:hover {
      color: var(--text);
      background: var(--surface);
    }
    .calendar-mode-toggle { display: flex; gap: 0; }
    .calendar-mode-toggle a {
      padding: 3px 10px;
      font-size: 11px;
      border: 1px solid var(--border);
      color: var(--text-faint);
      text-decoration: none;
    }
    .calendar-mode-toggle a:first-child { border-radius: 4px 0 0 4px; }
    .calendar-mode-toggle a:last-child { border-radius: 0 4px 4px 0; border-left: none; }
    .calendar-mode-toggle a.active {
      background: var(--accent);
      color: var(--accent-fg);
      border-color: var(--accent);
    }

    /* Gantt grid */
    .gantt-wrap {
      flex: 1;
      overflow: auto;
    }
    .gantt-grid {
      display: grid;
      gap: 1px 0;
      min-width: 100%;
    }
    .gantt-header {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-ghost);
      padding: 8px 4px;
      text-align: center;
      text-decoration: none;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      border-right: 1px solid var(--border-subtle);
      position: sticky;
      top: 0;
      z-index: 1;
    }
    .gantt-header:hover { color: var(--text-muted); }
    .gantt-header:last-child { border-right: none; }
    .gantt-header-today { color: var(--text); font-weight: 700; }
    .gantt-corner {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      border-right: 1px solid var(--border);
      position: sticky;
      top: 0;
      left: 0;
      z-index: 2;
    }
    .gantt-resize {
      position: absolute;
      top: 0;
      right: -3px;
      width: 7px;
      height: 100%;
      cursor: col-resize;
      z-index: 3;
      touch-action: none;
    }
    .gantt-resize:hover { background: var(--accent); opacity: 0.4; }
    .gantt-label {
      font-size: 12px;
      color: var(--text-muted);
      text-decoration: none;
      padding: 6px 12px;
      background: var(--surface);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      display: flex;
      align-items: center;
      gap: 6px;
      border-right: 1px solid var(--border);
      position: sticky;
      left: 0;
      z-index: 1;
    }
    .gantt-label:hover { color: var(--text); }
    .gantt-label-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .gantt-cell {
      background: var(--bg);
      padding: 4px 0;
      min-height: 34px;
      border-bottom: 1px solid var(--border-subtle);
    }
    .gantt-bar {
      display: block;
      height: 100%;
      min-height: 26px;
      border-radius: 0;
      opacity: 0.8;
      text-decoration: none;
    }
    .gantt-bar:hover { opacity: 1; }
    .gantt-bar-single { border-radius: 4px; margin: 0 3px; }
    .gantt-bar-start { border-radius: 4px 0 0 4px; margin-left: 3px; }
    .gantt-bar-end { border-radius: 0 4px 4px 0; margin-right: 3px; }
    .gantt-bar-mid { border-radius: 0; }

    /* Misc */
    .page-title {
      font-size: 18px;
      font-weight: 700;
      color: var(--text);
      font-family: var(--font-sans);
      margin-bottom: 20px;
    }
    .empty-state {
      color: var(--text-ghost);
      font-size: 14px;
      padding: 40px 20px;
      text-align: center;
    }
    code {
      background: var(--surface);
      padding: 2px 5px;
      border-radius: 3px;
      font-size: 0.9em;
      font-family: var(--font-mono);
    }
    a { color: var(--link); }
    a:hover { color: var(--text); }

    /* Accessibility */
    :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; border-radius: 2px; }
    @media (prefers-reduced-motion: reduce) {
      .entry-card-pending { animation: none; }
    }

    /* Responsive — below 768px stack the panels into one scrolling column.
       ponytail: stacked-scroll is the lazy mobile layout; upgrade to a CSS
       checkbox/<details> drawer (detail as the page, slide-in nav) if mobile use grows. */
    @media (max-width: 768px) {
      html, body { height: auto; overflow: visible; }
      .top-bar { height: auto; flex-wrap: wrap; padding: 8px 12px; }
      .top-bar .logo { margin-right: 16px; }
      .top-bar form { flex: 1; }
      .top-bar .search-field { width: 100%; }
      .panels { flex-direction: column; overflow: visible; }
      .panel { overflow-y: visible; }
      .panel-index, .panel-entries {
        width: auto;
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
      .panel-detail { width: auto; }
      .full-content { overflow: visible; }
      .calendar-toolbar { flex-wrap: wrap; }
      .single-content { padding: 20px 14px; }
    }
  </style>
</head>
<body>
  <div class="top-bar">
    <a href="/" class="logo">Engineering Notebook</a>
    <nav>
      <a href="/"${journalActive ? ' class="active"' : ""}>Journal</a>
      <a href="/projects"${projectsActive ? ' class="active"' : ""}>Projects</a>
      <a href="/calendar"${calendarActive ? ' class="active"' : ""}>Calendar</a>
    </nav>
    <div class="spacer"></div>
    <form action="/search" method="get" style="display:flex;">
      <input class="search-field" type="text" name="q" placeholder="Search...">
    </form>
    <button class="theme-toggle" type="button" aria-label="Toggle theme" title="Toggle light/dark"
      onclick="(function(){var d=document.documentElement;var n=d.getAttribute('data-theme')==='dark'?'light':'dark';d.setAttribute('data-theme',n);try{localStorage.setItem('theme',n);}catch(e){}})()">&#9681;</button>
    <a href="/settings" class="settings-link" title="Settings" aria-label="Settings">&#9881;</a>
  </div>
  ${bodyHtml}
  <script>document.querySelector('.entry-card.selected')?.scrollIntoView({block:'center'})</script>
  <script>
    // Drag the calendar name-column divider; delegated so it survives HTMX re-renders.
    (function () {
      var MIN = 120, MAX = 480;
      document.addEventListener('pointerdown', function (e) {
        var handle = e.target.closest && e.target.closest('.gantt-resize');
        if (!handle) return;
        e.preventDefault();
        var startX = e.clientX;
        var startW = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--cal-label-w')) || 200;
        function move(ev) {
          var w = Math.max(MIN, Math.min(MAX, startW + (ev.clientX - startX)));
          document.documentElement.style.setProperty('--cal-label-w', w + 'px');
        }
        function up() {
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
          try {
            localStorage.setItem('calLabelW', getComputedStyle(document.documentElement).getPropertyValue('--cal-label-w').trim());
          } catch (err) {}
        }
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
      });
    })();
  </script>
</body>
</html>`;
}
