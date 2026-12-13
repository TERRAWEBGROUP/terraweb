import React, { useEffect, useMemo, useState } from "react";
import "./ModulePortal.css";
import { api, useApi } from "./api";
import {
  Alert,
  Badge,
  Card,
  Field,
  FormGrid,
  SectionHeader,
  Spinner,
  StatCard,
  Table,
} from "./ui";
import HRModule from "./HRModule";
import StoresModule from "./StoresModule";
import DispatchModule from "./DispatchModule";

const MODULE_INFO = {
  hr: {
    label: "Human Resources",
    short: "HR",
    description:
      "People, attendance, leave and equipment held by employees.",
  },
  stores: {
    label: "Stores & Warehouse",
    short: "Stores",
    description:
      "Store network, item registry, stock levels, transfers and stocktakes.",
  },
  dispatch: {
    label: "Dispatch & Distribution",
    short: "Dispatch",
    description:
      "Orders, picking, packing, vehicles, drivers, trips and proof of delivery.",
  },
};

function RolesPanel(props) {
  const roles = useApi("/modules/roles");
  const users = useApi(props.isAdmin ? "/modules/users" : null);
  const [form, setForm] = useState({ user_id: "", module: "hr", role: "viewer" });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  const userList = (users.data && users.data.data) || [];

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!form.user_id) {
      setError("Choose the user who should receive module access.");
      return;
    }
    setSaving(true);
    try {
      await api("/modules/roles", {
        method: "POST",
        body: {
          user_id: Number(form.user_id),
          module: form.module,
          role: form.role,
        },
      });
      setNotice("Module access saved.");
      roles.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    if (!window.confirm("Remove " + row.module.toUpperCase() + " access for " + row.fullname + "?")) {
      return;
    }
    setError(null);
    try {
      await api("/modules/roles/" + row.id, { method: "DELETE" });
      roles.reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <SectionHeader
        title="Access control"
        subtitle="Grant module roles to company users. Administrators always have full access."
      />
      <Card title="Grant or change a module role">
        <form onSubmit={submit}>
          <FormGrid className="twm-form-grid">
            <Field label="User" required>
              <select
                value={form.user_id}
                onChange={(e) => setForm({ ...form, user_id: e.target.value })}
              >
                <option value="">Select user…</option>
                {userList.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.fullname || user.userid} · {user.category || "user"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Module" required>
              <select
                value={form.module}
                onChange={(e) => setForm({ ...form, module: e.target.value })}
              >
                {Object.keys(MODULE_INFO).map((key) => (
                  <option key={key} value={key}>
                    {MODULE_INFO[key].label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Role" required>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="viewer">Viewer — read only</option>
                <option value="operator">Operator — day-to-day actions</option>
                <option value="manager">Manager — approvals and control</option>
                <option value="admin">Module admin</option>
              </select>
            </Field>
            <div className="twm-form-actions" style={{ alignSelf: "end" }}>
              <button type="submit" className="twm-btn" disabled={saving}>
                {saving ? "Saving…" : "Save access"}
              </button>
            </div>
          </FormGrid>
        </form>
        <Alert>{error}</Alert>
        <Alert type="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      </Card>

      <Card title="Current module roles">
        {roles.loading ? <Spinner /> : null}
        {roles.error ? <Alert>{roles.error}</Alert> : null}
        <Table
          rows={(roles.data && roles.data.data) || []}
          empty="No module roles have been granted yet."
          columns={[
            {
              key: "fullname",
              label: "User",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.fullname || row.userid}</span>
                  <span className="twm-cell-sub">{row.email || row.userid}</span>
                </span>
              ),
            },
            { key: "category", label: "Account", render: (row) => row.category || "—" },
            { key: "module", label: "Module", render: (row) => <Badge value={row.module} /> },
            { key: "role", label: "Role", render: (row) => <Badge value={row.role} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => remove(row)}>
                  Remove
                </button>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}

function Overview(props) {
  const { me } = props;
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const roleOf = (module) => {
    const found = (me.roles || []).find((r) => r.module === module);
    if (found) return found.role;
    return me.is_admin ? "admin" : null;
  };

  useEffect(() => {
    let cancelled = false;
    const canHr = !!roleOf("hr");
    const canStores = !!roleOf("stores");
    const canDispatch = !!roleOf("dispatch");
    const jobs = [];
    if (canHr) {
      jobs.push(api("/hr/employees?limit=1").then((r) => ({ key: "employees", total: r.total })));
      jobs.push(
        api("/hr/leaves?status=pending&limit=1").then((r) => ({ key: "pendingLeave", total: r.total }))
      );
    }
    if (canStores) {
      jobs.push(api("/stores?limit=1").then((r) => ({ key: "stores", total: r.total })));
      jobs.push(
        api("/stores/stock/overview").then((r) => ({
          key: "stock",
          rows: r.data || [],
        }))
      );
    }
    if (canDispatch) {
      jobs.push(api("/dispatch/orders?limit=1").then((r) => ({ key: "orders", total: r.total })));
      jobs.push(
        api("/dispatch/orders?status=pending_approval&limit=1").then((r) => ({
          key: "approvals",
          total: r.total,
        }))
      );
      jobs.push(
        api("/dispatch/trips?status=in_transit&limit=1").then((r) => ({
          key: "trips",
          total: r.total,
        }))
      );
    }
    if (!jobs.length) return undefined;

    Promise.allSettled(jobs).then((results) => {
      if (cancelled) return;
      const values = {};
      results.forEach((result) => {
        if (result.status === "fulfilled") values[result.value.key] = result.value;
      });
      const stockRows = (values.stock && values.stock.rows) || [];
      const lowStock = stockRows.filter(
        (row) => Number(row.quantity) <= Number(row.reorder_level)
      ).length;
      setStats({
        employees: values.employees ? values.employees.total : 0,
        pendingLeave: values.pendingLeave ? values.pendingLeave.total : 0,
        stores: values.stores ? values.stores.total : 0,
        stockLines: stockRows.length,
        lowStock: lowStock,
        orders: values.orders ? values.orders.total : 0,
        approvals: values.approvals ? values.approvals.total : 0,
        trips: values.trips ? values.trips.total : 0,
      });
      const failed = results.find((r) => r.status === "rejected");
      if (failed) setError(failed.reason.message);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const canHr = !!roleOf("hr");
  const canStores = !!roleOf("stores");
  const canDispatch = !!roleOf("dispatch");

  return (
    <div>
      <SectionHeader
        title="Operations overview"
        subtitle="A single view of people, stock and deliveries for your company."
      />
      {error ? <Alert>{error}</Alert> : null}
      {!canHr && !canStores && !canDispatch ? (
        <div className="twm-notice-box">
          <h2>No module access yet</h2>
          <p>
            Your account is signed in, but no HR, Stores or Dispatch role has been
            granted. Ask a company administrator to give you access from
            “Access control”.
          </p>
        </div>
      ) : null}

      <div className="twm-stats">
        {canHr ? (
          <>
            <StatCard label="Employees" value={stats ? stats.employees : "—"} hint="Active and historical records" />
            <StatCard
              label="Leave awaiting approval"
              value={stats ? stats.pendingLeave : "—"}
              tone="amber"
              hint="Pending applications"
            />
          </>
        ) : null}
        {canStores ? (
          <>
            <StatCard label="Stores & warehouses" value={stats ? stats.stores : "—"} hint="In your scope" />
            <StatCard
              label="Stock lines below reorder"
              value={stats ? stats.lowStock : "—"}
              tone="red"
              hint={stats ? stats.stockLines + " stock lines tracked" : "Waiting for data"}
            />
          </>
        ) : null}
        {canDispatch ? (
          <>
            <StatCard label="Dispatch orders" value={stats ? stats.orders : "—"} hint="All time" />
            <StatCard
              label="Orders awaiting approval"
              value={stats ? stats.approvals : "—"}
              tone="amber"
              hint="Pending approval"
            />
            <StatCard label="Trips in transit" value={stats ? stats.trips : "—"} tone="blue" hint="On the road now" />
          </>
        ) : null}
      </div>

      <div className="twm-quick-grid">
        {canHr ? (
          <div className="twm-quick">
            <h4>Human Resources</h4>
            <p>Register people, record attendance and manage leave and issued equipment.</p>
            <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => props.onOpen("hr")}>
              Open HR
            </button>
          </div>
        ) : null}
        {canStores ? (
          <div className="twm-quick">
            <h4>Stores & Warehouse</h4>
            <p>Track every store, item, receipt, issue, transfer and stocktake.</p>
            <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => props.onOpen("stores")}>
              Open Stores
            </button>
          </div>
        ) : null}
        {canDispatch ? (
          <div className="twm-quick">
            <h4>Dispatch & Distribution</h4>
            <p>Approve orders, pick and pack, assign vehicles and capture delivery proof.</p>
            <button
              type="button"
              className="twm-btn twm-btn-ghost twm-btn-sm"
              onClick={() => props.onOpen("dispatch")}
            >
              Open Dispatch
            </button>
          </div>
        ) : null}
        {props.isAdmin ? (
          <div className="twm-quick">
            <h4>Access control</h4>
            <p>Give colleagues the right level of access to each operational module.</p>
            <button
              type="button"
              className="twm-btn twm-btn-ghost twm-btn-sm"
              onClick={() => props.onOpen("access")}
            >
              Manage access
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function ModulePortal() {
  const meRequest = useApi("/modules/me");
  const me = meRequest.data;
  const [active, setActive] = useState("overview");

  const roles = useMemo(() => {
    const map = {};
    (me && me.roles ? me.roles : []).forEach((row) => {
      map[row.module] = row.role;
    });
    // Company administrators bypass module roles on the API, so reflect that
    // here instead of showing empty module screens until a grant is created.
    if (me && me.is_admin) {
      Object.keys(MODULE_INFO).forEach((key) => {
        if (!map[key]) map[key] = "admin";
      });
    }
    return map;
  }, [me]);

  if (meRequest.loading) {
    return (
      <div className="twm-root">
        <Spinner label="Loading operations modules…" />
      </div>
    );
  }

  if (meRequest.error) {
    return (
      <div className="twm-root">
        <div className="twm-notice-box">
          <h2>Could not open Operations</h2>
          <p>{meRequest.error}</p>
          <p style={{ marginTop: 14 }}>
            Sign in again if your session has expired, then reload this page.
          </p>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="twm-root">
        <div className="twm-notice-box">
          <h2>Sign in required</h2>
          <p>Use the normal Terraweb sign-in page, then return to Operations.</p>
        </div>
      </div>
    );
  }

  const activeRole = roles[active];

  const nav = [
    { key: "overview", label: "Overview", role: "viewer" },
    { key: "hr", label: "Human Resources", role: roles.hr },
    { key: "stores", label: "Stores & Warehouse", role: roles.stores },
    { key: "dispatch", label: "Dispatch", role: roles.dispatch },
  ];

  return (
    <div className="twm-root">
      <div className="twm-hero">
        <h1>Operations Control Centre</h1>
        <p>
          People, stock and deliveries working together for {me.user.company || "your company"}.
        </p>
        <div className="twm-hero-meta">
          <span className="twm-hero-chip">
            <i className="fas fa-user-circle" /> {me.user.fullname || me.user.userid}
          </span>
          <span className="twm-hero-chip">
            <i className="fas fa-building" /> {me.user.company || "Company"}
          </span>
          {me.is_admin ? (
            <span className="twm-hero-chip">
              <i className="fas fa-shield-alt" /> Administrator
            </span>
          ) : null}
          {Object.keys(roles).map((key) => (
            <span className="twm-hero-chip" key={key}>
              {MODULE_INFO[key] ? MODULE_INFO[key].short : key}: {roles[key]}
            </span>
          ))}
        </div>
      </div>

      <div className="twm-layout">
        <aside className="twm-side">
          <span className="twm-side-label">Operations</span>
          {nav.map((item) => {
            const enabled = item.key === "overview" || !!item.role;
            if (!enabled && !me.is_admin) return null;
            return (
              <button
                key={item.key}
                type="button"
                className={"twm-nav-btn" + (active === item.key ? " is-active" : "")}
                onClick={() => setActive(item.key)}
              >
                <span>{item.label}</span>
                <small>{item.key === "overview" ? "Summary" : item.role || "no access"}</small>
              </button>
            );
          })}
          {me.is_admin ? (
            <>
              <div className="twm-side-sep" />
              <span className="twm-side-label">Administration</span>
              <button
                type="button"
                className={"twm-nav-btn" + (active === "access" ? " is-active" : "")}
                onClick={() => setActive("access")}
              >
                <span>Access control</span>
                <small>roles</small>
              </button>
            </>
          ) : null}
          <div className="twm-side-sep" />
          <div style={{ padding: "4px 10px 8px", fontSize: 11, color: "#5d7285" }}>
            {me.stores && me.stores.length
              ? me.stores.length + " store(s) in your scope"
              : "No stores assigned"}
          </div>
        </aside>

        <main className="twm-content">
          {active === "overview" ? (
            <Overview me={me} isAdmin={me.is_admin} onOpen={setActive} />
          ) : null}
          {active === "access" && me.is_admin ? (
            <RolesPanel isAdmin={me.is_admin} />
          ) : null}
          {active === "hr" && activeRole ? (
            <HRModule me={me} role={activeRole} />
          ) : null}
          {active === "stores" && activeRole ? (
            <StoresModule me={me} role={activeRole} />
          ) : null}
          {active === "dispatch" && activeRole ? (
            <DispatchModule me={me} role={activeRole} />
          ) : null}
        </main>
      </div>
    </div>
  );
}
