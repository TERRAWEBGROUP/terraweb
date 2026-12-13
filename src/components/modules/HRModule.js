import React, { useEffect, useMemo, useState } from "react";
import { api, buildQuery, useApi, useDebounced } from "./api";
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
  Table,
  Tabs,
  can,
  fmtDate,
  fmtQty,
  idValue,
  today,
} from "./ui";

const EMPLOYEE_EMPTY = {
  employee_no: "",
  fullname: "",
  gender: "",
  phone: "",
  email: "",
  national_id: "",
  date_of_birth: "",
  address: "",
  department_id: "",
  station_id: "",
  route_id: "",
  job_title: "",
  employment_type: "permanent",
  date_hired: "",
  status: "active",
  user_id: "",
  is_driver: false,
  driver_license_no: "",
  notes: "",
};

const LEAVE_TYPES = [
  "Annual leave",
  "Sick leave",
  "Maternity leave",
  "Paternity leave",
  "Compassionate leave",
  "Study leave",
  "Unpaid leave",
];

function daysAgo(n) {
  return new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
}

function employeeLabel(employee) {
  if (!employee) return "—";
  return employee.fullname + " (" + employee.employee_no + ")";
}

function EmployeeForm(props) {
  const { employee, departments, stations, routes, onClose, onSaved } = props;
  const [form, setForm] = useState(EMPLOYEE_EMPTY);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const users = useApi("/modules/users");

  useEffect(() => {
    if (!employee) {
      setForm(EMPLOYEE_EMPTY);
      return;
    }
    setForm({
      ...EMPLOYEE_EMPTY,
      ...employee,
      department_id: employee.department_id ? String(employee.department_id) : "",
      station_id: employee.station_id ? String(employee.station_id) : "",
      route_id: employee.route_id ? String(employee.route_id) : "",
      user_id: employee.user_id ? String(employee.user_id) : "",
      date_of_birth: employee.date_of_birth ? String(employee.date_of_birth).slice(0, 10) : "",
      date_hired: employee.date_hired ? String(employee.date_hired).slice(0, 10) : "",
      is_driver: !!employee.is_driver,
    });
  }, [employee]);

  const userList = (users.data && users.data.data) || [];

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.fullname.trim()) {
      setError("Full name is required.");
      return;
    }
    setSaving(true);
    const body = {
      ...form,
      department_id: idValue(form.department_id),
      station_id: idValue(form.station_id),
      route_id: idValue(form.route_id),
      user_id: idValue(form.user_id),
      is_driver: !!form.is_driver,
    };
    try {
      if (employee) {
        await api("/hr/employees/" + employee.id, { method: "PATCH", body });
      } else {
        await api("/hr/employees", { method: "POST", body });
      }
      onSaved(employee ? "Employee details updated." : "Employee added to the register.");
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
      title={employee ? "Edit employee" : "Add employee"}
      subtitle="Employment details, station and optional application login link."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="employee-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : employee ? "Save changes" : "Add employee"}
          </button>
        </>
      }
    >
      <form id="employee-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Full name" required>
            <input value={form.fullname} onChange={(e) => set("fullname", e.target.value)} placeholder="e.g. Amina Yusuf" />
          </Field>
          <Field label="Employee number" hint="Leave blank to generate automatically.">
            <input value={form.employee_no} onChange={(e) => set("employee_no", e.target.value)} placeholder="EMP-0001" />
          </Field>
          <Field label="Department">
            <select value={form.department_id} onChange={(e) => set("department_id", e.target.value)}>
              <option value="">No department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Work station">
            <select value={form.station_id} onChange={(e) => set("station_id", e.target.value)}>
              <option value="">No station</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>{s.name}{s.location ? " — " + s.location : ""}</option>
              ))}
            </select>
          </Field>
          <Field label="Route" hint="Drivers and field staff are dispatched on this route.">
            <select value={form.route_id} onChange={(e) => set("route_id", e.target.value)}>
              <option value="">No route</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>{r.name}{r.village ? " — " + r.village : ""}</option>
              ))}
            </select>
          </Field>
          <Field label="Job title">
            <input value={form.job_title} onChange={(e) => set("job_title", e.target.value)} placeholder="Store keeper" />
          </Field>
          <Field label="Employment type">
            <select value={form.employment_type} onChange={(e) => set("employment_type", e.target.value)}>
              <option value="permanent">Permanent</option>
              <option value="contract">Contract</option>
              <option value="casual">Casual</option>
              <option value="intern">Intern</option>
            </select>
          </Field>
          <Field label="Date hired">
            <input type="date" value={form.date_hired} onChange={(e) => set("date_hired", e.target.value)} />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => set("status", e.target.value)}>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="terminated">Terminated</option>
            </select>
          </Field>
          <Field label="Phone">
            <input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+255…" />
          </Field>
          <Field label="Email">
            <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
          <Field label="Gender">
            <select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">Not specified</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </Field>
          <Field label="Date of birth">
            <input type="date" value={form.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} />
          </Field>
          <Field label="National ID">
            <input value={form.national_id} onChange={(e) => set("national_id", e.target.value)} />
          </Field>
          <Field label="Linked application login" hint="Optional: connect this employee to a Terraweb user.">
            {userList.length ? (
              <select value={form.user_id} onChange={(e) => set("user_id", e.target.value)}>
                <option value="">Not linked</option>
                {userList.map((u) => (
                  <option key={u.id} value={u.id}>{u.fullname || u.userid} · {u.category || "user"}</option>
                ))}
              </select>
            ) : (
              <input
                value={form.user_id}
                onChange={(e) => set("user_id", e.target.value)}
                placeholder="User database ID (optional)"
              />
            )}
          </Field>
          <Field label="Address" wide>
            <input value={form.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          <Field label="Driver" hint="Drivers become selectable for dispatch trips.">
            <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 38 }}>
              <input
                type="checkbox"
                checked={form.is_driver}
                onChange={(e) => set("is_driver", e.target.checked)}
                style={{ width: 16, minHeight: 16 }}
              />
              This employee can drive delivery trips
            </label>
          </Field>
          <Field label="Driver licence number">
            <input value={form.driver_license_no} onChange={(e) => set("driver_license_no", e.target.value)} />
          </Field>
          <Field label="Notes" wide>
            <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function EquipmentIssueForm(props) {
  const { employee, me, onDone } = props;
  const stores = (me.stores || []).filter(
    (s) => !s.access_level || s.access_level === "operate" || s.access_level === "manage"
  );
  const items = useApi("/hr/items");
  const [form, setForm] = useState({
    store_id: stores.length ? String(stores[0].id) : "",
    item_id: "",
    quantity: "1",
    issue_date: today(),
    expected_return: "",
    condition_on_issue: "good",
    notes: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.store_id || !form.item_id || !form.quantity) {
      setError("Store, item and quantity are required.");
      return;
    }
    setSaving(true);
    try {
      await api("/hr/employees/" + employee.id + "/equipment", {
        method: "POST",
        body: {
          store_id: Number(form.store_id),
          item_id: Number(form.item_id),
          quantity: Number(form.quantity),
          issue_date: form.issue_date || undefined,
          expected_return: form.expected_return || undefined,
          condition_on_issue: form.condition_on_issue || undefined,
          notes: form.notes || undefined,
        },
      });
      onDone("Equipment issued and stock updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <Alert>{error}</Alert>
      {!stores.length ? (
        <Alert type="info">You do not have operation access to any store yet.</Alert>
      ) : null}
      <FormGrid>
        <Field label="Store" required>
          <select value={form.store_id} onChange={(e) => setForm({ ...form, store_id: e.target.value })}>
            <option value="">Select store…</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Item" required>
          <select value={form.item_id} onChange={(e) => setForm({ ...form, item_id: e.target.value })}>
            <option value="">Select item…</option>
            {((items.data && items.data.data) || []).map((item) => (
              <option key={item.id} value={item.id}>{item.name} ({item.sku})</option>
            ))}
          </select>
        </Field>
        <Field label="Quantity" required>
          <input type="number" min="0.01" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
        </Field>
        <Field label="Issue date">
          <input type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
        </Field>
        <Field label="Expected return">
          <input type="date" value={form.expected_return} onChange={(e) => setForm({ ...form, expected_return: e.target.value })} />
        </Field>
        <Field label="Condition on issue">
          <select value={form.condition_on_issue} onChange={(e) => setForm({ ...form, condition_on_issue: e.target.value })}>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="damaged">Damaged</option>
          </select>
        </Field>
        <Field label="Notes" wide>
          <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        </Field>
      </FormGrid>
      <div className="twm-form-actions">
        <button type="submit" className="twm-btn" disabled={saving || !stores.length}>
          {saving ? "Issuing…" : "Issue equipment"}
        </button>
      </div>
    </form>
  );
}

function EquipmentReturn(props) {
  const { issue, onClose, onDone } = props;
  const outstanding = Number(issue.issued_quantity) - Number(issue.returned_quantity);
  const [form, setForm] = useState({
    quantity: String(outstanding),
    condition_on_return: issue.condition_on_return || "good",
    restock: true,
    notes: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api("/hr/equipment/" + issue.id + "/return", {
        method: "POST",
        body: {
          quantity: Number(form.quantity),
          condition_on_return: form.condition_on_return || undefined,
          restock: !!form.restock,
          notes: form.notes || undefined,
        },
      });
      onDone("Equipment return recorded.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title="Return equipment"
      subtitle={issue.item_name + " · outstanding " + fmtQty(outstanding) + " " + (issue.unit || "")}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="return-form" className="twm-btn" disabled={saving}>
            {saving ? "Recording…" : "Record return"}
          </button>
        </>
      }
    >
      <form id="return-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Quantity returned" required>
            <input type="number" min="0.01" step="0.01" max={outstanding} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </Field>
          <Field label="Condition on return">
            <select value={form.condition_on_return} onChange={(e) => setForm({ ...form, condition_on_return: e.target.value })}>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="damaged">Damaged</option>
            </select>
          </Field>
          <Field label="Restock item" wide>
            <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 38 }}>
              <input
                type="checkbox"
                checked={form.restock}
                onChange={(e) => setForm({ ...form, restock: e.target.checked })}
                style={{ width: 16, minHeight: 16 }}
              />
              Add the returned quantity back into store stock
            </label>
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function BalanceForm(props) {
  const { employee, onClose, onDone } = props;
  const [form, setForm] = useState({
    leave_type: LEAVE_TYPES[0],
    year: String(new Date().getFullYear()),
    entitled: "21",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api("/hr/leaves/balances", {
        method: "POST",
        body: {
          employee_id: employee.id,
          leave_type: form.leave_type,
          year: Number(form.year),
          entitled: Number(form.entitled),
        },
      });
      onDone("Leave entitlement saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title="Set leave entitlement"
      subtitle={employee.fullname}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="balance-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : "Save entitlement"}
          </button>
        </>
      }
    >
      <form id="balance-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Leave type" required>
            <input list="leave-types" value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })} />
            <datalist id="leave-types">
              {LEAVE_TYPES.map((type) => <option key={type} value={type} />)}
            </datalist>
          </Field>
          <Field label="Year" required>
            <input type="number" min="2000" max="2100" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
          </Field>
          <Field label="Entitled days" required>
            <input type="number" min="0" step="0.5" value={form.entitled} onChange={(e) => setForm({ ...form, entitled: e.target.value })} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function EmployeeDetail(props) {
  const { employeeId, me, role, onClose, onEdit } = props;
  const detail = useApi("/hr/employees/" + employeeId);
  const [issueOpen, setIssueOpen] = useState(false);
  const [returnIssue, setReturnIssue] = useState(null);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const manager = can(role, "manager");
  const operator = can(role, "operator");
  const employee = detail.data && detail.data.data;

  function refresh(message) {
    if (message) setNotice(message);
    detail.reload();
  }

  return (
    <ModalBox
      open
      wide
      title={employee ? employee.fullname : "Employee profile"}
      subtitle={employee ? employee.employee_no + " · " + (employee.job_title || "No job title") : "Loading…"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Close</button>
          {employee && operator ? (
            <button type="button" className="twm-btn" onClick={() => onEdit(employee)}>Edit employee</button>
          ) : null}
        </>
      }
    >
      {detail.loading ? <Spinner /> : null}
      {detail.error ? <Alert>{detail.error}</Alert> : null}
      {employee ? (
        <>
          <Alert type="success" onClose={() => setNotice(null)}>{notice}</Alert>
          <div className="twm-kv" style={{ marginBottom: 16 }}>
            <div><span>Department</span><strong>{employee.department ? employee.department.name : "—"}</strong></div>
            <div><span>Station</span><strong>{employee.station ? employee.station.name : "—"}</strong></div>
            <div><span>Phone</span><strong>{employee.phone || "—"}</strong></div>
            <div><span>Email</span><strong>{employee.email || "—"}</strong></div>
            <div><span>Employment</span><strong>{employee.employment_type || "—"}</strong></div>
            <div><span>Hired</span><strong>{fmtDate(employee.date_hired)}</strong></div>
            <div><span>Status</span><strong><Badge value={employee.status} /></strong></div>
            <div><span>Driver</span><strong>{employee.is_driver ? "Yes" + (employee.driver_license_no ? " · " + employee.driver_license_no : "") : "No"}</strong></div>
          </div>

          <Card
            title="Equipment held"
            subtitle="Issued from stores and deducted from stock."
            actions={
              operator ? (
                <button type="button" className="twm-btn twm-btn-sm" onClick={() => setIssueOpen((v) => !v)}>
                  {issueOpen ? "Hide issue form" : "Issue equipment"}
                </button>
              ) : null
            }
          >
            {issueOpen ? (
              <EquipmentIssueForm
                employee={employee}
                me={me}
                onDone={(message) => {
                  setIssueOpen(false);
                  refresh(message);
                }}
              />
            ) : null}
            <Table
              rows={employee.equipment || []}
              empty="No equipment has been issued to this employee."
              columns={[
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
                {
                  key: "issued",
                  label: "Issued / returned",
                  render: (row) => fmtQty(row.issued_quantity) + " / " + fmtQty(row.returned_quantity) + " " + (row.unit || ""),
                },
                { key: "issue_date", label: "Issued", render: (row) => fmtDate(row.issue_date) },
                { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  render: (row) =>
                    operator && row.status !== "returned" && row.status !== "written_off" ? (
                      <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setReturnIssue(row)}>
                        Return
                      </button>
                    ) : null,
                },
              ]}
            />
          </Card>

          <Card
            title="Leave balances"
            subtitle={"Current year (" + new Date().getFullYear() + ")"}
            actions={
              manager ? (
                <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setBalanceOpen(true)}>
                  Set entitlement
                </button>
              ) : null
            }
          >
            <Table
              rows={employee.leave_balances || []}
              empty="No leave balances set for this year."
              columns={[
                { key: "leave_type", label: "Leave type" },
                { key: "entitled", label: "Entitled", render: (row) => fmtQty(row.entitled) },
                { key: "used", label: "Used", render: (row) => fmtQty(row.used) },
                { key: "remaining", label: "Remaining", render: (row) => <strong>{fmtQty(row.remaining)}</strong> },
              ]}
            />
          </Card>

          {issueOpen ? null : null}
          {returnIssue ? (
            <EquipmentReturn
              issue={returnIssue}
              onClose={() => setReturnIssue(null)}
              onDone={(message) => {
                setReturnIssue(null);
                refresh(message);
              }}
            />
          ) : null}
          {balanceOpen ? (
            <BalanceForm
              employee={employee}
              onClose={() => setBalanceOpen(false)}
              onDone={(message) => {
                setBalanceOpen(false);
                refresh(message);
              }}
            />
          ) : null}
        </>
      ) : null}
    </ModalBox>
  );
}

function OrgPanel(props) {
  const { departments, stations, role, reload, notify } = props;
  const operator = can(role, "operator");
  const manager = can(role, "manager");
  const [editing, setEditing] = useState(null); // {kind, row}
  const [form, setForm] = useState({ name: "", location: "", description: "" });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  function open(kind, row) {
    setEditing({ kind, row });
    setForm({
      name: row ? row.name : "",
      location: row && row.location ? row.location : "",
      description: row && row.description ? row.description : "",
    });
    setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    const kindPath = editing.kind === "department" ? "departments" : "stations";
    const body = { name: form.name, description: form.description };
    if (editing.kind === "station") body.location = form.location;
    try {
      if (editing.row) {
        await api("/hr/" + kindPath + "/" + editing.row.id, { method: "PATCH", body });
      } else {
        await api("/hr/" + kindPath, { method: "POST", body });
      }
      setEditing(null);
      notify((editing.kind === "department" ? "Department" : "Station") + " saved.");
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(kind, row) {
    if (!window.confirm("Delete " + row.name + "? Employees must be reassigned first.")) return;
    try {
      await api("/hr/" + (kind === "department" ? "departments" : "stations") + "/" + row.id, { method: "DELETE" });
      notify("Deleted.");
      reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function renderList(kind, rows) {
    return (
      <Table
        rows={rows}
        empty={"No " + kind + "s yet."}
        columns={[
          {
            key: "name",
            label: "Name",
            render: (row) => (
              <span>
                <span className="twm-cell-main">{row.name}</span>
                <span className="twm-cell-sub">
                  {kind === "station" ? row.location || "No location" : row.description || "No description"}
                </span>
              </span>
            ),
          },
          {
            key: "actions",
            label: "",
            align: "right",
            render: (row) => (
              <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                {operator ? (
                  <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => open(kind, row)}>Edit</button>
                ) : null}
                {manager ? (
                  <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => remove(kind, row)}>Delete</button>
                ) : null}
              </div>
            ),
          },
        ]}
      />
    );
  }

  return (
    <div>
      <SectionHeader
        title="Departments & stations"
        subtitle="Structure the organisation for employee placement and attendance."
      />
      <Card
        title="Departments"
        actions={operator ? (
          <button type="button" className="twm-btn twm-btn-sm" onClick={() => open("department", null)}>Add department</button>
        ) : null}
      >
        {renderList("department", departments)}
      </Card>
      <Card
        title="Work stations"
        actions={operator ? (
          <button type="button" className="twm-btn twm-btn-sm" onClick={() => open("station", null)}>Add station</button>
        ) : null}
      >
        {renderList("station", stations)}
      </Card>

      {editing ? (
        <ModalBox
          open
          title={(editing.row ? "Edit " : "Add ") + editing.kind}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="twm-btn twm-btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" form="org-form" className="twm-btn" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
            </>
          }
        >
          <form id="org-form" onSubmit={submit}>
            <Alert>{error}</Alert>
            <FormGrid>
              <Field label="Name" required wide>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              {editing.kind === "station" ? (
                <Field label="Location" wide>
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
                </Field>
              ) : null}
              <Field label="Description" wide>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
            </FormGrid>
          </form>
        </ModalBox>
      ) : null}
    </div>
  );
}

function AttendancePanel(props) {
  const { employees, role, notify } = props;
  const operator = can(role, "operator");
  const mgr = can(role, "manager");
  const [mode, setMode] = useState("records");
  const [filters, setFilters] = useState({ employee_id: "", status: "", from: daysAgo(30), to: today() });
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: "",
    attendance_date: today(),
    status: "present",
    check_in: "",
    check_out: "",
    notes: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reportFrom, setReportFrom] = useState(daysAgo(30));
  const [reportTo, setReportTo] = useState(today());

  const listPath =
    "/hr/attendance" +
    buildQuery({
      employee_id: filters.employee_id,
      status: filters.status,
      from: filters.from,
      to: filters.to,
      page,
      limit: 20,
    });
  const list = useApi(mode === "records" ? listPath : null);
  const reportPath =
    mode === "report"
      ? "/hr/attendance/report" + buildQuery({ from: reportFrom, to: reportTo })
      : null;
  const report = useApi(reportPath);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.employee_id) {
      setError("Choose an employee.");
      return;
    }
    setSaving(true);
    try {
      await api("/hr/attendance", {
        method: "POST",
        body: {
          employee_id: Number(form.employee_id),
          attendance_date: form.attendance_date,
          status: form.status,
          check_in: form.check_in ? new Date(form.check_in).toISOString() : null,
          check_out: form.check_out ? new Date(form.check_out).toISOString() : null,
          notes: form.notes,
        },
      });
      setFormOpen(false);
      notify("Attendance recorded.");
      list.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <SectionHeader
        title="Attendance"
        subtitle="Daily presence, lateness and hours worked."
        actions={
          <>
            <button
              type="button"
              className={"twm-btn " + (mode === "records" ? "" : "twm-btn-ghost")}
              onClick={() => setMode("records")}
            >
              Daily records
            </button>
            <button
              type="button"
              className={"twm-btn " + (mode === "report" ? "" : "twm-btn-ghost")}
              onClick={() => setMode("report")}
            >
              Summary report
            </button>
            {operator ? (
              <button type="button" className="twm-btn twm-btn-dark" onClick={() => setFormOpen(true)}>
                Record attendance
              </button>
            ) : null}
          </>
        }
      />

      {mode === "records" ? (
        <Card>
          <div className="twm-toolbar">
            <Field label="Employee">
              <select
                value={filters.employee_id}
                onChange={(e) => { setPage(1); setFilters({ ...filters, employee_id: e.target.value }); }}
              >
                <option value="">All employees</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{employeeLabel(emp)}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }); }}>
                <option value="">All statuses</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
                <option value="leave">On leave</option>
                <option value="half_day">Half day</option>
                <option value="holiday">Holiday</option>
              </select>
            </Field>
            <Field label="From">
              <input type="date" value={filters.from} onChange={(e) => { setPage(1); setFilters({ ...filters, from: e.target.value }); }} />
            </Field>
            <Field label="To">
              <input type="date" value={filters.to} onChange={(e) => { setPage(1); setFilters({ ...filters, to: e.target.value }); }} />
            </Field>
          </div>
          {list.loading ? <Spinner /> : null}
          {list.error ? <Alert>{list.error}</Alert> : null}
          <Table
            rows={(list.data && list.data.data) || []}
            empty="No attendance records for this period."
            columns={[
              { key: "attendance_date", label: "Date", render: (row) => fmtDate(row.attendance_date) },
              {
                key: "employee",
                label: "Employee",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.fullname}</span>
                    <span className="twm-cell-sub">{row.employee_no}</span>
                  </span>
                ),
              },
              { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
              { key: "check_in", label: "Check in", render: (row) => (row.check_in ? new Date(row.check_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—") },
              { key: "check_out", label: "Check out", render: (row) => (row.check_out ? new Date(row.check_out).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—") },
              { key: "hours_worked", label: "Hours", render: (row) => (row.hours_worked === null ? "—" : fmtQty(row.hours_worked)) },
              { key: "notes", label: "Notes", render: (row) => row.notes || "—" },
            ]}
          />
          {list.data ? (
            <Pager page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
          ) : null}
        </Card>
      ) : (
        <Card title="Attendance summary" subtitle="Present, late, absent, leave and total hours.">
          <div className="twm-toolbar">
            <Field label="From">
              <input type="date" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} />
            </Field>
            <Field label="To">
              <input type="date" value={reportTo} onChange={(e) => setReportTo(e.target.value)} />
            </Field>
            <button type="button" className="twm-btn" onClick={() => report.reload()}>Refresh report</button>
          </div>
          {report.loading ? <Spinner /> : null}
          {report.error ? <Alert>{report.error}</Alert> : null}
          <Table
            rows={(report.data && report.data.data) || []}
            empty="No employees found."
            columns={[
              {
                key: "employee",
                label: "Employee",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.fullname}</span>
                    <span className="twm-cell-sub">{row.employee_no}</span>
                  </span>
                ),
              },
              { key: "present_days", label: "Present", align: "right" },
              { key: "late_days", label: "Late", align: "right" },
              { key: "absent_days", label: "Absent", align: "right" },
              { key: "leave_days", label: "Leave", align: "right" },
              { key: "total_hours", label: "Total hours", align: "right", render: (row) => fmtQty(row.total_hours) },
            ]}
          />
          {mgr ? null : null}
        </Card>
      )}

      {formOpen ? (
        <ModalBox
          open
          title="Record attendance"
          subtitle="Recording the same employee and date again updates the entry."
          onClose={() => setFormOpen(false)}
          footer={
            <>
              <button type="button" className="twm-btn twm-btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" form="attendance-form" className="twm-btn" disabled={saving}>
                {saving ? "Saving…" : "Save attendance"}
              </button>
            </>
          }
        >
          <form id="attendance-form" onSubmit={submit}>
            <Alert>{error}</Alert>
            <FormGrid>
              <Field label="Employee" required>
                <select value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                  <option value="">Select employee…</option>
                  {employees.map((emp) => <option key={emp.id} value={emp.id}>{employeeLabel(emp)}</option>)}
                </select>
              </Field>
              <Field label="Date" required>
                <input type="date" value={form.attendance_date} onChange={(e) => setForm({ ...form, attendance_date: e.target.value })} />
              </Field>
              <Field label="Status">
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="absent">Absent</option>
                  <option value="leave">On leave</option>
                  <option value="half_day">Half day</option>
                  <option value="holiday">Holiday</option>
                </select>
              </Field>
              <Field label="Check in">
                <input type="datetime-local" value={form.check_in} onChange={(e) => setForm({ ...form, check_in: e.target.value })} />
              </Field>
              <Field label="Check out">
                <input type="datetime-local" value={form.check_out} onChange={(e) => setForm({ ...form, check_out: e.target.value })} />
              </Field>
              <Field label="Notes" wide>
                <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </Field>
            </FormGrid>
          </form>
        </ModalBox>
      ) : null}
    </div>
  );
}

function LeavePanel(props) {
  const { employees, role, notify } = props;
  const operator = can(role, "operator");
  const manager = can(role, "manager");
  const [mode, setMode] = useState("applications");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [applyOpen, setApplyOpen] = useState(false);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: "",
    leave_type: LEAVE_TYPES[0],
    start_date: today(),
    end_date: today(),
    reason: "",
  });
  const [balanceEmployee, setBalanceEmployee] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [year, setYear] = useState(String(new Date().getFullYear()));

  const listPath = "/hr/leaves" + buildQuery({ status, page, limit: 20 });
  const list = useApi(mode === "applications" ? listPath : null);
  const balancesPath =
    mode === "balances"
      ? "/hr/leaves/balances" + buildQuery({ year, employee_id: balanceEmployee })
      : null;
  const balances = useApi(balancesPath);

  const previewDays = useMemo(() => {
    if (!form.start_date || !form.end_date) return 0;
    const start = new Date(form.start_date + "T00:00:00Z");
    const end = new Date(form.end_date + "T00:00:00Z");
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 0;
    return Math.floor((end - start) / 86400000) + 1;
  }, [form.start_date, form.end_date]);

  async function apply(event) {
    event.preventDefault();
    setError(null);
    if (!form.employee_id) {
      setError("Choose an employee.");
      return;
    }
    setSaving(true);
    try {
      await api("/hr/leaves", {
        method: "POST",
        body: {
          employee_id: Number(form.employee_id),
          leave_type: form.leave_type,
          start_date: form.start_date,
          end_date: form.end_date,
          reason: form.reason,
        },
      });
      setApplyOpen(false);
      notify("Leave application submitted for approval.");
      list.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function decide(row, action) {
    let notes = "";
    if (action === "approve" || action === "reject") {
      const entered = window.prompt(
        action === "approve" ? "Approval notes (optional):" : "Reason for rejection (optional):",
        ""
      );
      if (entered === null) return;
      notes = entered;
    }
    if (action === "cancel" && !window.confirm("Cancel this pending leave application?")) return;
    const verb = action === "approve" ? "approved" : action === "reject" ? "rejected" : "cancelled";
    try {
      await api("/hr/leaves/" + row.id + "/" + action, {
        method: "POST",
        body: { decision_notes: notes },
      });
      notify("Leave application " + verb + ".");
      list.reload();
      balances.reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Leave"
        subtitle="Applications, approvals and annual balances."
        actions={
          <>
            <button type="button" className={"twm-btn " + (mode === "applications" ? "" : "twm-btn-ghost")} onClick={() => setMode("applications")}>
              Applications
            </button>
            <button type="button" className={"twm-btn " + (mode === "balances" ? "" : "twm-btn-ghost")} onClick={() => setMode("balances")}>
              Balances
            </button>
            {operator ? (
              <button type="button" className="twm-btn twm-btn-dark" onClick={() => setApplyOpen(true)}>
                Apply for leave
              </button>
            ) : null}
          </>
        }
      />

      {mode === "applications" ? (
        <Card>
          <div className="twm-toolbar">
            <Field label="Status">
              <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
                <option value="">All applications</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </Field>
          </div>
          {list.loading ? <Spinner /> : null}
          {list.error ? <Alert>{list.error}</Alert> : null}
          <Table
            rows={(list.data && list.data.data) || []}
            empty="No leave applications found."
            columns={[
              {
                key: "employee",
                label: "Employee",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.employee_name}</span>
                    <span className="twm-cell-sub">{row.employee_no}</span>
                  </span>
                ),
              },
              { key: "leave_type", label: "Type" },
              { key: "start_date", label: "From", render: (row) => fmtDate(row.start_date) },
              { key: "end_date", label: "To", render: (row) => fmtDate(row.end_date) },
              { key: "days", label: "Days", align: "right", render: (row) => fmtQty(row.days) },
              { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                    {manager && row.status === "pending" ? (
                      <>
                        <button type="button" className="twm-btn twm-btn-sm" onClick={() => decide(row, "approve")}>Approve</button>
                        <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => decide(row, "reject")}>Reject</button>
                      </>
                    ) : null}
                    {operator && row.status === "pending" ? (
                      <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => decide(row, "cancel")}>Cancel</button>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
          {list.data ? <Pager page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} /> : null}
        </Card>
      ) : (
        <Card>
          <div className="twm-toolbar">
            <Field label="Year">
              <input type="number" min="2000" max="2100" value={year} onChange={(e) => setYear(e.target.value)} />
            </Field>
            <Field label="Employee">
              <select value={balanceEmployee} onChange={(e) => setBalanceEmployee(e.target.value)}>
                <option value="">All employees</option>
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{employeeLabel(emp)}</option>)}
              </select>
            </Field>
            {manager ? (
              <button type="button" className="twm-btn" onClick={() => setBalanceOpen(true)}>Set entitlement</button>
            ) : null}
          </div>
          {balances.loading ? <Spinner /> : null}
          {balances.error ? <Alert>{balances.error}</Alert> : null}
          <Table
            rows={(balances.data && balances.data.data) || []}
            empty="No leave balances for this year."
            columns={[
              {
                key: "employee",
                label: "Employee",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.employee_name}</span>
                    <span className="twm-cell-sub">{row.employee_no}</span>
                  </span>
                ),
              },
              { key: "leave_type", label: "Leave type" },
              { key: "entitled", label: "Entitled", align: "right", render: (row) => fmtQty(row.entitled) },
              { key: "used", label: "Used", align: "right", render: (row) => fmtQty(row.used) },
              { key: "remaining", label: "Remaining", align: "right", render: (row) => <strong>{fmtQty(row.remaining)}</strong> },
            ]}
          />
        </Card>
      )}

      {applyOpen ? (
        <ModalBox
          open
          title="Apply for leave"
          subtitle="Applications are submitted as pending for manager approval."
          onClose={() => setApplyOpen(false)}
          footer={
            <>
              <button type="button" className="twm-btn twm-btn-ghost" onClick={() => setApplyOpen(false)}>Cancel</button>
              <button type="submit" form="leave-form" className="twm-btn" disabled={saving}>
                {saving ? "Submitting…" : "Submit application"}
              </button>
            </>
          }
        >
          <form id="leave-form" onSubmit={apply}>
            <Alert>{error}</Alert>
            <FormGrid>
              <Field label="Employee" required>
                <select value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                  <option value="">Select employee…</option>
                  {employees.map((emp) => <option key={emp.id} value={emp.id}>{employeeLabel(emp)}</option>)}
                </select>
              </Field>
              <Field label="Leave type" required>
                <input list="leave-type-options" value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })} />
                <datalist id="leave-type-options">
                  {LEAVE_TYPES.map((type) => <option key={type} value={type} />)}
                </datalist>
              </Field>
              <Field label="Start date" required>
                <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </Field>
              <Field label="End date" required hint={previewDays ? previewDays + " calendar day(s)" : "End date must be after start date"}>
                <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </Field>
              <Field label="Reason" wide>
                <textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
              </Field>
            </FormGrid>
          </form>
        </ModalBox>
      ) : null}

      {balanceOpen && employees.length ? (
        <BalanceForm
          employee={balanceEmployee ? employees.find((e) => String(e.id) === String(balanceEmployee)) : employees[0]}
          onClose={() => setBalanceOpen(false)}
          onDone={(message) => {
            setBalanceOpen(false);
            notify(message);
            balances.reload();
          }}
        />
      ) : null}
    </div>
  );
}

const ROUTE_EMPTY = {
  name: "",
  code: "",
  village: "",
  ward: "",
  subcounty: "",
  county: "",
  description: "",
  status: "active",
};

function RoutesPanel(props) {
  const { routes, role, reload, notify } = props;
  const operator = can(role, "operator");
  const manager = can(role, "manager");
  const rows = (routes.data && routes.data.data) || [];
  const [editing, setEditing] = useState(null); // null closed; {} add; {row} edit
  const [form, setForm] = useState(ROUTE_EMPTY);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  function open(row) {
    setEditing(row ? { row } : {});
    setForm(row ? { ...ROUTE_EMPTY, ...row } : ROUTE_EMPTY);
    setError(null);
  }

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError("Route name is required.");
      return;
    }
    setSaving(true);
    const body = {
      name: form.name,
      code: form.code,
      village: form.village,
      ward: form.ward,
      subcounty: form.subcounty,
      county: form.county,
      description: form.description,
      status: form.status,
    };
    try {
      if (editing.row) {
        await api("/hr/routes/" + editing.row.id, { method: "PATCH", body });
        notify("Route updated.");
      } else {
        await api("/hr/routes", { method: "POST", body });
        notify("Route created.");
      }
      setEditing(null);
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    if (!window.confirm('Delete route "' + row.name + '"? Staff and records must be reassigned first.')) return;
    try {
      await api("/hr/routes/" + row.id, { method: "DELETE" });
      notify("Route deleted.");
      reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Routes & villages"
        subtitle="Each route represents the village or collection area covered by a clerk. Harvest records inherit the route and village."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => open(null)}>Add route</button>
        ) : null}
      />

      {routes.error ? <Alert>{routes.error}</Alert> : null}

      <Card>
        <Table
          rows={rows}
          empty="No routes yet. Add the collection routes your clerks cover."
          columns={[
            {
              key: "name",
              label: "Route",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.name}</span>
                  <span className="twm-cell-sub">
                    {[row.code, row.village || "No village"].filter(Boolean).join(" · ")}
                  </span>
                </span>
              ),
            },
            { key: "ward", label: "Ward", render: (row) => row.ward || "—" },
            { key: "clerk_count", label: "Clerks", align: "center", render: (row) => row.clerk_count || 0 },
            { key: "farmer_count", label: "Farmers", align: "center", render: (row) => row.farmer_count || 0 },
            { key: "record_count", label: "Records", align: "center", render: (row) => row.record_count || 0 },
            { key: "total_weight", label: "Harvested", align: "right", render: (row) => fmtQty(row.total_weight) },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                  {operator ? (
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => open(row)}>Edit</button>
                  ) : null}
                  {manager ? (
                    <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => remove(row)}>Delete</button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      </Card>

      {editing ? (
        <ModalBox
          open
          wide
          title={editing.row ? "Edit route" : "Add route"}
          subtitle="Routes separate data by village so harvest totals can be reported per route."
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="twm-btn twm-btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" form="route-form" className="twm-btn" disabled={saving}>
                {saving ? "Saving…" : "Save route"}
              </button>
            </>
          }
        >
          <form id="route-form" onSubmit={submit}>
            <Alert>{error}</Alert>
            <FormGrid>
              <Field label="Route name" required>
                <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Gatamura East" />
              </Field>
              <Field label="Route code" hint="Short code used on reports, e.g. GT-E.">
                <input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="GT-E" />
              </Field>
              <Field label="Village">
                <input value={form.village} onChange={(e) => set("village", e.target.value)} placeholder="Village name" />
              </Field>
              <Field label="Ward">
                <input value={form.ward} onChange={(e) => set("ward", e.target.value)} />
              </Field>
              <Field label="Sub-county">
                <input value={form.subcounty} onChange={(e) => set("subcounty", e.target.value)} />
              </Field>
              <Field label="County">
                <input value={form.county} onChange={(e) => set("county", e.target.value)} />
              </Field>
              <Field label="Status">
                <select value={form.status} onChange={(e) => set("status", e.target.value)}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </Field>
              <Field label="Description" wide>
                <textarea value={form.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
            </FormGrid>
          </form>
        </ModalBox>
      ) : null}
    </div>
  );
}

const CLERK_EMPTY = {
  fullname: "",
  email: "",
  username: "",
  phone: "",
  gender: "",
  route_id: "",
  password: "",
};

function ClerksPanel(props) {
  const { routes, role, notify } = props;
  const operator = can(role, "operator");
  const [filters, setFilters] = useState({ q: "", route_id: "", status: "" });
  const debouncedQ = useDebounced(filters.q);
  const listPath =
    "/hr/clerks" +
    buildQuery({ q: debouncedQ, route_id: filters.route_id, status: filters.status });
  const clerks = useApi(listPath);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(CLERK_EMPTY);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [credentials, setCredentials] = useState(null);

  const rows = (clerks.data && clerks.data.data) || [];

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.fullname.trim()) return setError("Full name is required.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("A valid email is required.");
    setSaving(true);
    try {
      const created = await api("/hr/clerks", {
        method: "POST",
        body: {
          fullname: form.fullname,
          email: form.email,
          username: form.username,
          phone: form.phone,
          gender: form.gender,
          route_id: idValue(form.route_id),
          password: form.password,
        },
      });
      setFormOpen(false);
      setForm(CLERK_EMPTY);
      setCredentials({
        email: created.data && created.data.email,
        password: created.temporary_password,
      });
      notify("Clerk account created.");
      clerks.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateClerk(row, patch) {
    try {
      await api("/hr/clerks/" + row.id, { method: "PATCH", body: patch });
      notify("Field staff updated.");
      clerks.reload();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Field staff (clerks)"
        subtitle="Clerks collect harvest data for a route. Assign each clerk to the route they cover."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => { setError(null); setForm(CLERK_EMPTY); setFormOpen(true); }}>
            Add clerk
          </button>
        ) : null}
      />

      {credentials ? (
        <Alert type="success" onClose={() => setCredentials(null)}>
          Clerk account created{credentials.email ? " for " + credentials.email : ""}.
          {credentials.password ? " Temporary password: " + credentials.password : " Password set by you."}
          {" "}Share it securely; it will not be shown again.
        </Alert>
      ) : null}

      <Card>
        <div className="twm-toolbar">
          <Field label="Search">
            <input
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Name, email or phone"
            />
          </Field>
          <Field label="Route">
            <select value={filters.route_id} onChange={(e) => setFilters({ ...filters, route_id: e.target.value })}>
              <option value="">All routes</option>
              <option value="unassigned">Unassigned</option>
              {routes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="pending">Pending</option>
            </select>
          </Field>
        </div>

        {clerks.loading ? <Spinner /> : null}
        {clerks.error ? <Alert>{clerks.error}</Alert> : null}

        <Table
          rows={rows}
          empty="No clerks match these filters."
          columns={[
            {
              key: "fullname",
              label: "Clerk",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.fullname}</span>
                  <span className="twm-cell-sub">{row.email || row.phone || "No contact"}</span>
                </span>
              ),
            },
            {
              key: "route_id",
              label: "Route",
              render: (row) => operator ? (
                <select
                  value={row.route_id || ""}
                  onChange={(e) => updateClerk(row, { route_id: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">Unassigned</option>
                  {routes.map((r) => <option key={r.id} value={r.id}>{r.name}{r.village ? " — " + r.village : ""}</option>)}
                </select>
              ) : (row.route_name || "Unassigned"),
            },
            {
              key: "status",
              label: "Status",
              render: (row) => operator ? (
                <select value={row.status || "active"} onChange={(e) => updateClerk(row, { status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="pending">Pending</option>
                </select>
              ) : <Badge value={row.status} />,
            },
            { key: "joined", label: "Joined", render: (row) => fmtDate(row.joined) },
          ]}
        />
      </Card>

      {formOpen ? (
        <ModalBox
          open
          wide
          title="Add clerk"
          subtitle="Creates a dashboard login for a field clerk and assigns their route."
          onClose={() => setFormOpen(false)}
          footer={
            <>
              <button type="button" className="twm-btn twm-btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" form="clerk-form" className="twm-btn" disabled={saving}>
                {saving ? "Creating…" : "Create clerk"}
              </button>
            </>
          }
        >
          <form id="clerk-form" onSubmit={submit}>
            <Alert>{error}</Alert>
            <FormGrid>
              <Field label="Full name" required>
                <input value={form.fullname} onChange={(e) => set("fullname", e.target.value)} />
              </Field>
              <Field label="Email" required>
                <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
              </Field>
              <Field label="Username" hint="Defaults to the email name.">
                <input value={form.username} onChange={(e) => set("username", e.target.value)} />
              </Field>
              <Field label="Phone">
                <input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
              </Field>
              <Field label="Gender">
                <select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
                  <option value="">Not set</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </Field>
              <Field label="Route">
                <select value={form.route_id} onChange={(e) => set("route_id", e.target.value)}>
                  <option value="">Unassigned</option>
                  {routes.map((r) => <option key={r.id} value={r.id}>{r.name}{r.village ? " — " + r.village : ""}</option>)}
                </select>
              </Field>
              <Field label="Password" hint="Leave blank to generate a temporary password.">
                <input value={form.password} onChange={(e) => set("password", e.target.value)} />
              </Field>
            </FormGrid>
          </form>
        </ModalBox>
      ) : null}
    </div>
  );
}

export default function HRModule(props) {
  const { me, role } = props;
  const [tab, setTab] = useState("employees");
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  const departments = useApi("/hr/departments");
  const stations = useApi("/hr/stations");
  const routes = useApi("/hr/routes");
  const employees = useApi("/hr/employees?limit=200");

  const [filters, setFilters] = useState({ q: "", department_id: "", station_id: "", status: "" });
  const debouncedQ = useDebounced(filters.q);
  const [page, setPage] = useState(1);

  const listPath =
    "/hr/employees" +
    buildQuery({
      q: debouncedQ,
      department_id: filters.department_id,
      station_id: filters.station_id,
      status: filters.status,
      page,
      limit: 20,
    });
  const employeeList = useApi(tab === "employees" ? listPath : null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const operator = can(role, "operator");
  const manager = can(role, "manager");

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
    departments.reload();
    stations.reload();
    routes.reload();
    employees.reload();
    employeeList.reload();
  }

  async function deactivate(row) {
    if (!window.confirm("Terminate " + row.fullname + "? The record is retained for history.")) return;
    try {
      await api("/hr/employees/" + row.id, { method: "DELETE" });
      notify("Employee marked as terminated.");
      reloadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  const departmentRows = (departments.data && departments.data.data) || [];
  const stationRows = (stations.data && stations.data.data) || [];
  const routeRows = (routes.data && routes.data.data) || [];
  const employeeRows = (employees.data && employees.data.data) || [];

  return (
    <div>
      <SectionHeader
        title="Human Resources"
        subtitle="Employee register, field clerks, collection routes, attendance, leave and equipment."
        actions={
          operator ? (
            <button
              type="button"
              className="twm-btn"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              Add employee
            </button>
          ) : null
        }
      />

      <Alert>{error}</Alert>
      <Alert type="success" onClose={() => setNotice(null)}>{notice}</Alert>

      <Tabs
        active={tab}
        onChange={(key) => { setTab(key); setPage(1); }}
        tabs={[
          { key: "employees", label: "Employees" },
          { key: "clerks", label: "Field staff" },
          { key: "routes", label: "Routes & villages" },
          { key: "attendance", label: "Attendance" },
          { key: "leave", label: "Leave" },
          { key: "org", label: "Departments & stations" },
        ]}
      />

      {tab === "employees" ? (
        <Card>
          <div className="twm-toolbar">
            <Field label="Search">
              <input
                value={filters.q}
                onChange={(e) => { setPage(1); setFilters({ ...filters, q: e.target.value }); }}
                placeholder="Name, number, phone or email"
              />
            </Field>
            <Field label="Department">
              <select value={filters.department_id} onChange={(e) => { setPage(1); setFilters({ ...filters, department_id: e.target.value }); }}>
                <option value="">All departments</option>
                {departmentRows.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Station">
              <select value={filters.station_id} onChange={(e) => { setPage(1); setFilters({ ...filters, station_id: e.target.value }); }}>
                <option value="">All stations</option>
                {stationRows.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }); }}>
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="terminated">Terminated</option>
              </select>
            </Field>
          </div>

          {employeeList.loading ? <Spinner /> : null}
          {employeeList.error ? <Alert>{employeeList.error}</Alert> : null}
          <Table
            rows={(employeeList.data && employeeList.data.data) || []}
            empty="No employees match these filters. Add your first employee to begin."
            columns={[
              {
                key: "fullname",
                label: "Employee",
                render: (row) => (
                  <span>
                    <span className="twm-cell-main">{row.fullname}</span>
                    <span className="twm-cell-sub">{row.employee_no} · {row.job_title || "No job title"}</span>
                  </span>
                ),
              },
              { key: "department_name", label: "Department", render: (row) => row.department_name || "—" },
              { key: "station_name", label: "Station", render: (row) => row.station_name || "—" },
              {
                key: "route_name",
                label: "Route",
                render: (row) => row.route_name
                  ? <span>{row.route_name}<span className="twm-cell-sub">{row.route_village || "No village"}</span></span>
                  : "—",
              },
              { key: "phone", label: "Phone", render: (row) => row.phone || "—" },
              { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
              {
                key: "actions",
                label: "",
                align: "right",
                render: (row) => (
                  <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setDetailId(row.id)}>
                      View
                    </button>
                    {operator ? (
                      <button
                        type="button"
                        className="twm-btn twm-btn-ghost twm-btn-sm"
                        onClick={() => { setEditing(row); setFormOpen(true); }}
                      >
                        Edit
                      </button>
                    ) : null}
                    {manager && row.status !== "terminated" ? (
                      <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => deactivate(row)}>
                        Terminate
                      </button>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
          {employeeList.data ? (
            <Pager
              page={employeeList.data.page}
              limit={employeeList.data.limit}
              total={employeeList.data.total}
              onPage={setPage}
            />
          ) : null}
        </Card>
      ) : null}

      {tab === "clerks" ? (
        <ClerksPanel routes={routeRows} role={role} notify={notify} />
      ) : null}

      {tab === "routes" ? (
        <RoutesPanel routes={routes} role={role} reload={reloadAll} notify={notify} />
      ) : null}

      {tab === "attendance" ? (
        <AttendancePanel employees={employeeRows} role={role} notify={notify} />
      ) : null}

      {tab === "leave" ? (
        <LeavePanel employees={employeeRows} role={role} notify={notify} />
      ) : null}

      {tab === "org" ? (
        <OrgPanel
          departments={departmentRows}
          stations={stationRows}
          role={role}
          reload={reloadAll}
          notify={notify}
        />
      ) : null}

      {formOpen ? (
        <EmployeeForm
          employee={editing}
          departments={departmentRows}
          stations={stationRows}
          routes={routeRows}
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
        <EmployeeDetail
          employeeId={detailId}
          me={me}
          role={role}
          onClose={() => setDetailId(null)}
          onEdit={(employee) => {
            setDetailId(null);
            setEditing(employee);
            setFormOpen(true);
          }}
        />
      ) : null}
    </div>
  );
}
