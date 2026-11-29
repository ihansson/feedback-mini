import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { createHttpClient } from "./client";
import { elementText, nearestHeadingAbove, pinPosition, ROOT_ATTR, selectorFor } from "./dom";
import { CheckIcon, CloseIcon, CrosshairIcon, MessageIcon, TrashIcon } from "./icons";
import { ensureStyles } from "./styles";
import type { FeedbackFile, FeedbackItem, FeedbackStatus, NewFeedback } from "./types";

export interface FeedbackWidgetProps {
  /** Route created with `createFeedbackRoute()`. Defaults to `/api/feedback`. */
  endpoint?: string;
  /** Corner for the button and panel. Defaults to `bottom-right`, clear of the Next.js dev indicator. */
  position?: "bottom-left" | "bottom-right";
  /** Accent colour for pins and buttons. */
  accentColor?: string;
  /** How often to re-read the file, in ms, so agent edits show up. 0 disables. Defaults to 5000. */
  pollInterval?: number;
  /** Base z-index. Defaults to 2147483000. */
  zIndex?: number;
  /** Start with the panel open. */
  defaultOpen?: boolean;
}

type Draft = Omit<NewFeedback, "comment">;

const currentPath = () => (typeof window === "undefined" ? "/" : window.location.pathname);

/**
 * Dev-only overlay: pick any element, pin a comment to it, and keep the list
 * in a local JSON file your coding agent can read and update.
 */
export function FeedbackWidget({
  endpoint = "/api/feedback",
  position = "bottom-right",
  accentColor,
  pollInterval = 5000,
  zIndex = 2147483000,
  defaultOpen = false,
}: FeedbackWidgetProps) {
  const api = useMemo(() => createHttpClient(endpoint), [endpoint]);
  const [mounted, setMounted] = useState(false);
  const [pathname, setPathname] = useState(currentPath);
  const [data, setData] = useState<FeedbackFile>({ nextId: 1, items: [] });
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [picking, setPicking] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [allPages, setAllPages] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [, setTick] = useState(0);
  const outlineRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.list());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [api]);

  useEffect(() => {
    ensureStyles();
    setMounted(true);
    void load();
    if (!pollInterval) return;
    // Picks up items the agent marked done in the file, without polling hidden tabs.
    const poll = () => {
      if (document.visibilityState === "visible") void load();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    const id = window.setInterval(poll, pollInterval);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", poll);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", poll);
    };
  }, [load, pollInterval]);

  // Re-place pins as layout moves, and notice client-side navigation.
  useEffect(() => {
    const bump = () => {
      setTick((t) => t + 1);
      setPathname(currentPath());
    };
    window.addEventListener("resize", bump);
    window.addEventListener("popstate", bump);
    const id = window.setInterval(bump, 1000);
    return () => {
      window.removeEventListener("resize", bump);
      window.removeEventListener("popstate", bump);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    setDraft(null);
    setActive(null);
  }, [pathname]);

  // Pick mode: outline the hovered element and capture the next click.
  useEffect(() => {
    if (!picking) return;
    const outline = outlineRef.current;
    const outside = (t: EventTarget | null) =>
      t instanceof Element && !t.closest(`[${ROOT_ATTR}]`) ? t : null;

    const onMove = (e: MouseEvent) => {
      const el = outside(e.target);
      if (!outline) return;
      if (!el) {
        outline.style.display = "none";
        return;
      }
      const r = el.getBoundingClientRect();
      Object.assign(outline.style, {
        display: "block",
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
      });
    };
    const block = (e: Event) => {
      if (outside(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onClick = (e: MouseEvent) => {
      const el = outside(e.target);
      if (!el) return;
      e.preventDefault();
      e.stopPropagation();
      const r = el.getBoundingClientRect();
      const pageY = e.clientY + window.scrollY;
      setDraft({
        page: window.location.pathname,
        selector: selectorFor(el),
        elementText: elementText(el),
        nearestHeading: nearestHeadingAbove(pageY),
        offset: {
          x: r.width ? (e.clientX - r.left) / r.width : 0,
          y: r.height ? (e.clientY - r.top) / r.height : 0,
        },
        pageX: e.clientX + window.scrollX,
        pageY,
        viewport: { width: window.innerWidth, height: window.innerHeight },
      });
      setText("");
      setPicking(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPicking(false);
    };

    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("mousedown", block, true);
    document.addEventListener("pointerdown", block, true);
    document.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey);
    const root = document.documentElement;
    const prevCursor = root.style.cursor;
    root.style.cursor = "crosshair";
    return () => {
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("mousedown", block, true);
      document.removeEventListener("pointerdown", block, true);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey);
      root.style.cursor = prevCursor;
      if (outline) outline.style.display = "none";
    };
  }, [picking]);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    await load();
  };

  const save = () => {
    if (!draft || !text.trim() || saving) return;
    const input = { ...draft, comment: text };
    setSaving(true);
    void run(async () => {
      try {
        await api.create(input);
        setDraft(null);
        setText("");
      } finally {
        setSaving(false);
      }
    });
  };

  const setStatus = (item: FeedbackItem, status: FeedbackStatus) =>
    void run(() => api.update({ id: item.id, status }));

  const remove = (item: FeedbackItem) => {
    if (active === item.id) setActive(null);
    void run(() => api.remove(item.id));
  };

  const focusPin = (item: FeedbackItem) => {
    const { y } = pinPosition(item);
    window.scrollTo({ top: Math.max(0, y - window.innerHeight * 0.4), behavior: "smooth" });
    setActive(item.id);
  };

  if (!mounted) return null;

  const pageItems = data.items.filter((i) => i.page === pathname);
  const listed = (allPages ? data.items : pageItems)
    .filter((i) => showDone || i.status === "open")
    .sort((a, b) => (a.status === b.status ? b.id - a.id : a.status === "open" ? -1 : 1));
  const openCount = data.items.filter((i) => i.status === "open").length;
  const pins = pageItems.filter((i) => showDone || i.status === "open");

  const side: CSSProperties = position === "bottom-right" ? { right: 20 } : { left: 20 };
  const rootStyle = (accentColor ? { "--fbm-accent": accentColor } : {}) as CSSProperties;

  return createPortal(
    <div {...{ [ROOT_ATTR]: "" }} style={rootStyle}>
      <div className="fbm-layer" style={{ zIndex: zIndex + 3 }}>
        {pins.map((item) => {
          const { x, y } = pinPosition(item);
          const done = item.status === "done";
          const isActive = active === item.id;
          return (
            <div
              key={item.id}
              className="fbm-anchor"
              style={{ left: x, top: y, zIndex: isActive ? 1 : undefined }}
            >
              <button
                type="button"
                className="fbm-pin fbm-mono"
                data-done={done || undefined}
                data-active={isActive || undefined}
                aria-expanded={isActive}
                aria-label={`Feedback #${item.id}`}
                onClick={() => setActive(isActive ? null : item.id)}
              >
                {done ? "✓ " : ""}#{item.id}
              </button>
              {isActive && (
                <div className="fbm-card" role="dialog" aria-label={`Feedback #${item.id}`}>
                  <p>{item.comment}</p>
                  {item.resolution && <p className="fbm-resolution">{item.resolution}</p>}
                  <div className="fbm-row" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="fbm-btn"
                      onClick={() => setStatus(item, done ? "open" : "done")}
                    >
                      {done ? "Reopen" : "Mark done"}
                    </button>
                    <button type="button" className="fbm-btn" onClick={() => remove(item)}>
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {draft && draft.page === pathname && (
          <div className="fbm-anchor" style={{ left: draft.pageX, top: draft.pageY, zIndex: 2 }}>
            <span className="fbm-pin fbm-mono">#{data.nextId}</span>
            <div
              className="fbm-card"
              role="dialog"
              aria-label="New feedback"
              style={{ width: 320 }}
            >
              <p className="fbm-eyebrow fbm-mono">{draft.nearestHeading || draft.selector}</p>
              <textarea
                className="fbm-textarea"
                autoFocus
                rows={4}
                value={text}
                placeholder="What should change here?"
                aria-label="Feedback comment"
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
                  if (e.key === "Escape") setDraft(null);
                }}
              />
              <div className="fbm-row fbm-between">
                <span className="fbm-hint">⌘/Ctrl + Enter to save</span>
                <div className="fbm-row">
                  <button type="button" className="fbm-btn" onClick={() => setDraft(null)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="fbm-btn fbm-btn-primary"
                    disabled={!text.trim() || saving}
                    onClick={save}
                  >
                    {saving ? "Saving…" : "Save"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div ref={outlineRef} className="fbm-outline" style={{ zIndex }} />

      {picking && (
        <div className="fbm-banner" role="status" style={{ zIndex: zIndex + 2 }}>
          Click anything to leave feedback · Esc to cancel
        </div>
      )}

      {open && (
        <section
          className="fbm-panel"
          aria-label="Feedback"
          style={{ ...side, zIndex: zIndex + 2 }}
        >
          <div className="fbm-panel-head fbm-row fbm-between">
            <strong>Feedback</strong>
            <div className="fbm-row" style={{ gap: 12 }}>
              <label>
                <input
                  type="checkbox"
                  checked={allPages}
                  onChange={(e) => setAllPages(e.target.checked)}
                />
                All pages
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={showDone}
                  onChange={(e) => setShowDone(e.target.checked)}
                />
                Done
              </label>
            </div>
          </div>
          {error ? (
            <p className="fbm-empty" role="alert">
              Couldn&apos;t reach {endpoint}. Is the feedback route set up and the dev server
              running?
            </p>
          ) : (
            <ul className="fbm-list">
              {listed.length === 0 && <li className="fbm-empty">Nothing here yet.</li>}
              {listed.map((item) => {
                const done = item.status === "done";
                return (
                  <li key={item.id} className="fbm-item" data-done={done || undefined}>
                    <button
                      type="button"
                      className="fbm-check"
                      aria-pressed={done}
                      aria-label={done ? `Reopen #${item.id}` : `Mark #${item.id} done`}
                      onClick={() => setStatus(item, done ? "open" : "done")}
                    >
                      {done && <CheckIcon />}
                    </button>
                    <div className="fbm-item-body">
                      <div className="fbm-meta fbm-mono">
                        <span className="fbm-id">#{item.id}</span>
                        {item.page === pathname ? (
                          <button type="button" onClick={() => focusPin(item)}>
                            {item.nearestHeading || item.selector}
                          </button>
                        ) : (
                          <a href={item.page}>{item.page}</a>
                        )}
                      </div>
                      <p className="fbm-comment">{item.comment}</p>
                      {item.resolution && <p className="fbm-resolution">{item.resolution}</p>}
                    </div>
                    <button
                      type="button"
                      className="fbm-delete"
                      aria-label={`Delete #${item.id}`}
                      onClick={() => remove(item)}
                    >
                      <TrashIcon />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="fbm-panel-foot">
            <button
              type="button"
              className="fbm-add"
              onClick={() => {
                setPicking(true);
                setDraft(null);
              }}
            >
              <CrosshairIcon />
              Add feedback on this page
            </button>
          </div>
        </section>
      )}

      <button
        type="button"
        className="fbm-toggle"
        aria-expanded={open}
        style={{ ...side, zIndex: zIndex + 2 }}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <CloseIcon /> : <MessageIcon />}
        Feedback
        {openCount > 0 && <span className="fbm-count fbm-mono">{openCount}</span>}
      </button>
    </div>,
    document.body,
  );
}
