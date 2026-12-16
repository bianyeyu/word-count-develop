import React from "react";
import { renderWidget, usePlugin, WidgetLocation } from "@remnote/plugin-sdk";
import { bindings, ColumnContext, Metric, saveColumn } from "../utils/tableColumns";

const css = `
.wc-settings { --fg:#292938;--sub:#62647c;--bg:#fff;--soft:#f1f2f8;--blue:#3555dc;--warn:#a03423;
  padding:20px;box-sizing:border-box;color:var(--fg);background:var(--bg);
  font:14px/1.5 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased; }
.dark .wc-settings{--fg:#f0f1fa;--sub:#b6b8cc;--bg:#20212c;--soft:#303342;--blue:#a9baff;--warn:#ffb59e}
.wc-settings h1 {font-size:17px;letter-spacing:-.25px;font-weight:650;margin:0}
.wc-settings .wc-name {color:var(--sub);font-size:13px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin:1px 0 18px}
.wc-settings fieldset{margin:0;padding:0;border:0;min-width:0}
.wc-settings legend{font-size:13px;font-weight:550;padding:0;margin:0 0 6px}
.wc-settings .wc-choice{display:grid;grid-template-columns:1fr 1fr;gap:3px;background:var(--soft);padding:3px;border-radius:9px}
.wc-settings .wc-choice label{position:relative;text-align:center;font-size:13px;font-weight:500;color:var(--sub);cursor:pointer}
.wc-settings .wc-choice span{display:block;padding:6px 4px;border-radius:6px}
.wc-settings .wc-choice input{position:absolute;inset:0;opacity:0;cursor:pointer;margin:0;width:100%;height:100%}
.wc-settings .wc-choice input:checked+span{color:var(--blue);box-shadow:0 1px 4px #16193719;background:var(--bg)}
.wc-settings input:focus-visible+span,.wc-settings button:focus-visible{outline:2px solid var(--blue);outline-offset:1px}
.wc-settings .wc-children{display:flex;align-items:center;gap:8px;margin:15px 0 9px;cursor:pointer}
.wc-settings .wc-children input {width:15px;height:15px;margin:0;accent-color:#3959e9}
.wc-settings .wc-children input:disabled+span {color:var(--sub)}
.wc-settings p{font-size:12.5px;color:var(--sub);margin:8px 0;line-height:1.5}
.wc-settings p[role=alert]{color:var(--warn)}
.wc-settings footer{display:flex;align-items:center;gap:8px;justify-content:flex-end;margin-top:20px}
.wc-settings button{font-family:inherit;font-size:13px;font-weight:500;line-height:1.6;cursor:pointer;background:var(--soft);color:var(--fg);border:0;border-radius:7px;padding:7px 15px}
.wc-settings button[type=submit]{background:#3959e9;color:white}
.wc-settings button.wc-unbind{margin-right:auto;background:transparent;color:var(--warn);padding:7px 6px}
.wc-settings button.wc-unbind:hover:enabled{background:var(--soft);filter:none}
.wc-settings button:disabled{opacity:.5;cursor:default}
.wc-settings button:hover:enabled{filter:brightness(.93)}
`;

function ColumnSettings() {
  const plugin = usePlugin();
  const [context, setContext] = React.useState<ColumnContext>();
  const [bound, setBound] = React.useState(false);
  const [metric, setMetric] = React.useState<Metric>("words");
  const [children, setChildren] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let alive = true;
    async function init() {
      const { contextData } = await plugin.widget.getWidgetContext<WidgetLocation.Popup>();
      const data = contextData as ColumnContext;
      if (!data?.columnId || !data?.tagId) throw new Error("Missing column");
      const config = (await bindings(plugin)).find(
        (b) => b.columnId === data.columnId && b.tagId === data.tagId
      );
      if (!alive) return;
      setBound(Boolean(config));
      setMetric(config?.metric ?? "words");
      setChildren(config?.includeChildren ?? false);
      setContext(data);
    }
    init().catch(() => {
      if (alive) setError("Couldn’t load this column. Reopen its menu.");
    });
    return () => {
      alive = false;
    };
  }, [plugin]);

  const close = () => plugin.widget.closePopup();
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!context || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await saveColumn(plugin, context, metric, children, confirm);
      if (result === "confirm") setConfirm(true);
      else await close();
    } catch {
      setError("Couldn’t save. Check that the column is still a Number property.");
    } finally {
      setBusy(false);
    }
  }
  async function turnOff() {
    if (!context || busy) return;
    setBusy(true);
    setError("");
    try {
      await saveColumn(plugin, context, "none", false, true);
      await close();
    } catch {
      setError("Couldn’t turn this off. Check that the column is still a Number property.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      lang="en"
      className="wc-settings"
      onSubmit={save}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !busy) close();
      }}
    >
      <style>{css}</style>
      <h1>Word Count</h1>
      <div className="wc-name" title={context?.name}>
        {context?.name || (error ? "" : "Loading…")}
      </div>
      <fieldset
        disabled={busy || !context}
        onChange={() => {
          setConfirm(false);
          setError("");
        }}
      >
        <legend>Count</legend>
        <div className="wc-choice">
          {(["words", "characters"] as const).map((value) => (
            <label key={value}>
              <input
                name="metric"
                type="radio"
                checked={metric === value}
                value={value}
                onChange={() => setMetric(value)}
              />
              <span>{value[0].toUpperCase() + value.slice(1)}</span>
            </label>
          ))}
        </div>
        <label className="wc-children">
          <input
            type="checkbox"
            checked={children}
            onChange={(e) => setChildren(e.target.checked)}
          />
          <span>Include sub-Rems</span>
        </label>
      </fieldset>
      {error || confirm ? (
        <p role="alert">
          {error ||
            "This column already has values. Replace them with counts for all rows, including hidden rows?"}
        </p>
      ) : (
        <p>Updates automatically for all rows in this table.</p>
      )}
      <footer>
        {bound && (
          <button
            type="button"
            className="wc-unbind"
            disabled={busy || !context}
            onClick={turnOff}
          >
            Turn off
          </button>
        )}
        <button type="button" disabled={busy} onClick={close}>
          Cancel
        </button>
        <button type="submit" disabled={busy || !context}>
          {busy ? "Saving…" : confirm ? "Replace values" : "Apply"}
        </button>
      </footer>
    </form>
  );
}
renderWidget(ColumnSettings);
