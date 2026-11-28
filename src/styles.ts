export const STYLE_ID = "feedback-mini-styles";

export const CSS = /* css */ `
[data-feedback-mini] {
  --fbm-accent: #ff4d94;
  --fbm-bg: rgba(17, 15, 24, 0.96);
  --fbm-line: rgba(255, 255, 255, 0.14);
  --fbm-text: rgba(255, 255, 255, 0.92);
  --fbm-muted: rgba(255, 255, 255, 0.5);
  --fbm-done: #10b981;
  font: 14px/1.45 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  color: var(--fbm-text);
}
[data-feedback-mini] *, [data-feedback-mini] *::before, [data-feedback-mini] *::after { box-sizing: border-box; }
[data-feedback-mini] button { font: inherit; color: inherit; cursor: pointer; }
.fbm-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.fbm-layer { position: absolute; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
.fbm-anchor { position: absolute; }
.fbm-pin {
  pointer-events: auto; position: absolute; transform: translate(-50%, -50%);
  border: 1px solid rgba(255,255,255,.4); border-radius: 999px; padding: 1px 8px;
  background: var(--fbm-accent); color: #fff; font-size: 11px; font-weight: 600;
  box-shadow: 0 6px 16px rgba(0,0,0,.35); transition: transform .12s; white-space: nowrap;
}
.fbm-pin:hover { transform: translate(-50%, -50%) scale(1.1); }
.fbm-pin[data-done] { background: var(--fbm-done); border-color: rgba(167,243,208,.5); }
.fbm-pin[data-active] { box-shadow: 0 0 0 2px #fff, 0 6px 16px rgba(0,0,0,.35); }
.fbm-card {
  pointer-events: auto; position: absolute; left: 12px; top: 12px; width: 300px;
  padding: 12px; border: 1px solid var(--fbm-line); border-radius: 12px;
  background: var(--fbm-bg); box-shadow: 0 20px 50px rgba(0,0,0,.45);
  backdrop-filter: blur(10px);
}
.fbm-card p { margin: 0; white-space: pre-wrap; }
.fbm-resolution { margin-top: 8px !important; padding-top: 8px; border-top: 1px solid var(--fbm-line); font-size: 12px; color: #a7f3d0; }
.fbm-row { display: flex; gap: 8px; align-items: center; }
.fbm-between { justify-content: space-between; }
.fbm-btn { border: 1px solid var(--fbm-line); background: transparent; border-radius: 7px; padding: 4px 9px; font-size: 12px; }
.fbm-btn:hover { background: rgba(255,255,255,.08); }
.fbm-btn-primary { border-color: transparent; background: var(--fbm-accent); color: #fff; font-weight: 600; }
.fbm-btn-primary:hover { background: var(--fbm-accent); filter: brightness(1.1); }
.fbm-btn:disabled { opacity: .4; cursor: default; }
.fbm-eyebrow { font-size: 10px; letter-spacing: .08em; text-transform: uppercase; color: var(--fbm-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fbm-textarea {
  display: block; width: 100%; margin: 8px 0; resize: none; padding: 8px;
  border: 1px solid rgba(255,255,255,.1); border-radius: 8px; background: rgba(0,0,0,.4);
  color: #fff; font: inherit;
}
.fbm-textarea:focus { outline: none; border-color: var(--fbm-accent); }
.fbm-hint { font-size: 11px; color: var(--fbm-muted); }
.fbm-outline {
  position: fixed; display: none; pointer-events: none; border: 2px solid var(--fbm-accent);
  border-radius: 3px; background: color-mix(in srgb, var(--fbm-accent) 10%, transparent);
}
.fbm-banner {
  position: fixed; left: 50%; top: 20px; transform: translateX(-50%);
  padding: 8px 16px; border: 1px solid var(--fbm-line); border-radius: 999px;
  background: var(--fbm-bg); box-shadow: 0 20px 50px rgba(0,0,0,.45);
}
.fbm-panel {
  position: fixed; bottom: 76px; display: flex; flex-direction: column;
  width: min(352px, calc(100vw - 40px)); max-height: 70vh;
  border: 1px solid var(--fbm-line); border-radius: 16px; background: var(--fbm-bg);
  box-shadow: 0 24px 60px rgba(0,0,0,.5); backdrop-filter: blur(10px);
}
.fbm-panel-head { padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,.1); }
.fbm-panel-head label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: rgba(255,255,255,.7); cursor: pointer; }
.fbm-list { flex: 1; overflow-y: auto; padding: 8px; margin: 0; list-style: none; }
.fbm-empty { padding: 24px 8px; text-align: center; color: var(--fbm-muted); }
.fbm-item { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 12px; }
.fbm-item:hover { background: rgba(255,255,255,.04); }
.fbm-item[data-done] { opacity: .6; }
.fbm-item[data-done] .fbm-comment { text-decoration: line-through; }
.fbm-check {
  flex: none; display: grid; place-items: center; width: 16px; height: 16px; margin-top: 2px; padding: 0;
  border: 1px solid rgba(255,255,255,.3); border-radius: 4px; background: transparent;
}
.fbm-check[aria-pressed="true"] { border-color: #34d399; background: var(--fbm-done); }
.fbm-item-body { flex: 1; min-width: 0; }
.fbm-meta { display: flex; gap: 8px; font-size: 10px; color: var(--fbm-muted); }
.fbm-meta a, .fbm-meta button { color: inherit; background: none; border: 0; padding: 0; text-decoration: none; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fbm-meta a:hover, .fbm-meta button:hover { color: #fff; }
.fbm-id { color: color-mix(in srgb, var(--fbm-accent) 70%, white); }
.fbm-comment { margin: 4px 0 0; white-space: pre-wrap; }
.fbm-item .fbm-resolution { border: 0; padding: 0; margin-top: 4px !important; }
.fbm-delete { flex: none; padding: 0; border: 0; background: none; color: rgba(255,255,255,.3); opacity: 0; }
.fbm-item:hover .fbm-delete, .fbm-delete:focus-visible { opacity: 1; }
.fbm-delete:hover { color: #fff; }
.fbm-panel-foot { padding: 8px; border-top: 1px solid rgba(255,255,255,.1); }
.fbm-add { display: flex; width: 100%; justify-content: center; align-items: center; gap: 8px; padding: 9px 12px; border: 0; border-radius: 12px; background: var(--fbm-accent); color: #fff; font-weight: 600; }
.fbm-add:hover { filter: brightness(1.1); }
.fbm-toggle {
  position: fixed; bottom: 20px; display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px;
  border: 1px solid var(--fbm-line); border-radius: 999px; background: var(--fbm-bg);
  box-shadow: 0 12px 30px rgba(0,0,0,.35); backdrop-filter: blur(10px);
}
.fbm-toggle:hover { border-color: var(--fbm-accent); }
.fbm-count { border-radius: 999px; padding: 0 6px; background: var(--fbm-accent); font-size: 10px; line-height: 16px; color: #fff; }
.fbm-icon { width: 16px; height: 16px; flex: none; }
.fbm-icon-sm { width: 12px; height: 12px; }
`;

export function ensureStyles(): void {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}
