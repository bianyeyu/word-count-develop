// Ship styles inside the sidebar script so the sandbox and production build match.
export const styles = `
.tc {
  --paper: #fff;
  --ink: #292938;
  --sub: #62647c;
  --line: #e7e8ef;
  --rule: #efeff5;
  --soft: #f5f5fa;
  --hover: #f8f8fc;
  --accent: #3555dc;
  --danger: #c03142;
  container-type: inline-size;
  /* The SDK's auto-sized mount is inline-block. Size the query container
     from the sidebar iframe so its intrinsic width cannot collapse to zero. */
  width: 100vw;
  height: 100%;
  overflow-y: auto;
  padding: 12px 15px 16px;
  min-width: 0;
  color: var(--ink);
  background: var(--paper);
  font:
    13px/1.45 Inter,
    -apple-system,
    BlinkMacSystemFont,
    "Segoe UI",
    sans-serif;
  -webkit-font-smoothing: antialiased;
  font-variant-numeric: tabular-nums;
}
.dark .tc {
  color-scheme: dark;
  --paper: #20212c;
  --ink: #f0f1fa;
  --sub: #b6b8cc;
  --line: #3c3e50;
  --rule: #333646;
  --soft: #2b2d3b;
  --hover: #282a37;
  --accent: #a9baff;
  --danger: #ffa3ae;
}
.tc,
.tc * {
  box-sizing: border-box;
}
.tc :is(h1, h2, p) {
  margin: 0;
  padding: 0;
}
.tc button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: none;
  font: inherit;
  border: 0;
  border-radius: 5px;
  padding: 0;
  color: inherit;
  cursor: pointer;
  letter-spacing: inherit;
}
.tc button:disabled {
  cursor: default;
}
.tc svg {
  flex-shrink: 0;
  display: block;
}
.tc :focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.tc-head,
.tc-line,
.tc-scope,
.tc-help div {
  display: flex;
  align-items: center;
  gap: 6px;
}
.tc-head {
  margin: 0 -4px 15px 0;
  gap: 1px;
}
.tc-head h1 {
  font-size: 16px;
  line-height: 1.4;
  letter-spacing: -0.3px;
  font-weight: 650;
  flex: 1;
}
.tc button.tc-icon {
  width: 28px;
  height: 28px;
  color: var(--sub);
}
.tc button.tc-icon:is(:hover, [aria-expanded="true"]) {
  color: var(--accent);
  background: var(--soft);
}
.tc button.tc-icon:disabled {
  opacity: 0.55;
}
.tc .tc-help,
.tc .tc-status {
  color: var(--sub);
  font-size: 12px;
  line-height: 1.55;
  padding: 12px;
  background: var(--soft);
  border-radius: 8px;
  margin-bottom: 14px;
}
.tc-help div {
  margin: 2px 0;
  gap: 7px;
  color: var(--ink);
}
.tc .tc-help p {
  margin-top: 8px;
}
.tc .tc-error {
  color: var(--danger);
  padding: 6px 0 10px;
}
.tc-empty {
  max-width: 230px;
  text-align: center;
  margin: 48px auto 24px;
}
.tc-empty svg {
  color: var(--accent);
  margin: 0 auto 12px;
}
.tc-empty h2 {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 6px;
}
.tc-empty p {
  color: var(--sub);
  line-height: 1.6;
}
.tc code {
  font:
    12px ui-monospace,
    "SF Mono",
    monospace;
  white-space: nowrap;
  color: var(--ink);
}
.tc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  line-height: 1.38;
  text-align: right;
}
.tc-table :is(th, td) {
  text-align: right;
  vertical-align: middle;
  padding: 0;
  border-bottom: 1px solid var(--rule);
}
.tc-table :is(th, td):first-child {
  width: 100%;
  text-align: left;
}
.tc-table th {
  border-bottom-color: var(--line);
  font-size: 12px;
  font-weight: 500;
  color: var(--sub);
}
.tc-table th button {
  min-height: 30px;
  gap: 1px;
  white-space: nowrap;
}
.tc-table th:not(:first-child) button {
  min-width: 50px;
  justify-content: flex-end;
}
.tc-table th[aria-sort]:not([aria-sort="none"]),
.tc-table th button:hover {
  color: var(--accent);
}
.tc-table td {
  padding: 7px 0;
  color: var(--sub);
}
.tc-table td:first-child {
  color: var(--ink);
}
.tc-table :is(td, th):is(:nth-child(2), :nth-child(3)) {
  padding-left: 9px;
  white-space: nowrap;
}
.tc-table td:last-child {
  padding-left: 5px;
}
.tc-table td .tc-line {
  width: 0;
  min-width: 100%;
  gap: 7px;
}
.tc .tc-strong {
  color: var(--ink);
  font-weight: 550;
}
.tc-table tbody tr:hover {
  background: var(--hover);
}
.tc button.tc-open {
  display: block;
  border-radius: 3px;
  text-align: left;
  min-width: 0;
  max-width: 100%;
  font-weight: 500;
  line-height: 1.4;
}
.tc button.tc-open span {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
}
.tc button.tc-open:hover {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.tc-scope {
  color: var(--sub);
  justify-content: center;
  flex-shrink: 0;
}
.tc-scope.tc-tree {
  color: var(--accent);
}
.tc-more {
  position: relative;
  flex-shrink: 0;
  height: 26px;
}
.tc-more button.tc-icon {
  width: 24px;
  height: 26px;
}
.tc button.tc-stop {
  position: absolute;
  top: 50%;
  right: 25px;
  transform: translateY(-50%);
  gap: 7px;
  color: var(--danger);
  background: var(--paper);
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--line);
  border-radius: 7px;
  box-shadow: 0 3px 12px #15182b20;
  z-index: 1;
  padding: 7px 10px;
  white-space: nowrap;
}
.tc button.tc-stop:hover {
  background: var(--soft);
}
@container (max-width:312px) {
  .tc-wide-values,
  .tc-wide-values thead,
  .tc-wide-values tbody {
    display: block;
  }
  .tc-wide-values tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 8.5ch 10ch 27px;
    border-bottom: 1px solid var(--line);
    align-items: center;
  }
  .tc-wide-values tr :is(td, th) {
    border: 0;
  }
  .tc-wide-values tbody tr {
    padding: 9px 0 8px;
    row-gap: 3px;
  }
  .tc-wide-values tr td {
    padding: 0;
  }
  .tc-wide-values td:first-child {
    grid-column: 1/4;
    grid-row: 1;
  }
  .tc-wide-values td:nth-child(2) {
    grid-column: 2;
    grid-row: 2;
  }
  .tc-wide-values td:nth-child(3) {
    grid-column: 3;
    grid-row: 2;
  }
  .tc-wide-values td:last-child {
    grid-column: 4;
    grid-row: 1/3;
    justify-self: end;
  }
  .tc-wide-values td .tc-line {
    align-items: baseline;
  }
  .tc-wide-values .tc-scope {
    align-self: flex-start;
    padding-top: 2px;
  }
}
@container (max-width:270px) {
  .tc-table {
    font-size: 12.5px;
  }
  .tc-table td .tc-line {
    gap: 4px;
  }
  .tc-table :is(td, th):is(:nth-child(2), :nth-child(3)) {
    padding-left: 6px;
  }
  .tc-table td:last-child {
    padding-left: 2px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .tc-spin {
    animation: tc-turn 0.85s linear infinite;
  }
}
@keyframes tc-turn {
  to {
    transform: rotate(360deg);
  }
}

.tc button.tc-retry { color: var(--accent); text-decoration: underline; }
`;
