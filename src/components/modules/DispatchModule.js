import React, { useEffect, useState } from "react";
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
  fmtDateTime,
  fmtQty,
} from "./ui";

function orderItemLabel(item) {
  return item ? item.name + " (" + item.sku + ")" : "—";
}

function OrderForm(props) {
  const { order, stores, items, onClose, onSaved } = props;
  const [form, setForm] = useState({
    store_id: stores.length ? String(stores[0].id) : "",
    customer_name: "",
    customer_phone: "",
    delivery_address: "",
    destination: "",
    notes: "",
    draft: false,
  });
  const [lines, setLines] = useState([{ item_id: "", quantity_ordered: "1", notes: "" }]);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!order) return;
    setForm({
      store_id: String(order.store_id),
      customer_name: order.customer_name || "",
      customer_phone: order.customer_phone || "",
      delivery_address: order.delivery_address || "",
      destination: order.destination || "",
      notes: order.notes || "",
      draft: order.status === "draft",
    });
    setLines(
      (order.lines || []).map((line) => ({
        item_id: String(line.item_id),
        quantity_ordered: String(line.quantity_ordered),
        notes: line.notes || "",
      }))
    );
  }, [order]);

  function setLine(index, key, value) {
    setLines(lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)));
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.store_id) {
      setError("Choose the store that will fulfil the order.");
      return;
    }
    const clean = lines.filter((line) => line.item_id && Number(line.quantity_ordered) > 0);
    if (!clean.length) {
      setError("Add at least one item and quantity.");
      return;
    }
    setSaving(true);
    const body = {
      store_id: Number(form.store_id),
      customer_name: form.customer_name,
      customer_phone: form.customer_phone,
      delivery_address: form.delivery_address,
      destination: form.destination,
      notes: form.notes,
      draft: !!form.draft,
      lines: clean.map((line) => ({
        item_id: Number(line.item_id),
        quantity_ordered: Number(line.quantity_ordered),
        notes: line.notes,
      })),
    };
    try {
      if (order) {
        await api("/dispatch/orders/" + order.id, { method: "PATCH", body });
      } else {
        await api("/dispatch/orders", { method: "POST", body });
      }
      onSaved(order ? "Order updated." : form.draft ? "Draft order saved." : "Order submitted for approval.");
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
      title={order ? "Edit dispatch order" : "New dispatch order"}
      subtitle="Orders are approved before picking and packing begin."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="order-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : order ? "Save changes" : "Create order"}
          </button>
        </>
      }
    >
      <form id="order-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Fulfilling store" required hint={order ? "The store cannot be changed after the order is created." : null}>
            <select value={form.store_id} disabled={!!order} onChange={(e) => setForm({ ...form, store_id: e.target.value })}>
              <option value="">Select store…</option>
              {stores.map((store) => (
                <option key={store.id} value={store.id}>{store.name} ({store.code})</option>
              ))}
            </select>
          </Field>
          <Field label="Customer name">
            <input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
          </Field>
          <Field label="Customer phone">
            <input value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} />
          </Field>
          <Field label="Destination">
            <input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="Town / delivery point" />
          </Field>
          <Field label="Delivery address" wide>
            <input value={form.delivery_address} onChange={(e) => setForm({ ...form, delivery_address: e.target.value })} />
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <Field label="Submit as draft" wide hint={order ? "Draft status cannot be changed while editing." : "Drafts can be edited, then approved later."}>
            <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 38 }}>
              <input
                type="checkbox"
                disabled={!!order}
                checked={form.draft}
                onChange={(e) => setForm({ ...form, draft: e.target.checked })}
                style={{ width: 16, minHeight: 16 }}
              />
              Save without sending for approval
            </label>
          </Field>
        </FormGrid>

        <div className="twm-section-head" style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 15 }}>Order items</h2>
          <button
            type="button"
            className="twm-btn twm-btn-ghost twm-btn-sm"
            onClick={() => setLines([...lines, { item_id: "", quantity_ordered: "1", notes: "" }])}
          >
            Add line
          </button>
        </div>
        <div className="twm-lines">
          {lines.map((line, index) => (
            <div className="twm-line" key={index}>
              <Field label="Item">
                <select value={line.item_id} onChange={(e) => setLine(index, "item_id", e.target.value)}>
                  <option value="">Select item…</option>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>{orderItemLabel(item)} — {item.unit}</option>
                  ))}
                </select>
              </Field>
              <Field label="Quantity">
                <input type="number" min="0.01" step="0.01" value={line.quantity_ordered} onChange={(e) => setLine(index, "quantity_ordered", e.target.value)} />
              </Field>
              <Field label="Line note">
                <input value={line.notes} onChange={(e) => setLine(index, "notes", e.target.value)} />
              </Field>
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

function PickForm(props) {
  const { order, onClose, onDone } = props;
  const remainingLines = (order.lines || [])
    .map((line) => ({
      ...line,
      remaining: Number(line.quantity_ordered) - Number(line.quantity_picked),
    }))
    .filter((line) => line.remaining > 0);
  const [quantities, setQuantities] = useState(() => {
    const initial = {};
    remainingLines.forEach((line) => {
      initial[line.item_id] = String(line.remaining);
    });
    return initial;
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    const lines = remainingLines
      .filter((line) => Number(quantities[line.item_id]) > 0)
      .map((line) => ({ item_id: line.item_id, quantity: Number(quantities[line.item_id]) }));
    if (!lines.length) {
      setError("Enter at least one picked quantity.");
      return;
    }
    setSaving(true);
    try {
      await api("/dispatch/orders/" + order.id + "/pick", { method: "POST", body: { lines } });
      onDone("Picking recorded.");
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
      title="Pick items"
      subtitle={order.order_no + " · record quantities taken from the shelf"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="pick-form" className="twm-btn" disabled={saving || !remainingLines.length}>
            {saving ? "Saving…" : "Record picking"}
          </button>
        </>
      }
    >
      <form id="pick-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <Table
          rows={remainingLines}
          empty="Everything on this order has already been picked."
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
            { key: "ordered", label: "Ordered", align: "right", render: (row) => fmtQty(row.quantity_ordered) },
            { key: "picked", label: "Already picked", align: "right", render: (row) => fmtQty(row.quantity_picked) },
            {
              key: "quantity",
              label: "Pick now",
              render: (row) => (
                <input
                  type="number"
                  min="0"
                  max={row.remaining}
                  step="0.01"
                  value={quantities[row.item_id] || ""}
                  onChange={(e) => setQuantities({ ...quantities, [row.item_id]: e.target.value })}
                  style={{ width: 110, minHeight: 34, padding: "5px 8px", border: "1px solid #cfdae3", borderRadius: 7 }}
                />
              ),
            },
          ]}
        />
      </form>
    </ModalBox>
  );
}

function PackForm(props) {
  const { order, onClose, onDone } = props;
  const remainingLines = (order.lines || [])
    .map((line) => {
      const limit = Number(line.quantity_picked) > 0 ? Number(line.quantity_picked) : Number(line.quantity_ordered);
      return { ...line, remaining: limit - Number(line.quantity_packed) };
    })
    .filter((line) => line.remaining > 0);
  const [quantities, setQuantities] = useState(() => {
    const initial = {};
    remainingLines.forEach((line) => { initial[line.item_id] = String(line.remaining); });
    return initial;
  });
  const [packageNo, setPackageNo] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    const lines = remainingLines
      .filter((line) => Number(quantities[line.item_id]) > 0)
      .map((line) => ({
        item_id: line.item_id,
        quantity: Number(quantities[line.item_id]),
        package_no: packageNo,
      }));
    if (!lines.length) {
      setError("Enter at least one packed quantity.");
      return;
    }
    setSaving(true);
    try {
      await api("/dispatch/orders/" + order.id + "/pack", { method: "POST", body: { lines } });
      onDone("Packing recorded.");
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
      title="Pack items"
      subtitle={order.order_no + " · when fully packed the order becomes ready for a trip"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="pack-form" className="twm-btn" disabled={saving || !remainingLines.length}>
            {saving ? "Saving…" : "Record packing"}
          </button>
        </>
      }
    >
      <form id="pack-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <Field label="Package number" hint="Optional label applied to the packed lines.">
          <input value={packageNo} onChange={(e) => setPackageNo(e.target.value)} placeholder="PKG-001" />
        </Field>
        <div style={{ height: 12 }} />
        <Table
          rows={remainingLines}
          empty="Everything on this order has already been packed."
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
            { key: "ordered", label: "Ordered", align: "right", render: (row) => fmtQty(row.quantity_ordered) },
            { key: "packed", label: "Packed", align: "right", render: (row) => fmtQty(row.quantity_packed) },
            {
              key: "quantity",
              label: "Pack now",
              render: (row) => (
                <input
                  type="number"
                  min="0"
                  max={row.remaining}
                  step="0.01"
                  value={quantities[row.item_id] || ""}
                  onChange={(e) => setQuantities({ ...quantities, [row.item_id]: e.target.value })}
                  style={{ width: 110, minHeight: 34, padding: "5px 8px", border: "1px solid #cfdae3", borderRadius: 7 }}
                />
              ),
            },
          ]}
        />
      </form>
    </ModalBox>
  );
}

function TripForm(props) {
  const { order, vehicles, drivers, employees, onClose, onDone } = props;
  const [form, setForm] = useState({
    vehicle_id: "",
    driver_employee_id: "",
    departed_at: "",
    odometer_start: "",
    notes: "",
  });
  const [crew, setCrew] = useState([]);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  function toggleCrew(id) {
    setCrew((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.concat(id)));
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api("/dispatch/orders/" + order.id + "/trips", {
        method: "POST",
        body: {
          vehicle_id: form.vehicle_id ? Number(form.vehicle_id) : undefined,
          driver_employee_id: form.driver_employee_id ? Number(form.driver_employee_id) : undefined,
          departed_at: form.departed_at ? new Date(form.departed_at).toISOString() : undefined,
          odometer_start: form.odometer_start ? Number(form.odometer_start) : undefined,
          notes: form.notes,
          crew: crew.map((id) => ({ employee_id: id, role: "assistant" })),
        },
      });
      onDone("Trip created. Stock has been issued to the trip.");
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
      title="Create trip"
      subtitle={order.order_no + " · assign a vehicle and delivery team"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="trip-form" className="twm-btn" disabled={saving}>
            {saving ? "Creating…" : "Create trip"}
          </button>
        </>
      }
    >
      <form id="trip-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Vehicle">
            <select value={form.vehicle_id} onChange={(e) => setForm({ ...form, vehicle_id: e.target.value })}>
              <option value="">No vehicle yet</option>
              {vehicles.filter((v) => v.status !== "retired").map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>{vehicle.plate_no}{vehicle.model ? " · " + vehicle.model : ""}</option>
              ))}
            </select>
          </Field>
          <Field label="Driver">
            <select value={form.driver_employee_id} onChange={(e) => setForm({ ...form, driver_employee_id: e.target.value })}>
              <option value="">No driver yet</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>{driver.fullname}{driver.phone ? " · " + driver.phone : ""}</option>
              ))}
            </select>
          </Field>
          <Field label="Departure time" hint="Leave blank to schedule the trip for later.">
            <input type="datetime-local" value={form.departed_at} onChange={(e) => setForm({ ...form, departed_at: e.target.value })} />
          </Field>
          <Field label="Odometer start">
            <input type="number" min="0" step="0.01" value={form.odometer_start} onChange={(e) => setForm({ ...form, odometer_start: e.target.value })} />
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <Field label="Crew" wide hint="Optional assistants travelling with the driver.">
            <div style={{ maxHeight: 160, overflowY: "auto", border: "1px solid #dfe7ee", borderRadius: 8, padding: 8 }}>
              {employees.length ? employees.map((emp) => (
                <label key={emp.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "3px 2px", fontWeight: 400 }}>
                  <input
                    type="checkbox"
                    checked={crew.includes(emp.id)}
                    onChange={() => toggleCrew(emp.id)}
                    style={{ width: 15, minHeight: 15 }}
                  />
                  {emp.fullname} ({emp.employee_no})
                </label>
              )) : <span style={{ color: "#5d7285" }}>No employees available.</span>}
            </div>
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function DeliveryForm(props) {
  const { order, onClose, onDone } = props;
  const trips = order.trips || [];
  const [form, setForm] = useState({
    trip_id: trips.length ? String(trips[0].id) : "",
    status: "delivered",
    recipient_name: order.customer_name || "",
    recipient_phone: order.customer_phone || "",
    acknowledged: false,
    signature_data: "",
    notes: "",
  });
  const [lines, setLines] = useState(() => {
    const initial = {};
    (order.lines || []).forEach((line) => {
      initial[line.item_id] = {
        delivered: String(line.quantity_dispatched || line.quantity_ordered),
        short: "0",
        rejected: "0",
      };
    });
    return initial;
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  function setLine(itemId, key, value) {
    setLines({ ...lines, [itemId]: { ...lines[itemId], [key]: value } });
  }

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (form.status === "delivered" && !form.acknowledged && !form.signature_data.trim()) {
      setError("For a completed delivery, confirm the recipient acknowledged receipt or enter signature details.");
      return;
    }
    setSaving(true);
    try {
      await api("/dispatch/trips/" + form.trip_id + "/deliveries", {
        method: "POST",
        body: {
          status: form.status,
          recipient_name: form.recipient_name,
          recipient_phone: form.recipient_phone,
          acknowledged: !!form.acknowledged,
          signature_data: form.signature_data,
          notes: form.notes,
          lines: (order.lines || []).map((line) => ({
            item_id: line.item_id,
            quantity_delivered: Number(lines[line.item_id] ? lines[line.item_id].delivered : 0) || 0,
            quantity_short: Number(lines[line.item_id] ? lines[line.item_id].short : 0) || 0,
            quantity_rejected: Number(lines[line.item_id] ? lines[line.item_id].rejected : 0) || 0,
          })),
        },
      });
      onDone("Delivery and proof of delivery recorded.");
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
      title="Record delivery"
      subtitle={order.order_no + " · proof of delivery and any shortages"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="delivery-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : "Record delivery"}
          </button>
        </>
      }
    >
      <form id="delivery-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Trip" required>
            <select value={form.trip_id} onChange={(e) => setForm({ ...form, trip_id: e.target.value })}>
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>{trip.trip_no} · {trip.status}</option>
              ))}
            </select>
          </Field>
          <Field label="Delivery result">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="delivered">Delivered in full</option>
              <option value="partial">Partial delivery</option>
              <option value="failed">Failed delivery</option>
              <option value="returned">Returned by recipient</option>
            </select>
          </Field>
          <Field label="Recipient name">
            <input value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} />
          </Field>
          <Field label="Recipient phone">
            <input value={form.recipient_phone} onChange={(e) => setForm({ ...form, recipient_phone: e.target.value })} />
          </Field>
          <Field label="Recipient acknowledgement" wide>
            <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 38 }}>
              <input
                type="checkbox"
                checked={form.acknowledged}
                onChange={(e) => setForm({ ...form, acknowledged: e.target.checked })}
                style={{ width: 16, minHeight: 16 }}
              />
              Recipient physically acknowledged receipt
            </label>
          </Field>
          <Field label="Signature / acknowledgement details" wide hint="Name, ID number or a short signature reference.">
            <input value={form.signature_data} onChange={(e) => setForm({ ...form, signature_data: e.target.value })} />
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </FormGrid>

        <div className="twm-section-head" style={{ marginTop: 16 }}>
          <h2 style={{ fontSize: 15 }}>Delivered quantities</h2>
        </div>
        <Table
          rows={order.lines || []}
          empty="No order lines."
          columns={[
            {
              key: "item",
              label: "Item",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.item_name}</span>
                  <span className="twm-cell-sub">{row.sku} · dispatched {fmtQty(row.quantity_dispatched)}</span>
                </span>
              ),
            },
            {
              key: "delivered",
              label: "Delivered",
              render: (row) => (
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={lines[row.item_id] ? lines[row.item_id].delivered : ""}
                  onChange={(e) => setLine(row.item_id, "delivered", e.target.value)}
                  style={{ width: 92, minHeight: 34, padding: "5px 8px", border: "1px solid #cfdae3", borderRadius: 7 }}
                />
              ),
            },
            {
              key: "short",
              label: "Short",
              render: (row) => (
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={lines[row.item_id] ? lines[row.item_id].short : ""}
                  onChange={(e) => setLine(row.item_id, "short", e.target.value)}
                  style={{ width: 82, minHeight: 34, padding: "5px 8px", border: "1px solid #cfdae3", borderRadius: 7 }}
                />
              ),
            },
            {
              key: "rejected",
              label: "Rejected",
              render: (row) => (
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={lines[row.item_id] ? lines[row.item_id].rejected : ""}
                  onChange={(e) => setLine(row.item_id, "rejected", e.target.value)}
                  style={{ width: 82, minHeight: 34, padding: "5px 8px", border: "1px solid #cfdae3", borderRadius: 7 }}
                />
              ),
            },
          ]}
        />
      </form>
    </ModalBox>
  );
}

function ReturnForm(props) {
  const { order, onClose, onDone } = props;
  const [form, setForm] = useState({
    item_id: "",
    quantity: "1",
    reason: "",
    condition: "good",
    notes: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.item_id) {
      setError("Choose the returned item.");
      return;
    }
    setSaving(true);
    try {
      await api("/dispatch/orders/" + order.id + "/returns", {
        method: "POST",
        body: {
          item_id: Number(form.item_id),
          quantity: Number(form.quantity),
          reason: form.reason,
          condition: form.condition,
          notes: form.notes,
        },
      });
      onDone("Return recorded and waiting to be received into stock.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title="Record a return"
      subtitle={order.order_no + " · failed or rejected goods coming back"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="return-order-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : "Record return"}
          </button>
        </>
      }
    >
      <form id="return-order-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Item" required wide>
            <select value={form.item_id} onChange={(e) => setForm({ ...form, item_id: e.target.value })}>
              <option value="">Select item…</option>
              {(order.lines || []).filter((line) => Number(line.quantity_dispatched) > 0).map((line) => (
                <option key={line.item_id} value={line.item_id}>{line.item_name} ({line.sku})</option>
              ))}
            </select>
          </Field>
          <Field label="Quantity" required>
            <input type="number" min="0.01" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </Field>
          <Field label="Condition">
            <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="damaged">Damaged</option>
            </select>
          </Field>
          <Field label="Reason" wide>
            <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Rejected by customer" />
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function OrderDetail(props) {
  const { orderId, role, stores, vehicles, drivers, employees, notify, onClose, onEdit, onChanged } = props;
  const detail = useApi("/dispatch/orders/" + orderId);
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const order = detail.data && detail.data.data;
  const store = order ? (stores || []).find((row) => row.id === order.store_id) : null;
  const operator = can(role, "operate");
  const manager = can(role, "manage");

  function refresh(message) {
    if (message) notify(message);
    detail.reload();
    if (onChanged) onChanged();
  }

  async function simple(actionName, promptText) {
    if (promptText && !window.confirm(promptText)) return;
    let body;
    if (actionName === "reject") {
      const reason = window.prompt("Reason for rejecting the order (optional):", "");
      if (reason === null) return;
      body = { reason };
    }
    setBusy(true);
    try {
      await api("/dispatch/orders/" + orderId + "/" + actionName, { method: "POST", body });
      refresh("Order " + (actionName === "approve" ? "approved" : actionName === "reject" ? "rejected" : "cancelled") + ".");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  const editable = order && ["draft", "pending_approval", "rejected"].includes(order.status);
  const cancellable =
    order && !["dispatched", "in_transit", "delivered", "partially_delivered", "cancelled"].includes(order.status);
  const canPick = order && ["approved", "picking"].includes(order.status);
  const canPack = order && ["approved", "picking", "packing"].includes(order.status);
  const canTrip = order && order.status === "ready";
  const canDeliver = order && (order.trips || []).length > 0;
  const canReturn = order && (order.lines || []).some((line) => Number(line.quantity_dispatched) > 0);

  return (
    <ModalBox
      open
      wide
      title={order ? "Order " + order.order_no : "Dispatch order"}
      subtitle={order ? order.customer_name + " · " + (order.destination || order.delivery_address || "No destination") : "Loading…"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Close</button>
          {order && operator && editable ? (
            <button type="button" className="twm-btn twm-btn-ghost" onClick={() => onEdit(order)}>Edit order</button>
          ) : null}
          {order && manager && editable ? (
            <>
              <button type="button" className="twm-btn" onClick={() => simple("approve", "Approve this order for picking?")} disabled={busy}>
                Approve
              </button>
              <button type="button" className="twm-btn twm-btn-danger" onClick={() => simple("reject")} disabled={busy}>
                Reject
              </button>
            </>
          ) : null}
          {order && operator && cancellable && !editable ? (
            <button type="button" className="twm-btn twm-btn-danger" onClick={() => simple("cancel", "Cancel this order?")} disabled={busy}>
              Cancel order
            </button>
          ) : null}
        </>
      }
    >
      {detail.loading ? <Spinner /> : null}
      {detail.error ? <Alert>{detail.error}</Alert> : null}
      {order ? (
        <>
          <div className="twm-kv" style={{ marginBottom: 14 }}>
            <div><span>Status</span><strong><Badge value={order.status} /></strong></div>
            <div><span>Store</span><strong>{store ? store.name : order.store_id ? "Store #" + order.store_id : "—"}</strong></div>
            <div><span>Customer</span><strong>{order.customer_name || "—"}</strong></div>
            <div><span>Phone</span><strong>{order.customer_phone || "—"}</strong></div>
            <div><span>Destination</span><strong>{order.destination || "—"}</strong></div>
            <div><span>Created</span><strong>{fmtDateTime(order.created_at)}</strong></div>
            <div><span>Approved</span><strong>{fmtDateTime(order.approved_at)}</strong></div>
            <div><span>Dispatched</span><strong>{fmtDateTime(order.dispatch_date)}</strong></div>
          </div>
          {order.delivery_address ? <p className="twm-inline-note">Delivery address: {order.delivery_address}</p> : null}

          <Card
            title="Order lines"
            actions={
              operator ? (
                <>
                  {canPick ? (
                    <button type="button" className="twm-btn twm-btn-sm" onClick={() => setAction("pick")}>Pick</button>
                  ) : null}
                  {canPack ? (
                    <button type="button" className="twm-btn twm-btn-sm" onClick={() => setAction("pack")}>Pack</button>
                  ) : null}
                  {canTrip ? (
                    <button type="button" className="twm-btn twm-btn-sm twm-btn-dark" onClick={() => setAction("trip")}>Create trip</button>
                  ) : null}
                  {canDeliver ? (
                    <button type="button" className="twm-btn twm-btn-sm" onClick={() => setAction("delivery")}>Record delivery</button>
                  ) : null}
                  {canReturn ? (
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => setAction("return")}>Add return</button>
                  ) : null}
                </>
              ) : null
            }
          >
            <Table
              rows={order.lines || []}
              empty="No lines on this order."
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
                { key: "quantity_ordered", label: "Ordered", align: "right", render: (row) => fmtQty(row.quantity_ordered) },
                { key: "quantity_picked", label: "Picked", align: "right", render: (row) => fmtQty(row.quantity_picked) },
                { key: "quantity_packed", label: "Packed", align: "right", render: (row) => fmtQty(row.quantity_packed) },
                { key: "quantity_dispatched", label: "Dispatched", align: "right", render: (row) => fmtQty(row.quantity_dispatched) },
              ]}
            />
          </Card>

          <Card title="Trips">
            <Table
              rows={order.trips || []}
              empty="No trip has been created for this order."
              columns={[
                { key: "trip_no", label: "Trip" },
                { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
                { key: "plate_no", label: "Vehicle", render: (row) => row.plate_no || "—" },
                { key: "driver_name", label: "Driver", render: (row) => row.driver_name || "—" },
                { key: "departed_at", label: "Departed", render: (row) => fmtDateTime(row.departed_at) },
                { key: "arrived_at", label: "Arrived", render: (row) => fmtDateTime(row.arrived_at) },
              ]}
            />
          </Card>

          <Card title="Deliveries & proof of delivery">
            <Table
              rows={order.deliveries || []}
              empty="No deliveries recorded."
              columns={[
                { key: "delivery_code", label: "Code" },
                { key: "status", label: "Result", render: (row) => <Badge value={row.status} /> },
                { key: "recipient_name", label: "Recipient", render: (row) => row.recipient_name || "—" },
                { key: "acknowledged_at", label: "Acknowledged", render: (row) => fmtDateTime(row.acknowledged_at) },
                {
                  key: "lines",
                  label: "Lines",
                  render: (row) => (
                    <span>
                      {(row.lines || []).map((line) => {
                        const orderLine = (order.lines || []).find((l) => l.item_id === line.item_id);
                        return (
                          <span key={line.id} className="twm-cell-sub">
                            {orderLine ? orderLine.item_name : "Item " + line.item_id}: delivered {fmtQty(line.quantity_delivered)}
                            {Number(line.quantity_short) ? " · short " + fmtQty(line.quantity_short) : ""}
                            {Number(line.quantity_rejected) ? " · rejected " + fmtQty(line.quantity_rejected) : ""}
                          </span>
                        );
                      })}
                    </span>
                  ),
                },
              ]}
            />
          </Card>

          <Card title="Returns">
            <Table
              rows={order.returns || []}
              empty="No returns recorded for this order."
              columns={[
                { key: "item_name", label: "Item", render: (row) => row.item_name + " (" + row.sku + ")" },
                { key: "quantity", label: "Quantity", align: "right", render: (row) => fmtQty(row.quantity) },
                { key: "reason", label: "Reason", render: (row) => row.reason || "—" },
                { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
              ]}
            />
          </Card>

          {action === "pick" ? (
            <PickForm order={order} onClose={() => setAction(null)} onDone={(message) => { setAction(null); refresh(message); }} />
          ) : null}
          {action === "pack" ? (
            <PackForm order={order} onClose={() => setAction(null)} onDone={(message) => { setAction(null); refresh(message); }} />
          ) : null}
          {action === "trip" ? (
            <TripForm
              order={order}
              vehicles={vehicles}
              drivers={drivers}
              employees={employees}
              onClose={() => setAction(null)}
              onDone={(message) => { setAction(null); refresh(message); }}
            />
          ) : null}
          {action === "delivery" ? (
            <DeliveryForm order={order} onClose={() => setAction(null)} onDone={(message) => { setAction(null); refresh(message); }} />
          ) : null}
          {action === "return" ? (
            <ReturnForm order={order} onClose={() => setAction(null)} onDone={(message) => { setAction(null); refresh(message); }} />
          ) : null}
        </>
      ) : null}
    </ModalBox>
  );
}

function OrdersPanel(props) {
  const { stores, items, vehicles, drivers, employees, role, notify } = props;
  const operator = can(role, "operate");
  const [filters, setFilters] = useState({ q: "", status: "", store_id: "" });
  const debouncedQ = useDebounced(filters.q);
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const orders = useApi(
    "/dispatch/orders" +
      buildQuery({
        q: debouncedQ,
        status: filters.status,
        store_id: filters.store_id,
        page,
        limit: 20,
      })
  );

  return (
    <div>
      <SectionHeader
        title="Dispatch orders"
        subtitle="Create orders, approve them, pick, pack and hand over to a trip."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => { setEditing(null); setFormOpen(true); }}>New order</button>
        ) : null}
      />
      <Card>
        <div className="twm-toolbar">
          <Field label="Search">
            <input value={filters.q} onChange={(e) => { setPage(1); setFilters({ ...filters, q: e.target.value }); }} placeholder="Order, customer, phone or destination" />
          </Field>
          <Field label="Status">
            <select value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }); }}>
              <option value="">All statuses</option>
              {["draft", "pending_approval", "approved", "rejected", "picking", "packing", "ready", "dispatched", "in_transit", "delivered", "partially_delivered", "failed", "returned", "cancelled"].map((status) => (
                <option key={status} value={status}>{status.replace(/_/g, " ")}</option>
              ))}
            </select>
          </Field>
          <Field label="Store">
            <select value={filters.store_id} onChange={(e) => { setPage(1); setFilters({ ...filters, store_id: e.target.value }); }}>
              <option value="">All stores</option>
              {stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}
            </select>
          </Field>
        </div>
        {orders.loading ? <Spinner /> : null}
        {orders.error ? <Alert>{orders.error}</Alert> : null}
        <Table
          rows={(orders.data && orders.data.data) || []}
          empty="No dispatch orders found."
          columns={[
            {
              key: "order_no",
              label: "Order",
              render: (row) => (
                <button type="button" className="twm-btn-link" onClick={() => setDetailId(row.id)}>
                  {row.order_no}
                </button>
              ),
            },
            {
              key: "customer",
              label: "Customer",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.customer_name || "—"}</span>
                  <span className="twm-cell-sub">{row.customer_phone || row.destination || ""}</span>
                </span>
              ),
            },
            { key: "store_name", label: "Store" },
            { key: "line_count", label: "Lines", align: "right" },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            { key: "created_at", label: "Created", render: (row) => fmtDate(row.created_at) },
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
        {orders.data ? <Pager page={orders.data.page} limit={orders.data.limit} total={orders.data.total} onPage={setPage} /> : null}
      </Card>

      {formOpen ? (
        <OrderForm
          order={editing}
          stores={stores}
          items={items}
          onClose={() => setFormOpen(false)}
          onSaved={(message) => {
            setFormOpen(false);
            setEditing(null);
            notify(message);
            orders.reload();
          }}
        />
      ) : null}
      {detailId ? (
        <OrderDetail
          orderId={detailId}
          role={role}
          stores={stores}
          vehicles={vehicles}
          drivers={drivers}
          employees={employees}
          notify={notify}
          onClose={() => setDetailId(null)}
          onChanged={() => orders.reload()}
          onEdit={(order) => {
            setDetailId(null);
            setEditing(order);
            setFormOpen(true);
          }}
        />
      ) : null}
    </div>
  );
}

function TripDetail(props) {
  const { tripId, role, notify, onClose, onChanged } = props;
  const detail = useApi("/dispatch/trips/" + tripId);
  const trip = detail.data && detail.data.data;
  const [form, setForm] = useState({ status: "", odometer_end: "", notes: "" });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (trip) {
      setForm({
        status: ["scheduled", "in_transit"].includes(trip.status) ? "in_transit" : trip.status,
        odometer_end: trip.odometer_end === null || trip.odometer_end === undefined ? "" : String(trip.odometer_end),
        notes: trip.notes || "",
      });
    }
  }, [trip]);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api("/dispatch/trips/" + tripId, {
        method: "PATCH",
        body: {
          status: form.status,
          odometer_end: form.odometer_end === "" ? undefined : Number(form.odometer_end),
          notes: form.notes,
        },
      });
      detail.reload();
      if (onChanged) onChanged();
      notify("Trip updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const canUpdate = trip && !["completed", "cancelled"].includes(trip.status) && can(role, "operate");

  return (
    <ModalBox
      open
      wide
      title={trip ? "Trip " + trip.trip_no : "Trip"}
      subtitle={trip ? trip.status + " · order " + (trip.order ? trip.order.order_no : "") : "Loading…"}
      onClose={onClose}
      footer={<button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Close</button>}
    >
      {detail.loading ? <Spinner /> : null}
      {detail.error ? <Alert>{detail.error}</Alert> : null}
      {trip ? (
        <>
          <div className="twm-kv" style={{ marginBottom: 14 }}>
            <div><span>Order</span><strong>{trip.order ? trip.order.order_no : "—"}</strong></div>
            <div><span>Status</span><strong><Badge value={trip.status} /></strong></div>
            <div><span>Vehicle</span><strong>{trip.vehicle ? trip.vehicle.plate_no : "—"}</strong></div>
            <div><span>Driver</span><strong>{trip.driver ? trip.driver.fullname : "—"}</strong></div>
            <div><span>Departed</span><strong>{fmtDateTime(trip.departed_at)}</strong></div>
            <div><span>Arrived</span><strong>{fmtDateTime(trip.arrived_at)}</strong></div>
            <div><span>Odometer</span><strong>{fmtQty(trip.odometer_start)} → {fmtQty(trip.odometer_end)}</strong></div>
            <div><span>Deliveries</span><strong>{(trip.deliveries || []).length}</strong></div>
          </div>

          <Card title="Trip crew">
            <Table
              rows={trip.crew || []}
              empty="No additional crew on this trip."
              columns={[
                { key: "fullname", label: "Name" },
                { key: "role", label: "Role" },
                { key: "phone", label: "Phone", render: (row) => row.phone || "—" },
              ]}
            />
          </Card>

          {canUpdate ? (
            <Card title="Update trip status">
              <form onSubmit={submit}>
                <Alert>{error}</Alert>
                <FormGrid>
                  <Field label="Status">
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                      <option value="in_transit">In transit</option>
                      <option value="completed">Completed</option>
                      <option value="failed">Failed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </Field>
                  <Field label="Odometer end">
                    <input type="number" min="0" step="0.01" value={form.odometer_end} onChange={(e) => setForm({ ...form, odometer_end: e.target.value })} />
                  </Field>
                  <Field label="Notes" wide>
                    <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                  </Field>
                </FormGrid>
                <div className="twm-form-actions">
                  <button type="submit" className="twm-btn" disabled={saving}>{saving ? "Saving…" : "Update trip"}</button>
                </div>
              </form>
            </Card>
          ) : null}

          <Card title="Deliveries">
            <Table
              rows={trip.deliveries || []}
              empty="No deliveries recorded on this trip."
              columns={[
                { key: "delivery_code", label: "Code" },
                { key: "status", label: "Result", render: (row) => <Badge value={row.status} /> },
                { key: "recipient_name", label: "Recipient", render: (row) => row.recipient_name || "—" },
                { key: "acknowledged_at", label: "Acknowledged", render: (row) => fmtDateTime(row.acknowledged_at) },
                { key: "created_at", label: "Recorded", render: (row) => fmtDateTime(row.created_at) },
              ]}
            />
          </Card>
        </>
      ) : null}
    </ModalBox>
  );
}

function TripsPanel(props) {
  const { role, notify } = props;
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState(null);
  const trips = useApi("/dispatch/trips" + buildQuery({ status, page, limit: 20 }));

  return (
    <div>
      <SectionHeader title="Trips" subtitle="Vehicles on the road and completed delivery runs." />
      <Card>
        <div className="twm-toolbar">
          <Field label="Status">
            <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
              <option value="">All trips</option>
              <option value="scheduled">Scheduled</option>
              <option value="in_transit">In transit</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>
        </div>
        {trips.loading ? <Spinner /> : null}
        {trips.error ? <Alert>{trips.error}</Alert> : null}
        <Table
          rows={(trips.data && trips.data.data) || []}
          empty="No trips yet. Trips are created from fully packed orders."
          columns={[
            {
              key: "trip_no",
              label: "Trip",
              render: (row) => (
                <button type="button" className="twm-btn-link" onClick={() => setDetailId(row.id)}>{row.trip_no}</button>
              ),
            },
            { key: "order_no", label: "Order" },
            {
              key: "customer",
              label: "Customer",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.customer_name || "—"}</span>
                  <span className="twm-cell-sub">{row.destination || ""}</span>
                </span>
              ),
            },
            { key: "plate_no", label: "Vehicle", render: (row) => row.plate_no || "—" },
            { key: "driver_name", label: "Driver", render: (row) => row.driver_name || "—" },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            { key: "created_at", label: "Created", render: (row) => fmtDate(row.created_at) },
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
        {trips.data ? <Pager page={trips.data.page} limit={trips.data.limit} total={trips.data.total} onPage={setPage} /> : null}
      </Card>
      {detailId ? (
        <TripDetail
          tripId={detailId}
          role={role}
          notify={notify}
          onClose={() => setDetailId(null)}
          onChanged={() => trips.reload()}
        />
      ) : null}
    </div>
  );
}

function VehicleForm(props) {
  const { vehicle, onClose, onSaved } = props;
  const [form, setForm] = useState({
    plate_no: "",
    model: "",
    capacity: "",
    status: "available",
    notes: "",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (vehicle) {
      setForm({
        plate_no: vehicle.plate_no || "",
        model: vehicle.model || "",
        capacity: vehicle.capacity === null || vehicle.capacity === undefined ? "" : String(vehicle.capacity),
        status: vehicle.status || "available",
        notes: vehicle.notes || "",
      });
    }
  }, [vehicle]);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.plate_no.trim()) {
      setError("Plate number is required.");
      return;
    }
    setSaving(true);
    const body = { ...form, capacity: form.capacity === "" ? null : Number(form.capacity) };
    try {
      if (vehicle) {
        await api("/dispatch/vehicles/" + vehicle.id, { method: "PATCH", body });
      } else {
        await api("/dispatch/vehicles", { method: "POST", body });
      }
      onSaved(vehicle ? "Vehicle updated." : "Vehicle registered.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title={vehicle ? "Edit vehicle" : "Register vehicle"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="vehicle-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : vehicle ? "Save changes" : "Add vehicle"}
          </button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Plate number" required>
            <input value={form.plate_no} onChange={(e) => setForm({ ...form, plate_no: e.target.value })} />
          </Field>
          <Field label="Model">
            <input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          </Field>
          <Field label="Capacity">
            <input type="number" min="0" step="0.01" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="available">Available</option>
              <option value="in_use">In use</option>
              <option value="maintenance">Maintenance</option>
              <option value="retired">Retired</option>
            </select>
          </Field>
          <Field label="Notes" wide>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </FormGrid>
      </form>
    </ModalBox>
  );
}

function VehiclesPanel(props) {
  const { role, notify, reloadVehicles } = props;
  const operator = can(role, "operate");
  const manager = can(role, "manage");
  const vehicles = useApi("/dispatch/vehicles");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  async function retire(vehicle) {
    if (!window.confirm("Retire vehicle " + vehicle.plate_no + "?")) return;
    try {
      await api("/dispatch/vehicles/" + vehicle.id, { method: "DELETE" });
      notify("Vehicle retired.");
      vehicles.reload();
      if (reloadVehicles) reloadVehicles();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Vehicles"
        subtitle="Fleet available for delivery trips."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => { setEditing(null); setFormOpen(true); }}>Add vehicle</button>
        ) : null}
      />
      <Card>
        {vehicles.loading ? <Spinner /> : null}
        {vehicles.error ? <Alert>{vehicles.error}</Alert> : null}
        <Table
          rows={(vehicles.data && vehicles.data.data) || []}
          empty="No vehicles registered."
          columns={[
            { key: "plate_no", label: "Plate" },
            { key: "model", label: "Model", render: (row) => row.model || "—" },
            { key: "capacity", label: "Capacity", align: "right", render: (row) => (row.capacity === null || row.capacity === undefined ? "—" : fmtQty(row.capacity)) },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            { key: "notes", label: "Notes", render: (row) => row.notes || "—" },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                  {operator ? (
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => { setEditing(row); setFormOpen(true); }}>Edit</button>
                  ) : null}
                  {manager && row.status !== "retired" ? (
                    <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => retire(row)}>Retire</button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      </Card>
      {formOpen ? (
        <VehicleForm
          vehicle={editing}
          onClose={() => setFormOpen(false)}
          onSaved={(message) => {
            setFormOpen(false);
            setEditing(null);
            notify(message);
            vehicles.reload();
            if (reloadVehicles) reloadVehicles();
          }}
        />
      ) : null}
    </div>
  );
}

function DriversPanel(props) {
  const { role, notify, reloadDrivers } = props;
  const operator = can(role, "operate");
  const manager = can(role, "manage");
  const drivers = useApi("/dispatch/drivers");
  const employees = useApi("/dispatch/employees");
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ employee_id: "", license_no: "" });
  const [error, setError] = useState(null);

  const driverRows = (drivers.data && drivers.data.data) || [];
  const employeeRows = (employees.data && employees.data.data) || [];
  const available = employeeRows.filter((emp) => !emp.is_driver);

  async function add(event) {
    event.preventDefault();
    setError(null);
    if (!form.employee_id) {
      setError("Choose an employee.");
      return;
    }
    try {
      await api("/dispatch/drivers", {
        method: "POST",
        body: { employee_id: Number(form.employee_id), license_no: form.license_no },
      });
      setAddOpen(false);
      setForm({ employee_id: "", license_no: "" });
      drivers.reload();
      employees.reload();
      if (reloadDrivers) reloadDrivers();
      notify("Driver added.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function edit(driver) {
    const license = window.prompt("Driver licence number for " + driver.fullname + ":", driver.driver_license_no || "");
    if (license === null) return;
    try {
      await api("/dispatch/drivers/" + driver.id, { method: "PATCH", body: { license_no: license } });
      drivers.reload();
      notify("Driver licence updated.");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function remove(driver) {
    if (!window.confirm("Remove " + driver.fullname + " from the driver list?")) return;
    try {
      await api("/dispatch/drivers/" + driver.id, { method: "DELETE" });
      drivers.reload();
      employees.reload();
      if (reloadDrivers) reloadDrivers();
      notify("Driver removed.");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  return (
    <div>
      <SectionHeader
        title="Drivers & delivery personnel"
        subtitle="Drivers come from the HR employee register."
        actions={operator ? (
          <button type="button" className="twm-btn" onClick={() => setAddOpen(true)}>Add driver</button>
        ) : null}
      />
      <Card>
        {drivers.loading ? <Spinner /> : null}
        {drivers.error ? <Alert>{drivers.error}</Alert> : null}
        <Table
          rows={driverRows}
          empty="No drivers registered. Add an employee as a driver to assign trips."
          columns={[
            {
              key: "fullname",
              label: "Driver",
              render: (row) => (
                <span>
                  <span className="twm-cell-main">{row.fullname}</span>
                  <span className="twm-cell-sub">{row.employee_no} · {row.job_title || "No job title"}</span>
                </span>
              ),
            },
            { key: "phone", label: "Phone", render: (row) => row.phone || "—" },
            { key: "driver_license_no", label: "Licence", render: (row) => row.driver_license_no || "—" },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) => (
                <div className="twm-actions" style={{ justifyContent: "flex-end" }}>
                  {operator ? (
                    <button type="button" className="twm-btn twm-btn-ghost twm-btn-sm" onClick={() => edit(row)}>Edit licence</button>
                  ) : null}
                  {manager ? (
                    <button type="button" className="twm-btn twm-btn-danger twm-btn-sm" onClick={() => remove(row)}>Remove</button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      </Card>

      {addOpen ? (
        <ModalBox
          open
          title="Add driver"
          subtitle="Flag an existing employee as a driver for trips."
          onClose={() => setAddOpen(false)}
          footer={
            <>
              <button type="button" className="twm-btn twm-btn-ghost" onClick={() => setAddOpen(false)}>Cancel</button>
              <button type="submit" form="driver-form" className="twm-btn">Add driver</button>
            </>
          }
        >
          <form id="driver-form" onSubmit={add}>
            <Alert>{error}</Alert>
            <FormGrid>
              <Field label="Employee" required wide>
                <select value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                  <option value="">Select employee…</option>
                  {available.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.fullname} ({emp.employee_no})</option>
                  ))}
                </select>
              </Field>
              <Field label="Driver licence number" wide>
                <input value={form.license_no} onChange={(e) => setForm({ ...form, license_no: e.target.value })} />
              </Field>
            </FormGrid>
          </form>
        </ModalBox>
      ) : null}
    </div>
  );
}

function ReturnReceive(props) {
  const { row, onClose, onDone } = props;
  const [form, setForm] = useState({ restock: true, condition: row.condition || "good", notes: "" });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api("/dispatch/returns/" + row.id + "/receive", {
        method: "POST",
        body: { restock: !!form.restock, condition: form.condition, notes: form.notes },
      });
      onDone("Return received.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalBox
      open
      title="Receive return"
      subtitle={row.order_no + " · " + row.item_name + " × " + fmtQty(row.quantity)}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="twm-btn twm-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" form="return-receive-form" className="twm-btn" disabled={saving}>
            {saving ? "Saving…" : "Receive return"}
          </button>
        </>
      }
    >
      <form id="return-receive-form" onSubmit={submit}>
        <Alert>{error}</Alert>
        <FormGrid>
          <Field label="Condition">
            <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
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

function ReturnsPanel(props) {
  const { role, notify } = props;
  const operator = can(role, "operate");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [receiving, setReceiving] = useState(null);
  const returns = useApi("/dispatch/returns" + buildQuery({ status, page, limit: 20 }));

  return (
    <div>
      <SectionHeader title="Returns" subtitle="Goods returned after delivery, waiting to be received back into stock." />
      <Card>
        <div className="twm-toolbar">
          <Field label="Status">
            <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }}>
              <option value="">All returns</option>
              <option value="pending">Pending</option>
              <option value="received">Received</option>
              <option value="restocked">Restocked</option>
              <option value="written_off">Written off</option>
            </select>
          </Field>
        </div>
        {returns.loading ? <Spinner /> : null}
        {returns.error ? <Alert>{returns.error}</Alert> : null}
        <Table
          rows={(returns.data && returns.data.data) || []}
          empty="No returns recorded."
          columns={[
            { key: "order_no", label: "Order" },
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
            { key: "reason", label: "Reason", render: (row) => row.reason || "—" },
            { key: "status", label: "Status", render: (row) => <Badge value={row.status} /> },
            { key: "created_at", label: "Recorded", render: (row) => fmtDate(row.created_at) },
            {
              key: "actions",
              label: "",
              align: "right",
              render: (row) =>
                operator && row.status === "pending" ? (
                  <button type="button" className="twm-btn twm-btn-sm" onClick={() => setReceiving(row)}>Receive</button>
                ) : null,
            },
          ]}
        />
        {returns.data ? <Pager page={returns.data.page} limit={returns.data.limit} total={returns.data.total} onPage={setPage} /> : null}
      </Card>
      {receiving ? (
        <ReturnReceive
          row={receiving}
          onClose={() => setReceiving(null)}
          onDone={(message) => {
            setReceiving(null);
            notify(message);
            returns.reload();
          }}
        />
      ) : null}
    </div>
  );
}

export default function DispatchModule(props) {
  const { me, role } = props;
  const [tab, setTab] = useState("orders");
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  const stores = me.stores || [];
  const items = useApi("/dispatch/items");
  const vehicles = useApi("/dispatch/vehicles");
  const drivers = useApi("/dispatch/drivers");
  const employees = useApi("/dispatch/employees");

  const itemRows = (items.data && items.data.data) || [];
  const vehicleRows = (vehicles.data && vehicles.data.data) || [];
  const driverRows = (drivers.data && drivers.data.data) || [];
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

  return (
    <div>
      <SectionHeader
        title="Dispatch & Distribution"
        subtitle="Order approval, picking, packing, vehicles, drivers, trips and proof of delivery."
      />
      <Alert>{error}</Alert>
      <Alert type="success" onClose={() => setNotice(null)}>{notice}</Alert>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "orders", label: "Orders" },
          { key: "trips", label: "Trips" },
          { key: "vehicles", label: "Vehicles" },
          { key: "drivers", label: "Drivers" },
          { key: "returns", label: "Returns" },
        ]}
      />

      {tab === "orders" ? (
        <OrdersPanel
          stores={stores}
          items={itemRows}
          vehicles={vehicleRows}
          drivers={driverRows}
          employees={employeeRows}
          role={role}
          notify={notify}
        />
      ) : null}
      {tab === "trips" ? <TripsPanel role={role} notify={notify} /> : null}
      {tab === "vehicles" ? (
        <VehiclesPanel role={role} notify={notify} reloadVehicles={vehicles.reload} />
      ) : null}
      {tab === "drivers" ? (
        <DriversPanel role={role} notify={notify} reloadDrivers={drivers.reload} />
      ) : null}
      {tab === "returns" ? <ReturnsPanel role={role} notify={notify} /> : null}
    </div>
  );
}
