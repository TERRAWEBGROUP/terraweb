import React, { useEffect, useState } from "react";
import { api, buildQuery, companyUsers, useApi, useDebounced } from "./api";
import {
  Alert,
  Badge,
  Card,
  Field,
  FormGrid,
  ModalBox,
  Pager,
  SectionHeader,
  Spinner,
  StatCard,
  Table,
  Tabs,
  can,
  fmtDate,
  fmtDateTime,
  fmtQty,
  idValue,
} from "./ui";

function storeLabel(store) {
  return store ? store.name + " (" + store.code + ")" : "—";
}

function itemLabel(item) {
  return item ? item.name + " (" + item.sku + ")" : "—";
}

const CONDITION_OPTIONS = ["good", "fair", "damaged"];
const STOCK_STATUS_OPTIONS = ["available", "reserved", "damaged", "quarantine", "expired"];

function StoreForm(props) {
  const { store, employees, onClose, onSaved } = props;
  const [form, setForm] = useState({
    name: "",
    code: "",
    type: "store",
    location: "",
    capacity: "",
    manager_employee_id: "",
    status: "active",
    notes: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (store) {
      setForm({
        name: store.name || "",
        code: store.code || "",
        type: store.type || "store",
        location: store.location || "",
        capacity: store.capacity === null || store.capacity === undefined ? "" : String(store.capacity),
        manager_employee_id: store.manager_employee_id ? String(store.manager_employee_id) : "",
        status: store.status || "active",
        notes: store.notes || "",
      });
    }
  }, [store]);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError("Store name is required.");
      return;
    }
    setSaving(true);
    const body = {
      ...form,
      capacity: form.capacity === "" ? null : Number(form.capacity),
      manager_employee_id: idValue(form.manager_employee_id),
    };
    try {
      if (store) {
        await api("/stores/" + store.id, { method: "PATCH", body });
      } else {
        await api("/stores", { method: "POST", body });
      }
      onSaved(store ? "Store updated." : "Store created.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title={store ? "Edit store" : "Register store or warehouse"}
      subtitle="Managers are drawn from the employee register."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="store-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : store ? "Save changes" : "Create store"}
          </button>
        </>
      }
    >
      <form id="store-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Name" required>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Central warehouse" />
          </Field>
          <Field label="Code" hint="Leave blank to generate.">
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="ST-001" />
          </Field>
          <Field label="Type">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="store">Store</option>
              <option value="warehouse">Warehouse</option>
            </select>
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
          <Field label="Location">
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field>
          <Field label="Capacity">
            <input type="number" min="0" step="0.01" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </Field>
          <Field label="Store manager">
            <select value={form.manager_employee_id} onChange={(e) => setForm({ ...form, manager_employee_id: e.target.value })}>
              <option value="">Not assigned</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.fullname} ({emp.employee_no})</option>
              ))}
            </select>
          </Field>
          <Field label="Notes" wide>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function ItemForm(props) {
  const { item, onClose, onSaved } = props;
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "",
    unit: "pcs",
    reorder_level: "0",
    description: "",
    status: "active",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      setForm({
        sku: item.sku || "",
        name: item.name || "",
        category: item.category || "",
        unit: item.unit || "pcs",
        reorder_level: item.reorder_level === null || item.reorder_level === undefined ? "0" : String(item.reorder_level),
        description: item.description || "",
        status: item.status || "active",
      });
    }
  }, [item]);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError("Item name is required.");
      return;
    }
    setSaving(true);
    const body = { ...form, reorder_level: Number(form.reorder_level || 0) };
    try {
      if (item) {
        await api("/stores/items/" + item.id, { method: "PATCH", body });
      } else {
        delete body.status;
        await api("/stores/items", { method: "POST", body });
      }
      onSaved(item ? "Item updated." : "Item added to the registry.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title={item ? "Edit item" : "Register item"}
      subtitle="The item registry is shared by every store and by dispatch."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="item-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : item ? "Save changes" : "Add item"}
          </button>
        </>
      }
    >
      <form id="item-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Item name" required>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="SKU" hint="Leave blank to generate.">
            <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </Field>
          <Field label="Category">
            <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </Field>
          <Field label="Unit">
            <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="pcs, kg, box" />
          </Field>
          <Field label="Reorder level">
            <input type="number" min="0" step="0.01" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} />
          </Field>
          {item ? (
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
          ) : null}
          <Field label="Description" wide>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function StockMoveForm(props) {
  const { mode, store, items, employees, onClose, onDone } = props;
  const [form, setForm] = useState({
    item_id: "",
    quantity: "1",
    quantity_delta: "",
    employee_id: "",
    condition: "good",
    stock_status: "available",
    bin_location: "",
    unit_cost: "",
    reference: "",
    reason: "",
    notes: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const titles = {
    receive: "Receive stock",
    issue: "Issue stock",
    adjust: "Adjust stock",
  };

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.item_id) {
      setError("Choose an item.");
      return;
    }
    setSaving(true);
    try {
      if (mode === "receive") {
        await api("/stores/" + store.id + "/receive", {
          method: "POST",
          body: {
            item_id: Number(form.item_id),
            quantity: Number(form.quantity),
            condition: form.condition || undefined,
            stock_status: form.stock_status || undefined,
            bin_location: form.bin_location,
            unit_cost: form.unit_cost === "" ? undefined : Number(form.unit_cost),
            reference: form.reference,
            notes: form.notes,
          },
        });
      } else if (mode === "issue") {
        await api("/stores/" + store.id + "/issue", {
          method: "POST",
          body: {
            item_id: Number(form.item_id),
            quantity: Number(form.quantity),
            employee_id: form.employee_id ? Number(form.employee_id) : undefined,
            condition: form.condition || undefined,
            reference: form.reference,
            notes: form.notes,
          },
        });
      } else {
        await api("/stores/" + store.id + "/adjust", {
          method: "POST",
          body: {
            item_id: Number(form.item_id),
            quantity_delta: Number(form.quantity_delta),
            reason: form.reason,
            condition: form.condition || undefined,
            stock_status: form.stock_status || undefined,
            bin_location: form.bin_location,
            notes: form.notes,
          },
        });
      }
      onDone(titles[mode] + " recorded.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title={titles[mode]}
      subtitle={store.name + " · " + store.code}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="stock-move-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : titles[mode]}
          </button>
        </>
      }
    >
      <form id="stock-move-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Item" required wide>
            <select value={form.item_id} onChange={(e) => setForm({ ...form, item_id: e.target.value })}>
              <option value="">Select item…</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>{itemLabel(item)} — {item.unit}</option>
              ))}
            </select>
          </Field>
          {mode === "adjust" ? (
            <Field label="Quantity change" required hint="Positive adds stock, negative removes stock.">
              <input type="number" step="0.01" value={form.quantity_delta} onChange={(e) => setForm({ ...form, quantity_delta: e.target.value })} placeholder="e.g. -2" />
            </Field>
          ) : (
            <Field label="Quantity" required>
              <input type="number" min="0.01" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </Field>
          )}
          {mode === "issue" ? (
            <Field label="Issue to employee" hint="Optional; records equipment held by the employee.">
              <select value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">General issue</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.fullname} ({emp.employee_no})</option>
                ))}
              </select>
            </Field>
          ) : null}
          {mode === "receive" ? (
            <Field label="Unit cost">
              <input type="number" min="0" step="0.01" value={form.unit_cost} onChange={(e) => setForm({ ...form, unit_cost: e.target.value })} />
            </Field>
          ) : null}
          {mode !== "issue" ? (
            <>
              <Field label="Condition">
                <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
                  {CONDITION_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Stock status">
                <select value={form.stock_status} onChange={(e) => setForm({ ...form, stock_status: e.target.value })}>
                  {STOCK_STATUS_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </Field>
              <Field label="Bin location">
                <input value={form.bin_location} onChange={(e) => setForm({ ...form, bin_location: e.target.value })} />
              </Field>
            </>
          ) : null}
          <Field label={mode === "adjust" ? "Reason" : "Reference"}>
            <input
              value={mode === "adjust" ? form.reason : form.reference}
              onChange={(e) => setForm({ ...form, [mode === "adjust" ? "reason" : "reference"]: e.target.value })}
              placeholder={mode === "adjust" ? "Stocktake correction" : "Supplier delivery note"}
            />
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function AccessPanel(props) {
  const { store, notify } = props;
  const grants = useApi("/stores/" + store.id + "/access");
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ user_id: "", access_level: "view" });
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    companyUsers().then((rows) => {
      if (!cancelled) setUsers(rows);
    });
    return () => { cancelled = true; };
  }, []);

  async function add(event) {
    event.preventDefault();
    setError(null);
    if (!form.user_id) {
      setError("Choose a user.");
      return;
    }
    try {
      await api("/stores/" + store.id + "/access", {
        method: "POST",
        body: { user_id: Number(form.user_id), access_level: form.access_level },
      });
      setForm({ user_id: "", access_level: "view" });
      grants.reload();
      notify("Store access saved.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function change(row, level) {
    try {
      await api("/stores/" + store.id + "/access/" + row.id, {
        method: "PATCH",
        body: { access_level: level },
      });
      grants.reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function remove(row) {
    if (!window.confirm("Remove access for " + (row.fullname || row.userid) + "?")) return;
    try {
      await api("/stores/" + store.id + "/access/" + row.id, { method: "DELETE" });
      grants.reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <Card title="User access to this store" subtitle="View, operate or manage this store.">
      <Alert>{error}</Alert>
      <form onSubmit={add}>
        <div className="twm-toolbar">
          <Field label="User">
            {users.length ? (
              <select value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })}>
                <option value="">Select user…</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>{user.fullname || user.username || user.userid} · {user.category || "user"}</option>
                ))}
              </select>
            ) : (
              <input
                value={form.user_id}
                onChange={(e) => setForm({ ...form, user_id: e.target.value })}
                placeholder="User database ID"
              />
            )}
          </Field>
          <Field label="Access level">
            <select value={form.access_level} onChange={(e) => setForm({ ...form, access_level: e.target.value })}>
              <option value="view">View</option>
              <option value="operate">Operate</option>
              <option value="manage">Manage</option>
            </select>
          </Field>
          <button type="submit" className="twm-btn">Grant access</button>
        </div>
      </form>
      {grants.loading ? <Spinner /> : null}
      {grants.error ? <Alert>{grants.error}</Alert> : null}
      <Table
        rows={(grants.data && grants.data.data) || []}
        empty="No user-specific access; managers and administrators keep access by role."
        columns={[
          {
            key: "fullname",
            label: "User",
            render: (row) => (
              <span>
                <span className="twm-cell-main">{row.fullname || row.userid}</span>
                <span className="twm-cell-sub">{row.email || row.category}</span>
              </span>
            ),
          },
          {
            key: "access_level",
            label: "Level",
            render: (row) => (
              <select
                className="twm-inline-select"
                value={row.access_level}
                onChange={(e) => change(row, e.target.value)}
                style={{ minHeight: 32, padding: "4px 8px", borderRadius: 7, border: "1px solid #cfdae3" }}
              >
                <option value="view">View</option>
                <option value="operate">Operate</option>
                <option value="manage">Manage</option>
              </select>
            ),
          },
          {
            key: "actions",
            label: "",
            align: "right",
            render: (row) => (
              <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => remove(row)}>Remove</button>
            ),
          },
        ]}
      />
    </Card>
  );
}

function StocktakeDetail(props) {
  const { stocktakeId, role, onClose, notify } = props;
  const detail = useApi("/stores/stocktakes/" + stocktakeId);
  const [counts, setCounts] = useState({});
  const [savingLine, setSavingLine] = useState(null);
  const [closing, setClosing] = useState(false);
  const stocktake = detail.data && detail.data.data;
  const editable = stocktake && stocktake.status === "draft" && can(role, "operate");

  useEffect(() => {
    if (!stocktake) return;
    const next = {};
    (stocktake.lines || []).forEach((line) => {
      next[line.id] = line.counted_quantity === null || line.counted_quantity === undefined ? "" : String(line.counted_quantity);
    });
    setCounts(next);
  }, [stocktake]);

  async function saveLine(line) {
    const value = counts[line.id];
    if (value === "" || value === undefined) {
      notify("Enter a counted quantity first.", "error");
      return;
    }
    setSavingLine(line.id);
    try {
      await api("/stores/stocktakes/" + stocktakeId + "/lines/" + line.id, {
        method: "PATCH",
        body: { counted_quantity: Number(value) },
      });
      detail.reload();
      notify("Count saved.");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingLine(null);
    }
  }

  async function close() {
    if (!window.confirm("Close this stocktake? Counted variances will adjust store stock.")) return;
    setClosing(true);
    try {
      await api("/stores/stocktakes/" + stocktakeId + "/close", { method: "POST" });
      detail.reload();
      notify("Stocktake closed and stock adjusted.");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setClosing(false);
    }
  }

  return (
    <ModalBox
      open
      wide
      title={stocktake ? "Stocktake " + stocktake.stocktake_no : "Stocktake"}
      subtitle={stocktake ? stocktake.status + " · started " + fmtDateTime(stocktake.created_at) : "Loading…"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Close</button>
          {stocktake && stocktake.status === "draft" && can(role, "manager") ? (
            <button type="button" className="twm-btn" onClick={close} disabled={closing}>
              {closing ? "Closing…" : "Close stocktake"}
            </button>
          ) : null}
        </>
      }
    >
      {detail.loading ? <Spinner /> : null}
      {detail.error ? <Alert>{detail.error}</Alert> : null}
      {stocktake ? (
        <>
          <p className="twm-inline-note">
            Enter the physically counted quantity for each item. Closing the stocktake applies the variance to stock.
          </p>
          <Table
            rows={stocktake.lines || []}
            empty="This stocktake has no stock lines."
            columns={[
              {
                key: "item",
                label: "Item",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.item_name}</span>
                    <span className="twm-cell-sub">{row.sku} · {row.unit}</span>
                  </span>
                ),
              },
              { key: "expected_quantity", label: "Expected", align: "right", render: (row) => fmtQty(row.expected_quantity) },
              {
                key: "counted",
                label: "Counted",
                render: (row) =>
                  editable ? (
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={counts[row.id] === undefined ? "" : counts[row.id]}
                      onChange={(e) => setCounts({ ...counts, [row.id]: e.target.value })}
                      style={{ width: 96, minHeight: 32, padding: "5px 8px", border: "1px solid #cfdae3", borderRadius: 7 }}
                    />
                  ) : (
                    fmtQty(row.counted_quantity)
                  ),
              },
              {
                key: "variance",
                label: "Variance",
                align: "right",
                render: (row) => {
                  const counted = counts[row.id] === "" || counts[row.id] === undefined ? null : Number(counts[row.id]);
                  const live = counted === null ? row.variance : counted - Number(row.expected_quantity);
                  if (live === null || live === undefined) return "—";
                  return (
                    <strong style={{ color: Number(live) < 0 ? "#b42318" : Number(live) > 0 ? "#1c7a5b" : undefined }}>
                      {Number(live) > 0 ? "+" : ""}{fmtQty(live)}
                    </strong>
                  );
                },
              },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) =>
                  editable ? (
                    <button
                      type="button"
                      className="twm-btn twm-btn-ghost twm-btn-sm"
                      disabled={savingLine === row.id}
                      onClick={() => saveLine(row)}
                    >
                      {savingLine === row.id ? "Saving…" : "Save"}
                    </button>
                  ) : null,
              },
            ]}
          />
        </>
      ) : null}
    </ModalBox>
  );
}

function StoreDetail(props) {
  const { storeId, role, onClose, onEdit, notify } = props;
  const detail = useApi("/stores/" + storeId);
  const items = useApi("/stores/items?limit=200");
  const employees = useApi("/stores/employees");
  const stocktakes = useApi("/stores/" + storeId + "/stocktakes");
  const [moveMode, setMoveMode] = useState(null);
  const [stocktakeId, setStocktakeId] = useState(null);
  const store = detail.data && detail.data.data;
  const operator = can(role, "operate");
  const manager = can(role, "manage");
  const itemRows = (items.data && items.data.data) || [];
  const employeeRows = (employees.data && employees.data.data) || [];

  async function createStocktake() {
    try {
      const result = await api("/stores/" + storeId + "/stocktakes", { method: "POST", body: {} });
      stocktakes.reload();
      if (result && result.data) setStocktakeId(result.data.id);
      notify("Stocktake started.");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function refresh(message) {
    if (message) notify(message);
    detail.reload();
    stocktakes.reload();
  }

  return (
    <ModalBox
      open
      wide
      title={store ? store.name : "Store"}
      subtitle={store ? store.code + " · " + store.type + " · " + (store.location || "No location") : "Loading…"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Close</button>
          {store && manager ? (
            <button type="button" className="twm-btn" onClick={() => onEdit(store)}>Edit store</button>
          ) : null}
        </>
      }
    >
      {detail.loading ? <Spinner /> : null}
      {detail.error ? <Alert>{detail.error}</Alert> : null}
      {store ? (
        <>
          <div className="twm-kv" style={{ marginBottom: 16 }}>
            <div><span>Manager</span><strong>{store.manager ? store.manager.fullname : "Not assigned"}</strong></div>
            <div><span>Capacity</span><strong>{store.capacity === null || store.capacity === undefined ? "—" : fmtQty(store.capacity)}</strong></div>
            <div><span>Status</span><strong><Badge value={store.status} /></strong></div>
            <div><span>Stock lines</span><strong>{(store.stock || []).length}</strong></div>
          </div>

          <Card
            title="Stock register"
            subtitle="Current quantity, condition and bin location."
            actions={
              operator ? (
                <>
                  <button type="button" className="twm-btn twm-btn-sm" onClick={() => setMoveMode("receive")}>Receive</button>
                  <button type="button" className="twm-btn twm-btn-sm twm-btn-dark" onClick={() => setMoveMode("issue")}>Issue</button>
                  <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setMoveMode("adjust")}>Adjust</button>
                </>
              ) : null
            }
          >
            <Table
              rows={store.stock || []}
              empty="No stock recorded in this store yet."
              columns={[
                {
                  key: "item",
                  label: "Item",
                  render: (row) => (
                    <span>
                      <span className="twm-cell-main">{row.item_name}</span>
                      <span className="twm-cell-sub">{row.sku} · {row.unit}</span>
                    </span>
                  ),
                },
                { key: "quantity", label: "Quantity", align: "right", render: (row) => <strong>{fmtQty(row.quantity)}</strong> },
                { key: "condition", label: "Condition", render: (row) => row.condition || "—" },
                { key: "stock_status", label: "Status", render: (row) => <Badge value={row.stock_status} /> },
                { key: "bin_location", label: "Bin", render: (row) => row.bin_location || "—" },
              ]}
            />
          </Card>

          <Card
            title="Stocktakes"
            actions={operator ? (
              <button type="button" className="twm-btn twm-btn-sm" onClick={createStocktake}>New stocktake</button>
            ) : null}
          >
            {stocktakes.loading ? <Spinner /> : null}
            {stocktakes.error ? <Alert>{stocktakes.error}</Alert> : null}
            <Table
              rows={(stocktakes.data && stocktakes.data.data) || []}
              empty="No stocktakes for this store."
              columns={[
                { key: "stocktake_no", label: "Number" },
                { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
                { key: "created_at", label: "Started", render: (row) => fmtDate(row.created_at) },
                { key: "closed_at", label: "Closed", render: (row) => fmtDateTime(row.closed_at) },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) => (
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setStocktakeId(row.id)}>Open</button>
                  ),
                },
              ]}
            />
          </Card>

          {manager ? <AccessPanel store={store} notify={notify} /> : null}

          {moveMode ? (
            <StockMoveForm
              mode={moveMode}
              store={store}
              items={itemRows}
              employees={employeeRows}
              onClose={() => setMoveMode(null)}
              onDone={(message) => {
                setMoveMode(null);
                refresh(message);
              }}
            />
          ) : null}
          {stocktakeId ? (
            <StocktakeDetail
              stocktakeId={stocktakeId}
              role={role}
              onClose={() => { setStocktakeId(null); stocktakes.reload(); detail.reload(); }}
              notify={notify}
            />
          ) : null}
        </>
      ) : null}
    </ModalBox>
  );
}

function TransferForm(props) {
  const { stores, items, onClose, onDone } = props;
  const [form, setForm] = useState({
    from_store_id: stores.length ? String(stores[0].id) : "",
    to_store_id: stores.length > 1 ? String(stores[1].id) : "",
    notes: "",
  });
  const [lines, setLines] = useState([{ item_id: "", quantity: "1" }]);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  function setLine(index, key, value) {
    setLines(lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)));
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.from_store_id || !form.to_store_id) {
      setError("Choose both the source and destination store.");
      return;
    }
    if (form.from_store_id === form.to_store_id) {
      setError("Source and destination stores must differ.");
      return;
    }
    const clean = lines.filter((line) => line.item_id && Number(line.quantity) > 0);
    if (!clean.length) {
      setError("Add at least one item and quantity.");
      return;
    }
    setSaving(true);
    try {
      await api("/stores/transfers", {
        method: "POST",
        body: {
          from_store_id: Number(form.from_store_id),
          to_store_id: Number(form.to_store_id),
          notes: form.notes,
          lines: clean.map((line) => ({
            item_id: Number(line.item_id),
            quantity: Number(line.quantity),
          })),
        },
      });
      onDone("Transfer request created and awaiting approval.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      wide
      title="New stock transfer"
      subtitle="Move stock between stores. A manager approves before it is completed."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="transfer-form" className="twm-btn" disabled={saving}>
            {saving ? "Creating…" : "Create transfer"}
          </button>
        </>
      }
    >
      <form id="transfer-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="From store" required>
            <select value={form.from_store_id} onChange={(e) => setForm({ ...form, from_store_id: e.target.value })}>
              <option value="">Select store…</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{storeLabel(store)}</option>)}
            </select>
          </Field>
          <Field label="To store" required>
            <select value={form.to_store_id} onChange={(e) => setForm({ ...form, to_store_id: e.target.value })}>
              <option value="">Select store…</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{storeLabel(store)}</option>)}
            </select>
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </FormGrid>

        <div className="twm-section-head" style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 15 }}>Items</h2>
          <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setLines([...lines, { item_id: "", quantity: "1" }])}>
            Add line
          </button>
        </div>
        <div className="twm-lines">
          {lines.map((line, index) => (
            <div className="twm-line" key={index}>
              <Field label="Item">
                <select value={line.item_id} onChange={(e) => setLine(index, "item_id", e.target.value)}>
                  <option value="">Select item…</option>
                  {items.map((item) => <option key={item.id} value={item.id}>{itemLabel(item)}</option>)}
                </select>
              </Field>
              <Field label="Quantity">
                <input type="number" min="0.01" step="0.01" value={line.quantity} onChange={(e) => setLine(index, "quantity", e.target.value)} />
              </Field>
              <span />
              <button
                type="button"
                className="twm-line-remove"
                onClick={() => setLines(lines.filter((_, i) => i !== index))}
                disabled={lines.length === 1}
                aria-label="Remove line"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </form>
    </ModalBox>
  );
}

function TransferDetail(props) {
  const { transferId, role, onClose, notify, onChanged } = props;
  const detail = useApi("/stores/transfers/" + transferId);
  const transfer = detail.data && detail.data.data;
  const [busy, setBusy] = useState(false);

  async function act(action) {
    const prompts = {
      approve: "Approve this transfer?",
      complete: "Complete this transfer and move the stock?",
      cancel: "Cancel this transfer?",
    };
    if (!window.confirm(prompts[action])) return;
    setBusy(true);
    try {
      await api("/stores/transfers/" + transferId + "/" + action, { method: "POST" });
      detail.reload();
      if (onChanged) onChanged();
      const messages = {
        approve: "Transfer approved.",
        complete: "Transfer completed and stock moved.",
        cancel: "Transfer cancelled.",
      };
      notify(messages[action] || "Transfer updated.");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalBox
      open
      wide
      title={transfer ? "Transfer " + transfer.transfer_no : "Transfer"}
      subtitle={transfer ? transfer.status + " · " + fmtDate(transfer.created_at) : "Loading…"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Close</button>
          {transfer && transfer.status === "pending" && can(role, "manager") ? (
            <button type="button" className="twm-btn" onClick={() => act("approve")} disabled={busy}>Approve</button>
          ) : null}
          {transfer && transfer.status === "approved" && can(role, "operate") ? (
            <button type="button" className="twm-btn" onClick={() => act("complete")} disabled={busy}>Complete transfer</button>
          ) : null}
          {transfer && transfer.status !== "completed" && transfer.status !== "cancelled" && can(role, "operate") ? (
            <button type="button" className="twm-btn twm-btn-danger" onClick={() => act("cancel")} disabled={busy}>Cancel</button>
          ) : null}
        </>
      }
    >
      {detail.loading ? <Spinner /> : null}
      {detail.error ? <Alert>{detail.error}</Alert> : null}
      {transfer ? (
        <>
          <div className="twm-kv" style={{ marginBottom: 14 }}>
            <div><span>From</span><strong>{transfer.from_store_name}</strong></div>
            <div><span>To</span><strong>{transfer.to_store_name}</strong></div>
            <div><span>Status</span><strong><Badge value={transfer.status} /></strong></div>
            <div><span>Requested</span><strong>{fmtDateTime(transfer.created_at)}</strong></div>
            <div><span>Approved</span><strong>{fmtDateTime(transfer.approved_at)}</strong></div>
            <div><span>Completed</span><strong>{fmtDateTime(transfer.completed_at)}</strong></div>
          </div>
          {transfer.notes ? <p className="twm-inline-note">{transfer.notes}</p> : null}
          <Table
            rows={transfer.lines || []}
            empty="No transfer lines."
            columns={[
              {
                key: "item",
                label: "Item",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.item_name}</span>
                    <span className="twm-cell-sub">{row.sku}</span>
                  </span>
                ),
              },
              { key: "quantity", label: "Quantity", align: "right", render: (row) => fmtQty(row.quantity) + " " + (row.unit || "") },
            ]}
          />
        </>
      ) : null}
    </ModalBox>
  );
}

function StockOverview() {
  const [q, setQ] = useState("");
  const debouncedQ = useDebounced(q);
  const [belowOnly, setBelowOnly] = useState(false);
  const overview = useApi(
    "/stores/stock/overview" + buildQuery({ q: debouncedQ, below_reorder: belowOnly ? "true" : "" })
  );
  const rows = (overview.data && overview.data.data) || [];
  const lowCount = rows.filter((row) => Number(row.quantity) <= Number(row.reorder_level)).length;
  const totalQty = rows.reduce((sum, row) => sum + Number(row.quantity || 0), 0);

  return (
    <div>
      <SectionHeader title="Stock overview" subtitle="Every item across every store in your scope." />
      <div className="twm-stats">
        <StatCard label="Stock lines" value={overview.data ? rows.length : "—"} />
        <StatCard label="Units on hand" value={overview.data ? fmtQty(totalQty) : "—"} />
        <StatCard label="Below reorder" value={overview.data ? lowCount : "—"} tone="red" />
      </div>
      <Card>
        <div className="twm-toolbar">
          <Field label="Search item">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or SKU" />
          </Field>
          <Field label="Filter">
            <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 38 }}>
              <input type="checkbox" checked={belowOnly} onChange={(e) => setBelowOnly(e.target.checked)} style={{ width: 16, minHeight: 16 }} />
              Only items at or below reorder level
            </label>
          </Field>
        </div>
        {overview.loading ? <Spinner /> : null}
        {overview.error ? <Alert>{overview.error}</Alert> : null}
        <Table
          rows={rows}
          empty="No stock has been received yet."
          columns={[
            {
              key: "item",
              label: "Item",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.item_name}</span>
                  <span className="twm-cell-sub">{row.sku} · {row.category || "Uncategorised"}</span>
                </span>
              ),
            },
            { key: "store_name", label: "Store", render: (row) => row.store_name + " · " + row.store_type },
            { key: "quantity", label: "Quantity", align: "right", render: (row) => <strong>{fmtQty(row.quantity)} {row.unit}</strong> },
            { key: "reorder_level", label: "Reorder level", align: "right", render: (row) => fmtQty(row.reorder_level) },
            { key: "condition", label: "Condition", render: (row) => row.condition || "—" },
            { key: "stock_status", label: "Status", render: (row) => <Badge value={row.stock_status} /> },
            { key: "bin_location", label: "Bin", render: (row) => row.bin_location || "—" },
          ]}
        />
      </Card>
    </div>
  );
}

function ItemsPanel(props) {
  const { role, notify } = props;
  const operator = can(role, "operate");
  const manager = can(role, "manage");
  const [filters, setFilters] = useState({ q: "", category: "", status: "" });
  const debouncedQ = useDebounced(filters.q);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const items = useApi(
    "/stores/items" +
      buildQuery({ q: debouncedQ, category: filters.category, status: filters.status, page, limit: 20 })
  );
  const rows = (items.data && items.data.data) || [];

  async function deactivate(row) {
    if (!window.confirm("Mark " + row.name + " inactive? It must have no stock.")) return;
    try {
      await api("/stores/items/" + row.id, { method: "DELETE" });
      notify("Item marked inactive.");
      items.reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Item registry"
        subtitle="One catalogue of items used by stores and dispatch."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => { setEditing(null); setFormOpen(true); }}>Add item</button>
        ) : null}
      />
      <Card>
        <div className="twm-toolbar">
          <Field label="Search">
            <input value={filters.q} onChange={(e) => { setPage(1); setFilters({ ...filters, q: e.target.value }); }} placeholder="Name, SKU or category" />
          </Field>
          <Field label="Status">
            <select value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }); }}>
              <option value="">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
        </div>
        {items.loading ? <Spinner /> : null}
        {items.error ? <Alert>{items.error}</Alert> : null}
        <Table
          rows={rows}
          empty="No items registered yet."
          columns={[
            {
              key: "name",
              label: "Item",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.name}</span>
                  <span className="twm-cell-sub">{row.sku}</span>
                </span>
              ),
            },
            { key: "category", label: "Category", render: (row) => row.category || "—" },
            { key: "unit", label: "Unit" },
            { key: "reorder_level", label: "Reorder level", align: "right", render: (row) => fmtQty(row.reorder_level) },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                  {operator ? (
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => { setEditing(row); setFormOpen(true); }}>Edit</button>
                  ) : null}
                  {manager && row.status === "active" ? (
                    <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => deactivate(row)}>Deactivate</button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
        {items.data ? <Pager page={items.data.page} limit={items.data.limit} total={items.data.total} onPage={setPage} /> : null}
      </Card>

      {formOpen ? (
        <ItemForm
          item={editing}
          onClose={() => setFormOpen(false)}
          onSaved={(message) => {
            setFormOpen(false);
            setEditing(null);
            notify(message);
            items.reload();
          }}
        />
      ) : null}
    </div>
  );
}

function TransfersPanel(props) {
  const { stores, items, role, notify } = props;
  const operator = can(role, "operate");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const transfers = useApi("/stores/transfers" + buildQuery({ status, page, limit: 20 }));

  return (
    <div>
      <SectionHeader
        title="Stock transfers"
        subtitle="Requests are approved by a manager, then completed by store staff."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => setCreateOpen(true)}>New transfer</button>
        ) : null}
      />
      <Card>
        <div className="twm-toolbar">
          <Field label="Status">
            <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
              <option value="">All transfers</option>
              <option value="pending">Pending approval</option>
              <option value="approved">Approved</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>
        </div>
        {transfers.loading ? <Spinner /> : null}
        {transfers.error ? <Alert>{transfers.error}</Alert> : null}
        <Table
          rows={(transfers.data && transfers.data.data) || []}
          empty="No stock transfers yet."
          columns={[
            {
              key: "transfer_no",
              label: "Transfer",
              render: (row) => (
                <button type="button" className="twm-btn-link" onClick={() => setDetailId(row.id)}>
                  {row.transfer_no}
                </button>
              ),
            },
            { key: "from_store_name", label: "From" },
            { key: "to_store_name", label: "To" },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            { key: "created_at", label: "Requested", render: (row) => fmtDate(row.created_at) },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setDetailId(row.id)}>Open</button>
              ),
            },
          ]}
        />
        {transfers.data ? <Pager page={transfers.data.page} limit={transfers.data.limit} total={transfers.data.total} onPage={setPage} /> : null}
      </Card>

      {createOpen ? (
        <TransferForm
          stores={stores}
          items={items}
          onClose={() => setCreateOpen(false)}
          onDone={(message) => {
            setCreateOpen(false);
            notify(message);
            transfers.reload();
          }}
        />
      ) : null}
      {detailId ? (
        <TransferDetail
          transferId={detailId}
          role={role}
          notify={notify}
          onClose={() => setDetailId(null)}
          onChanged={() => transfers.reload()}
        />
      ) : null}
    </div>
  );
}

function MovementsPanel(props) {
  const { stores } = props;
  const [filters, setFilters] = useState({ store_id: "", type: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const movements = useApi(
    "/stores/movements" +
      buildQuery({
        store_id: filters.store_id,
        type: filters.type,
        from: filters.from,
        to: filters.to,
        page,
        limit: 20,
      })
  );

  return (
    <div>
      <SectionHeader title="Stock movements" subtitle="The full audit trail of receipts, issues, transfers and adjustments." />
      <Card>
        <div className="twm-toolbar">
          <Field label="Store">
            <select value={filters.store_id} onChange={(e) => { setPage(1); setFilters({ ...filters, store_id: e.target.value }); }}>
              <option value="">All stores</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
          </Field>
          <Field label="Type">
            <select value={filters.type} onChange={(e) => { setPage(1); setFilters({ ...filters, type: e.target.value }); }}>
              <option value="">All types</option>
              <option value="receipt">Receipt</option>
              <option value="issue">Issue</option>
              <option value="transfer_in">Transfer in</option>
              <option value="transfer_out">Transfer out</option>
              <option value="adjustment">Adjustment</option>
              <option value="return">Return</option>
            </select>
          </Field>
          <Field label="From">
            <input type="date" value={filters.from} onChange={(e) => { setPage(1); setFilters({ ...filters, from: e.target.value }); }} />
          </Field>
          <Field label="To">
            <input type="date" value={filters.to} onChange={(e) => { setPage(1); setFilters({ ...filters, to: e.target.value }); }} />
          </Field>
        </div>
        {movements.loading ? <Spinner /> : null}
        {movements.error ? <Alert>{movements.error}</Alert> : null}
        <Table
          rows={(movements.data && movements.data.data) || []}
          empty="No stock movements found."
          columns={[
            { key: "movement_date", label: "Date", render: (row) => fmtDateTime(row.movement_date) },
            {
              key: "item",
              label: "Item",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.item_name}</span>
                  <span className="twm-cell-sub">{row.sku} · {row.store_name}</span>
                </span>
              ),
            },
            { key: "movement_type", label: "Type", render: (row) => <Badge value={row.movement_type} /> },
            {
              key: "quantity",
              label: "Quantity",
              align: "right",
              render: (row) => (
                <strong style={{ color: ["issue", "transfer_out"].includes(row.movement_type) ? "#b42318" : "#14664a" }}>
                  {["issue", "transfer_out"].includes(row.movement_type) ? "−" : "+"}{fmtQty(Math.abs(Number(row.quantity)))}
                </strong>
              ),
            },
            { key: "reference", label: "Reference", render: (row) => row.reference || "—" },
            { key: "performed_by_name", label: "Recorded by", render: (row) => row.performed_by_name || "—" },
          ]}
        />
        {movements.data ? <Pager page={movements.data.page} limit={movements.data.limit} total={movements.data.total} onPage={setPage} /> : null}
      </Card>
    </div>
  );
}

function StocktakesPanel(props) {
  const { stores, role, notify } = props;
  const operator = can(role, "operate");
  const [storeId, setStoreId] = useState(stores.length ? String(stores[0].id) : "");
  const list = useApi(storeId ? "/stores/" + storeId + "/stocktakes" : null);
  const [detailId, setDetailId] = useState(null);

  useEffect(() => {
    if (!storeId && stores.length) setStoreId(String(stores[0].id));
  }, [stores, storeId]);

  async function create() {
    if (!storeId) return;
    try {
      const result = await api("/stores/" + storeId + "/stocktakes", { method: "POST", body: {} });
      list.reload();
      if (result && result.data) setDetailId(result.data.id);
      notify("Stocktake started.");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Stocktaking"
        subtitle="Count stock, record variances and close the count to adjust the register."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={create} disabled={!storeId}>New stocktake</button>
        ) : null}
      />
      <Card>
        <div className="twm-toolbar">
          <Field label="Store">
            <select value={storeId} onChange={(e) => setStoreId(e.target.value)}>
              <option value="">Select store…</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{storeLabel(store)}</option>)}
            </select>
          </Field>
        </div>
        {list.loading ? <Spinner /> : null}
        {list.error ? <Alert>{list.error}</Alert> : null}
        <Table
          rows={(list.data && list.data.data) || []}
          empty={storeId ? "No stocktakes for this store." : "Choose a store to see its stocktakes."}
          columns={[
            { key: "stocktake_no", label: "Number" },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            { key: "created_at", label: "Started", render: (row) => fmtDate(row.created_at) },
            { key: "closed_at", label: "Closed", render: (row) => fmtDateTime(row.closed_at) },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setDetailId(row.id)}>Open</button>
              ),
            },
          ]}
        />
      </Card>
      {detailId ? (
        <StocktakeDetail
          stocktakeId={detailId}
          role={role}
          notify={notify}
          onClose={() => { setDetailId(null); list.reload(); }}
        />
      ) : null}
    </div>
  );
}

export default function StoresModule(props) {
  const { role } = props;
  const [tab, setTab] = useState("overview");
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const operator = can(role, "operate");
  const manager = can(role, "manage");

  const stores = useApi("/stores?limit=200");
  const items = useApi("/stores/items?limit=200");
  const employees = useApi("/stores/employees");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);

  const storeRows = (stores.data && stores.data.data) || [];
  const itemRows = (items.data && items.data.data) || [];
  const employeeRows = (employees.data && employees.data.data) || [];

  function notify(message, type) {
    if (type === "error") {
      setError(message);
      setNotice(null);
    } else {
      setNotice(message);
      setError(null);
    }
  }

  function reloadAll() {
    stores.reload();
    items.reload();
  }

  async function deactivate(store) {
    if (!window.confirm("Deactivate " + store.name + "? It must hold no stock.")) return;
    try {
      await api("/stores/" + store.id, { method: "DELETE" });
      notify("Store deactivated.");
      stores.reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Stores & Warehouse"
        subtitle="Store network, stock registers, receiving, issuing, transfers and stocktakes."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => { setEditing(null); setFormOpen(true); }}>Add store</button>
        ) : null}
      />

      <Alert>{error}</Alert>
      <Alert type="success" onClose={() => setNotice(null)}>{notice}</Alert>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "overview", label: "Stock overview" },
          { key: "stores", label: "Stores", count: storeRows.length },
          { key: "items", label: "Items", count: itemRows.length },
          { key: "transfers", label: "Transfers" },
          { key: "movements", label: "Movements" },
          { key: "stocktakes", label: "Stocktakes" },
        ]}
      />

      {tab === "overview" ? <StockOverview /> : null}

      {tab === "stores" ? (
        <Card>
          {stores.loading ? <Spinner /> : null}
          {stores.error ? <Alert>{stores.error}</Alert> : null}
          <Table
            rows={storeRows}
            empty="No stores registered yet. Add a store or warehouse to start receiving stock."
            columns={[
              {
                key: "name",
                label: "Store",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.name}</span>
                    <span className="twm-cell-sub">{row.code} · {row.type}</span>
                  </span>
                ),
              },
              { key: "location", label: "Location", render: (row) => row.location || "—" },
              { key: "manager_name", label: "Manager", render: (row) => row.manager_name || "Not assigned" },
              { key: "capacity", label: "Capacity", align: "right", render: (row) => (row.capacity === null || row.capacity === undefined ? "—" : fmtQty(row.capacity)) },
              { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setDetailId(row.id)}>Open</button>
                    {manager ? (
                      <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => { setEditing(row); setFormOpen(true); }}>Edit</button>
                    ) : null}
                    {manager && row.status === "active" ? (
                      <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => deactivate(row)}>Deactivate</button>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
        </Card>
      ) : null}

      {tab === "items" ? <ItemsPanel role={role} notify={notify} /> : null}
      {tab === "transfers" ? (
        <TransfersPanel stores={storeRows} items={itemRows} role={role} notify={notify} />
      ) : null}
      {tab === "movements" ? <MovementsPanel stores={storeRows} /> : null}
      {tab === "stocktakes" ? <StocktakesPanel stores={storeRows} role={role} notify={notify} /> : null}

      {formOpen ? (
        <StoreForm
          store={editing}
          employees={employeeRows}
          onClose={() => setFormOpen(false)}
          onSaved={(message) => {
            setFormOpen(false);
            setEditing(null);
            notify(message);
            reloadAll();
          }}
        />
      ) : null}

      {detailId ? (
        <StoreDetail
          storeId={detailId}
          role={role}
          notify={notify}
          onClose={() => setDetailId(null)}
          onEdit={(store) => {
            setDetailId(null);
            setEditing(store);
            setFormOpen(true);
          }}
        />
      ) : null}
    </div>
  );
}
