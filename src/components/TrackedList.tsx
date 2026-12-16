import React from "react";

import type { TrackedRemCount as CountRow } from "../utils/wordCount";
import { Icon } from "./CountIcon";
import { styles } from "./trackedListStyles";

type Metric = "words" | "characters";
type Key = Metric | "text";
type Order = { key: Key; asc: boolean };
type Props = {
  rows?: readonly CountRow[] | null;
  onRetry: () => void;
  onOpen: (id: string) => Promise<void>;
  onStop: (row: CountRow) => Promise<void>;
  onRefresh: () => Promise<void>;
};

const fmt = new Intl.NumberFormat();
const number = (n: number) => fmt.format(n);
const title = (row: CountRow) => row.text.trim() || "Untitled Rem";
const scope = (r: CountRow) => (r.countAll ? "With sub-Rems" : "Rem only");
const keys: Key[] = ["text", "words", "characters"];
const metrics: Metric[] = ["words", "characters"];
const labels = { text: "Title", words: "Words", characters: "Characters" };

function Scope({ row }: { row: CountRow }) {
  return (
    <span
      role="img"
      aria-label={scope(row)}
      title={scope(row)}
      className={"tc-scope" + (row.countAll ? " tc-tree" : "")}
    >
      <Icon name={row.countAll ? "list-tree" : "text"} size={15} />
    </span>
  );
}

function Notes() {
  return (
    <aside className="tc-help">
      <div>
        <Icon name="text" size={15} />
        Rem only
      </div>
      <div>
        <Icon name="list-tree" size={15} />
        Includes sub-Rems
      </div>
      <p>
        Type <code>/Word Count</code> in the editor. Choose <b>Word Count (Including Sub-Rems)</b>{" "}
        to include nested Rems.
      </p>
    </aside>
  );
}

export function TrackedList({ rows, onOpen, onStop, onRefresh, onRetry }: Props) {
  const [order, setOrder] = React.useState<Order>({ key: "words", asc: false });
  const [help, setHelp] = React.useState(false);
  const [menu, setMenu] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<string>("");
  const [error, setError] = React.useState("");
  const menuButton = React.useRef<HTMLButtonElement | null>(null);
  const helpButton = React.useRef<HTMLButtonElement | null>(null);
  const sort = order.key;
  const sorted = React.useMemo(
    () =>
      [...(rows || [])].sort((a, b) => {
        const diff = sort === "text" ? title(a).localeCompare(title(b)) : a[sort] - b[sort];
        return (order.asc ? diff : -diff) || title(a).localeCompare(title(b));
      }),
    [rows, sort, order.asc]
  );
  const count = sorted.length;
  let wideValues = false;
  for (const row of sorted) {
    // Large values leave too little title space in a narrow sidebar.
    if (row.words >= 1000000 || row.characters >= 1000000) wideValues = true;
  }
  const tracked = count + (count === 1 ? " tracked Rem" : " tracked Rems");

  async function run(action: string, task: () => Promise<void>) {
    if (pending) return;
    setPending(action);
    setError("");
    try {
      await task();
    } catch (error) {
      console.error("Word Count: failed to " + action, error);
      setError("Couldn’t " + action + ". Please try again.");
    } finally {
      setPending("");
    }
  }

  function renderActions(r: CountRow) {
    const open = menu === r.remId;
    return (
      <div
        className="tc-more"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null) && open) setMenu(null);
        }}
      >
        <button
          className="tc-icon"
          disabled={!!pending}
          aria-label={"Actions for " + title(r)}
          title="More actions"
          aria-expanded={open}
          onClick={(e) => {
            e.currentTarget.focus();
            menuButton.current = e.currentTarget;
            setMenu(open ? null : r.remId);
          }}
        >
          <Icon name="ellipsis" size={16} />
        </button>
        {open && (
          <button
            className="tc-stop"
            disabled={!!pending}
            onMouseDown={(e) => e.preventDefault()}
            title="Remove tracking tags and keep the Rem"
            onClick={() => {
              setMenu(null);
              run("stop tracking", () => onStop(r));
            }}
          >
            <Icon name="circle-minus" size={15} />
            Stop tracking
          </button>
        )}
      </div>
    );
  }

  function renderTitle(r: CountRow) {
    return (
      <button
        className="tc-open"
        title={title(r) + " · " + scope(r)}
        disabled={!!pending}
        onClick={() => run("open this Rem", () => onOpen(r.remId))}
      >
        <span>{title(r)}</span>
      </button>
    );
  }

  return (
    <section
      lang="en"
      className="tc rn-clr-background-primary"
      aria-label="Word Count"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (menu) {
          setMenu(null);
          menuButton.current?.focus();
        } else if (help) {
          setHelp(false);
          helpButton.current?.focus();
        } else return;
        e.stopPropagation();
      }}
    >
      <style>{styles}</style>
      <header className="tc-head">
        <h1>Word Count</h1>
        {count > 0 && (
          <button
            className="tc-icon"
            aria-label="Refresh counts"
            title="Refresh counts"
            disabled={!!pending}
            onClick={() => run("refresh counts", onRefresh)}
          >
            <Icon
              name="refresh-cw"
              size={15}
              className={pending === "refresh counts" ? "tc-spin" : ""}
            />
          </button>
        )}
        <button
          className="tc-icon"
          ref={helpButton}
          title="About tracking"
          aria-label="About tracking"
          aria-expanded={help}
          onClick={() => setHelp(!help)}
        >
          <Icon name="circle-help" size={17} />
        </button>
      </header>
      {help && <Notes />}
      {error && (
        <p className="tc-error" role="alert">
          {error}
        </p>
      )}
      {rows === null ? (
        <div className="tc-status" role="alert">
          Couldn’t load counts.{" "}
          <button className="tc-retry" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : !rows ? (
        <p className="tc-status" role="status">
          Loading counts…
        </p>
      ) : !count ? (
        <div className="tc-empty">
          <Icon name="list-plus" size={25} />
          <h2>No tracked Rems yet</h2>
          <p>
            Type <code>/Word Count</code> in a Rem to track it on its own or with its sub-Rems.
          </p>
        </div>
      ) : (
        <>
          <table
            aria-label={tracked}
            className={wideValues ? "tc-table tc-wide-values" : "tc-table"}
          >
            <thead>
              <tr>
                {keys.map((k) => (
                  <th
                    key={k}
                    scope="col"
                    aria-sort={sort !== k ? "none" : order.asc ? "ascending" : "descending"}
                  >
                    <button
                      aria-label={"Sort by " + labels[k]}
                      title={"Sort by " + labels[k].toLowerCase()}
                      onClick={() =>
                        setOrder({ key: k, asc: sort === k ? !order.asc : k === "text" })
                      }
                    >
                      {k === "text"
                        ? count + (count === 1 ? " Rem" : " Rems")
                        : k === "words"
                          ? "Words"
                          : "Chars"}
                      {sort === k && (
                        <Icon name={order.asc ? "arrow-up" : "arrow-down"} size={12} />
                      )}
                    </button>
                  </th>
                ))}
                <th scope="col" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.remId}>
                  <td>
                    <div className="tc-line">
                      <Scope row={r} />
                      {renderTitle(r)}
                    </div>
                  </td>
                  {metrics.map((k) => (
                    <td key={k} className={sort === k ? "tc-strong" : ""}>
                      {number(r[k])}
                    </td>
                  ))}
                  <td>{renderActions(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
