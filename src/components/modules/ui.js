import React, { useEffect } from "react";
import Modal from "react-modal";

export const ROLE_RANK = { viewer: 1, operator: 2, manager: 3, admin: 4 };

export function can(role, minimum) {
  return (ROLE_RANK[role] || 0) >= (ROLE_RANK[minimum] || 1);
}

export function cx() {
  return Array.prototype.filter
    .call(arguments, Boolean)
    .join(" ");
}

export function fmtDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

export function fmtDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtQty(value) {
  if (value === null || value === undefined || value === "") return "0";
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

export function SectionHeader(props) {
  return (
    <div className="twm-section-head">
      <div>
        <h2>{props.title}</h2>
        {props.subtitle ? <p>{props.subtitle}</p> : null}
      </div>
      {props.actions ? <div className="twm-actions">{props.actions}</div> : null}
    </div>
  );
}

export function Card(props) {
  return (
    <div className={cx("twm-card", props.className)} style={props.style}>
      {props.title || props.actions ? (
        <div className="twm-card-head">
          <div>
            {props.title ? <h3>{props.title}</h3> : null}
            {props.subtitle ? <p>{props.subtitle}</p> : null}
          </div>
          {props.actions ? <div className="twm-actions">{props.actions}</div> : null}
        </div>
      ) : null}
      {props.children}
    </div>
  );
}

export function StatCard(props) {
  return (
    <div className={cx("twm-stat", props.tone ? "twm-stat-" + props.tone : null)}>
      <span className="twm-stat-label">{props.label}</span>
      <strong className="twm-stat-value">{props.value}</strong>
      {props.hint ? <span className="twm-stat-hint">{props.hint}</span> : null}
    </div>
  );
}

export function Tabs(props) {
  return (
    <div className="twm-tabs" role="tablist">
      {props.tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          aria-selected={props.active === tab.key}
          className={cx("twm-tab", props.active === tab.key && "is-active")}
          onClick={() => props.onChange(tab.key)}
        >
          {tab.label}
          {tab.count !== undefined && tab.count !== null ? (
            <span className="twm-tab-count">{tab.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

const STATUS_TONE = {
  active: "green",
  available: "green",
  approved: "green",
  completed: "green",
  delivered: "green",
  present: "green",
  restocked: "green",
  ready: "green",
  received: "green",
  good: "green",
  pending: "amber",
  pending_approval: "amber",
  scheduled: "amber",
  picking: "amber",
  packing: "amber",
  partially_returned: "amber",
  partially_delivered: "amber",
  in_transit: "blue",
  dispatched: "blue",
  issued: "blue",
  draft: "grey",
  inactive: "grey",
  cancelled: "grey",
  leave: "blue",
  late: "amber",
  half_day: "amber",
  absent: "red",
  rejected: "red",
  failed: "red",
  terminated: "red",
  suspended: "red",
  damaged: "red",
  lost: "red",
  written_off: "grey",
  quarantine: "amber",
  reserved: "amber",
  expired: "red",
  maintenance: "amber",
  retired: "grey",
  in_use: "blue",
  return: "blue",
};

export function Badge(props) {
  const value = props.value === undefined || props.value === null ? "—" : String(props.value);
  const tone = props.tone || STATUS_TONE[value.toLowerCase()] || "grey";
  return <span className={"twm-badge twm-badge-" + tone}>{value.replace(/_/g, " ")}</span>;
}

export function Table(props) {
  const columns = props.columns || [];
  const rows = props.rows || [];
  return (
    <div className="twm-table-wrap">
      <table className="twm-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} style={{ width: col.width, textAlign: col.align || "left" }}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row, index) => (
              <tr key={props.rowKey ? props.rowKey(row, index) : row.id || index}>
                {columns.map((col) => (
                  <td key={col.key} style={{ textAlign: col.align || "left" }}>
                    {col.render ? col.render(row, index) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} className="twm-empty-cell">
                {props.empty || "No records found."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Pager(props) {
  const { page, limit, total } = props;
  const pages = Math.max(1, Math.ceil((total || 0) / (limit || 1)));
  if (!total || pages <= 1) return null;
  return (
    <div className="twm-pager">
      <span>
        Page {page} of {pages} · {total} record{total === 1 ? "" : "s"}
      </span>
      <div className="twm-actions">
        <button
          type="button"
          className="twm-btn twm-btn-ghost twm-btn-sm"
          disabled={page <= 1}
          onClick={() => props.onPage(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="twm-btn twm-btn-ghost twm-btn-sm"
          disabled={page >= pages}
          onClick={() => props.onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function Field(props) {
  return (
    <label className={cx("twm-field", props.wide && "twm-field-wide")}>
      <span>{props.label}{props.required ? " *" : ""}</span>
      {props.children}
      {props.hint ? <small>{props.hint}</small> : null}
    </label>
  );
}

export function FormGrid(props) {
  return <div className={cx("twm-form-grid", props.className)}>{props.children}</div>;
}

export function Alert(props) {
  if (!props.children) return null;
  return (
    <div className={cx("twm-alert", "twm-alert-" + (props.type || "error"))} role="status">
      <span>{props.children}</span>
      {props.onClose ? (
        <button type="button" className="twm-alert-close" onClick={props.onClose} aria-label="Dismiss">
          ×
        </button>
      ) : null}
    </div>
  );
}

export function Spinner(props) {
  return (
    <div className="twm-loading">
      <span className="twm-spinner" />
      <span>{props.label || "Loading…"}</span>
    </div>
  );
}

export function Diagram(props) {
  return (
    <div className="twm-form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
      {props.children}
    </div>
  );
}

export function ModalBox(props) {
  useEffect(() => {
    Modal.setAppElement("#root");
  }, []);
  return (
    <Modal
      isOpen={!!props.open}
      onRequestClose={props.onClose}
      contentLabel={props.title || "Dialog"}
      className={cx("twm-modal", props.wide && "twm-modal-wide")}
      overlayClassName="twm-modal-overlay"
    >
      <div className="twm-modal-head">
        <div>
          <h3>{props.title}</h3>
          {props.subtitle ? <p>{props.subtitle}</p> : null}
        </div>
        <button type="button" className="twm-icon-btn" onClick={props.onClose} aria-label="Close">
          ×
        </button>
      </div>
      <div className="twm-modal-body">{props.children}</div>
      {props.footer ? <div className="twm-modal-foot">{props.footer}</div> : null}
    </Modal>
  );
}

// Resolves a <select> value back to a number/null for the API.
export function idValue(value) {
  return value === "" || value === null || value === undefined ? null : Number(value);
}
