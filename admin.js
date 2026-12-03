/* Super Admin — hero slide manager (localStorage-backed, API-ready) */

const SLIDES_KEY = "das_slides_v1";
const MAX_SLIDES = 10;
const AUTH_KEY = "das_admin_auth";

function getToken() { try { return JSON.parse(localStorage.getItem(AUTH_KEY))?.token || ""; } catch { return ""; } }
function authHeaders() { const t = getToken(); return t ? { Authorization: `Bearer ${t}` } : {}; }
function setAuth(data) { localStorage.setItem(AUTH_KEY, JSON.stringify({ token: data.token, user: data.user, at: Date.now() })); }
function clearAuth() { localStorage.removeItem(AUTH_KEY); }

const DEFAULT_SLIDES = [
  { active: true, banner: "gradient-blue", eyebrow: "Zimbabwe's Most Trusted Tech & Auto Store", title: "Everything your car, phone & work needs.", titleAccent: "phone & work", subtitle: "Phones, gadgets, genuine vehicle parts and laptops — all under one roof, delivered fast across Zimbabwe.", ctaText: "Shop Now", ctaLink: "shop.html", cta2Text: "Talk to an Expert", cta2Link: "#cta" },
  { active: true, banner: "gradient-cyan", eyebrow: "New Arrivals", title: "iPhone 15 Pro Max now in stock.", titleAccent: "iPhone 15 Pro Max", subtitle: "Latest flagship with trade-in offers and 0% EcoCash instalments available.", ctaText: "Shop Phones", ctaLink: "shop.html?category=phones-gadgets", cta2Text: "See Deals", cta2Link: "shop.html" },
  { active: true, banner: "gradient-indigo", eyebrow: "Auto Season", title: "Genuine parts, fitted while you wait.", titleAccent: "genuine parts", subtitle: "OEM brake pads, batteries, tyres and fluids for Toyota, Nissan, Ford & Isuzu — free fitting included.", ctaText: "Shop Parts", ctaLink: "shop.html?category=vehicle-parts", cta2Text: "Book Fitting", cta2Link: "#cta" },
];

const GRADIENT_LABELS = {
  "gradient-blue": "Blue",
  "gradient-cyan": "Cyan",
  "gradient-indigo": "Indigo",
  "gradient-sky": "Sky",
};

function load() {
  try {
    const raw = localStorage.getItem(SLIDES_KEY);
    if (!raw) return DEFAULT_SLIDES.map((s) => ({ ...s }));
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p.slice(0, MAX_SLIDES) : DEFAULT_SLIDES.map((s) => ({ ...s }));
  } catch {
    return DEFAULT_SLIDES.map((s) => ({ ...s }));
  }
}

let slides = load();
const listEl = document.getElementById("slideList");
const toast = document.getElementById("toast");
let toastTimer;

async function apiSlides() {
  try {
    const res = await fetch("/api/admin/slides", { headers: authHeaders() });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch { return null; }
}

async function persist() {
  localStorage.setItem(SLIDES_KEY, JSON.stringify(slides.slice(0, MAX_SLIDES)));
  // best-effort sync to backend (works when API is running)
  try {
    await fetch("/api/admin/slides", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ slides: slides.slice(0, MAX_SLIDES) }),
    });
  } catch { /* offline — localStorage is the fallback */ }
  toast.textContent = "Saved ✓";
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1600);
}

function bannerPreview(banner) {
  if (!banner) return `<div class="banner-preview">No banner — slide hidden</div>`;
  if (banner.startsWith("http")) {
    return `<div class="banner-preview"><img src="${banner}" alt="" onerror="this.parentElement.textContent='Image failed to load'"/></div>`;
  }
  const gradients = {
    "gradient-blue": "linear-gradient(120deg,#0e2a6e,#1d5bf0)",
    "gradient-cyan": "linear-gradient(120deg,#083344,#0ea5e9)",
    "gradient-indigo": "linear-gradient(120deg,#1e1b4b,#4f46e5)",
    "gradient-sky": "linear-gradient(120deg,#0c4a6e,#38bdf8)",
  };
  const g = gradients[banner] || gradients["gradient-blue"];
  return `<div class="banner-preview" style="background:${g};color:#fff;font-weight:600">${GRADIENT_LABELS[banner] || banner} gradient</div>`;
}

function render() {
  listEl.innerHTML = slides.map((s, i) => `
    <div class="slide-card ${s.active && s.banner ? "" : "disabled"}">
      <div class="slide-top">
        <span class="slide-num">Slide ${i + 1}</span>
        <div style="display:flex;align-items:center;gap:14px">
          <span class="slide-status ${s.active && s.banner ? "on" : "off"}">${s.active && s.banner ? "Live" : "Hidden"}</span>
          <button class="toggle ${s.active ? "on" : ""}" data-i="${i}" data-field="active" aria-label="Toggle slide"></button>
        </div>
      </div>

      <div class="field">
        <label>Banner (image URL or gradient preset)</label>
        <input type="text" data-i="${i}" data-field="banner" value="${s.banner || ""}" placeholder="https://…/banner.jpg  or  gradient-blue" list="gradients"/>
        <datalist id="gradients">
          <option value="gradient-blue"></option>
          <option value="gradient-cyan"></option>
          <option value="gradient-indigo"></option>
          <option value="gradient-sky"></option>
        </datalist>
      </div>

      <div class="field">
        <label>Eyebrow / tag</label>
        <input type="text" data-i="${i}" data-field="eyebrow" value="${s.eyebrow || ""}" placeholder="e.g. New Arrivals"/>
      </div>

      <div class="field">
        <label>Title</label>
        <input type="text" data-i="${i}" data-field="title" value="${s.title || ""}" placeholder="Headline text"/>
      </div>

      <div class="field">
        <label>Accent phrase (highlighted)</label>
        <input type="text" data-i="${i}" data-field="titleAccent" value="${s.titleAccent || ""}" placeholder="Part of title to highlight"/>
      </div>

      <div class="field" style="grid-column:1/-1">
        <label>Subtitle</label>
        <textarea rows="2" data-i="${i}" data-field="subtitle" placeholder="Supporting text">${s.subtitle || ""}</textarea>
      </div>

      <div class="field-row">
        <div class="field">
          <label>Primary CTA text</label>
          <input type="text" data-i="${i}" data-field="ctaText" value="${s.ctaText || ""}"/>
        </div>
        <div class="field">
          <label>Primary CTA link</label>
          <input type="text" data-i="${i}" data-field="ctaLink" value="${s.ctaLink || ""}"/>
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Secondary CTA text</label>
          <input type="text" data-i="${i}" data-field="cta2Text" value="${s.cta2Text || ""}"/>
        </div>
        <div class="field">
          <label>Secondary CTA link</label>
          <input type="text" data-i="${i}" data-field="cta2Link" value="${s.cta2Link || ""}"/>
        </div>
      </div>

      ${bannerPreview(s.banner)}
    </div>`).join("");

  document.getElementById("addSlide").disabled = slides.length >= MAX_SLIDES;
  document.getElementById("addSlide").textContent =
    slides.length >= MAX_SLIDES ? "Max 10 slides reached" : "+ Add slide (max 10)";
}

/* Toggle active */
listEl.addEventListener("click", (e) => {
  const t = e.target.closest(".toggle");
  if (!t) return;
  slides[+t.dataset.i].active = !slides[+t.dataset.i].active;
  persist(); render();
});

/* Field edits */
listEl.addEventListener("input", (e) => {
  const el = e.target.closest("[data-field]");
  if (!el || el.classList.contains("toggle")) return;
  const { i, field } = el.dataset;
  slides[+i][field] = el.value;
  persist();
  // live-update preview/status without full re-render on every keystroke
  if (field === "banner") {
    const card = el.closest(".slide-card");
    const prev = card.querySelector(".banner-preview");
    if (prev) prev.outerHTML = bannerPreview(el.value);
    card.classList.toggle("disabled", !(slides[+i].active && el.value));
  }
});

/* Add slide */
document.getElementById("addSlide").addEventListener("click", () => {
  if (slides.length >= MAX_SLIDES) return;
  slides.push({
    active: false, banner: "", eyebrow: "", title: "New slide title",
    titleAccent: "", subtitle: "", ctaText: "Shop Now", ctaLink: "shop.html",
    cta2Text: "", cta2Link: "",
  });
  persist(); render();
});

/* Reset */
document.getElementById("resetDefaults").addEventListener("click", () => {
  slides = DEFAULT_SLIDES.map((s) => ({ ...s }));
  persist(); render();
});

async function init() {
  const remote = await apiSlides();
  if (remote && remote.length) slides = remote.slice(0, MAX_SLIDES);
  render();
}

const loginCard = document.getElementById("loginCard");
const adminPanel = document.getElementById("adminPanel");
const loginError = document.getElementById("loginError");

function showLogin(msg) {
  document.body.classList.add("adm-guest");
  loginCard.classList.remove("hidden");
  adminPanel.classList.add("hidden");
  loginError.textContent = msg || "";
}
function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

async function loadMailbox() {
  const status = document.getElementById("mailStatus");
  const list = document.getElementById("mailList");
  if (!status || !list) return;
  try {
    const res = await fetch("/api/admin/notifications", { headers: authHeaders() });
    if (res.status === 401) return;
    if (!res.ok) throw new Error("unavailable");
    const data = await res.json();
    const rows = [
      ...(data.inbox || []).map((m) => ({ when: m.receivedAt || m.date, title: m.subject || "Mailbox message", meta: m.from || "", body: m.text || "" })),
      ...(data.messages || []).map((m) => ({ when: m.createdAt, title: "Website: " + (m.name || "Message"), meta: [m.email, m.phone].filter(Boolean).join(" · "), body: m.message || "" })),
    ].sort((a, b) => String(b.when || "").localeCompare(String(a.when || "")));
    status.textContent = data.configured
      ? (rows.length ? "Automatic mail is on. Newest notifications are listed here." : "Automatic mail is on. No notifications yet.")
      : "Mail server is not configured on this machine.";
    list.innerHTML = rows.slice(0, 30).map((row) =>
      `<article style="padding:10px 0;border-top:1px solid var(--line)">
        <strong>${escapeHtml(row.title)}</strong>
        <div style="color:var(--muted);font-size:.78rem">${escapeHtml(row.meta)} · ${escapeHtml(row.when || "")}</div>
        <p style="margin-top:4px;white-space:pre-wrap">${escapeHtml(String(row.body).slice(0, 500))}</p>
      </article>`
    ).join("");
  } catch {
    status.textContent = "Mailbox could not be loaded.";
  }
}

const STATUS_OPTIONS = ["pending_payment", "paid_escrow", "dispatched", "delivered", "completed", "cancelled", "refunded", "awaiting_pickup_payment", "pickup_confirmed", "payout_released"];

function money(n) { return "$" + Number(n || 0).toLocaleString(); }
function vendorName(id) {
  const v = portalData.vendors.find((x) => x.id === id);
  return v ? v.name : (id || "—");
}

document.querySelectorAll("#adminTabs .portal-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#adminTabs .portal-tab").forEach((item) => item.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll("#adminPanel [data-panel]").forEach((panel) => {
      panel.classList.toggle("hidden", panel.dataset.panel !== btn.dataset.tab);
    });
    if (btn.dataset.tab === "mail") loadMailbox();
    if (btn.dataset.tab === "plugins") loadPlugins();
  });
});

document.getElementById("adminLogout").addEventListener("click", () => {
  clearAuth();
  location.reload();
});

/* ---------- Portal data ---------- */
let portalData = { orders: [], customers: [], vendors: [], products: [], payouts: [], settings: null };
const orderFilter = { status: "all", q: "" };
const PRODUCT_CATEGORIES = ["phones", "parts", "laptops", "general", "best"];
const KYC_STATUSES = ["pending", "verified", "rejected"];

async function adminApi(path, opts = {}) {
  const res = await fetch("/api" + path, { headers: authHeaders(), ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function loadPortal() {
  const headers = authHeaders();
  const [ordersRes, customersRes, vendorsRes, productsRes, payoutsRes, settingsRes] = await Promise.all([
    fetch("/api/orders", { headers }),
    fetch("/api/admin/customers", { headers }),
    fetch("/api/admin/vendors", { headers }),
    fetch("/api/admin/products", { headers }),
    fetch("/api/admin/payouts", { headers }),
    fetch("/api/admin/settings", { headers }),
  ]);
  portalData.orders = ordersRes.ok ? await ordersRes.json() : [];
  portalData.customers = customersRes.ok ? await customersRes.json() : [];
  portalData.vendors = vendorsRes.ok ? await vendorsRes.json() : [];
  portalData.products = productsRes.ok ? await productsRes.json() : [];
  portalData.payouts = payoutsRes.ok ? await payoutsRes.json() : [];
  portalData.settings = settingsRes.ok ? await settingsRes.json() : null;
  renderOverview();
  renderOrders();
  renderCustomers();
  renderVendors();
  renderProducts();
  renderPayouts();
  renderSettings();
}

function renderOverview() {
  const { orders, customers, vendors, products, payouts } = portalData;
  const open = orders.filter((o) => !["completed", "payout_released", "cancelled"].includes(o.status)).length;
  const revenue = orders.filter((o) => o.status !== "cancelled").reduce((sum, o) => sum + Number(o.total || 0), 0);
  const today = new Date().toISOString().slice(0, 10);
  const todaySales = orders
    .filter((o) => o.status !== "cancelled" && String(o.createdAt || "").slice(0, 10) === today)
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const pendingPayouts = (payouts || []).reduce((sum, p) => sum + Number(p.netPayable || 0), 0);
  const lowStock = products.filter((p) => p.active !== false && Number(p.stock) <= 5).length;
  const suspended = vendors.filter((v) => v.suspended).length;
  document.getElementById("overviewStats").innerHTML = [
    ["Orders", orders.length],
    ["Open", open],
    ["Revenue", money(revenue)],
    ["Sales today", money(todaySales)],
    ["Customers", customers.length],
    ["Vendors", vendors.length],
    ["Pending payouts", money(pendingPayouts)],
    ["Low stock items", lowStock],
    ["Suspended vendors", suspended],
  ].map(([label, value]) => `<div class="portal-stat"><span>${label}</span><strong>${value}</strong></div>`).join("");

  const live = orders.filter((o) => !["cancelled", "refunded"].includes(o.status));
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    const dayOrders = live.filter((o) => String(o.createdAt || "").slice(0, 10) === d);
    days.push({ d, rev: dayOrders.reduce((s, o) => s + Number(o.total || 0), 0), cnt: dayOrders.length });
  }
  const maxRev = Math.max(1, ...days.map((x) => x.rev));
  const bars = days.map((x) => {
    const h = Math.max(4, Math.round((x.rev / maxRev) * 110));
    return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px" title="${x.d}: ${money(x.rev)} (${x.cnt} orders)">
      <span style="font-size:.66rem;color:var(--adm-muted);white-space:nowrap">${x.rev ? money(x.rev) : ""}</span>
      <div style="width:100%;max-width:36px;height:${h}px;background:var(--adm-blue);border-radius:4px 4px 0 0"></div>
      <span style="font-size:.6rem;color:var(--adm-muted)">${x.d.slice(8)}</span>
    </div>`;
  }).join("");

  const prodMap = {};
  live.forEach((o) => (o.lines || []).forEach((l) => {
    const k = l.name;
    prodMap[k] = prodMap[k] || { qty: 0, rev: 0 };
    prodMap[k].qty += l.qty;
    prodMap[k].rev += l.lineTotal;
  }));
  const top = Object.entries(prodMap).sort((a, b) => b[1].rev - a[1].rev).slice(0, 6);
  const topHtml = top.length ? top.map(([name, v], i) =>
    `<div class="order-meta-line" style="display:flex;justify-content:space-between;gap:10px"><span>${i + 1}. ${escapeHtml(name)}</span><span>${v.qty} sold · ${money(v.rev)}</span></div>`
  ).join("") : `<p class="text-muted">No sales yet.</p>`;

  const statusCounts = {};
  orders.forEach((o) => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });
  const statusHtml = Object.entries(statusCounts).sort((a, b) => b[1] - a[1])
    .map(([s, n]) => `<div class="order-meta-line" style="display:flex;justify-content:space-between"><span>${escapeHtml(s)}</span><strong>${n}</strong></div>`).join("") || `<p class="text-muted">No orders.</p>`;

  document.getElementById("overviewExtra").innerHTML = `
    <article class="order-card">
      <h3>Sales — last 14 days</h3>
      <div style="display:flex;align-items:flex-end;gap:6px;height:150px;margin-top:14px">${bars}</div>
    </article>
    <article class="order-card">
      <h3>Top products</h3>
      <div style="margin-top:12px">${topHtml}</div>
    </article>
    <article class="order-card">
      <h3>Orders by status</h3>
      <div style="margin-top:12px">${statusHtml}</div>
    </article>`;
}

function renderOrders() {
  const { status, q } = orderFilter;
  const needle = q.trim().toLowerCase();
  const list = portalData.orders
    .filter((o) => status === "all" || o.status === status)
    .filter((o) => !needle || JSON.stringify(o).toLowerCase().includes(needle))
    .slice()
    .reverse();
  document.getElementById("adminOrders").innerHTML = list.length ? list.map((order) => `
    <article class="order-card">
      <div class="order-card-top">
        <div>
          <h3>${escapeHtml(order.id)}</h3>
          <div class="order-meta-line">${escapeHtml(order.buyer && order.buyer.name)} · ${escapeHtml(order.buyer && order.buyer.phone)} · ${order.guest ? "Guest" : "Account"}</div>
          <div class="order-meta-line">${escapeHtml(order.fulfillment || "")} · ${escapeHtml(order.paymentMethod || "")} · ${money(order.total)}${order.transactionRef ? " · Ref " + escapeHtml(order.transactionRef) : ""}</div>
          ${order.deliveryAddress ? `<div class="order-meta-line">Deliver to: ${escapeHtml(order.deliveryAddress)}</div>` : ""}
        </div>
        <span class="pill ${escapeHtml(order.status)}">${escapeHtml(order.status)}</span>
      </div>
      <ul class="order-lines">${(order.lines || []).map((line) => `<li>${line.qty} × ${escapeHtml(line.name)} — ${money(line.lineTotal)} <span class="text-muted">(${escapeHtml(vendorName(line.vendorId))})</span></li>`).join("")}</ul>
      <div class="order-total">${money(order.total)}</div>
      <div class="order-actions">
        <select data-status="${escapeHtml(order.id)}">${STATUS_OPTIONS.map((s) => `<option ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}</select>
        ${order.hasPop ? `<button class="btn btn-line" type="button" data-pop="${escapeHtml(order.id)}">View PoP</button>` : ""}
        ${["paid_escrow", "dispatched", "delivered", "completed", "pickup_confirmed"].includes(order.status) ? `<button class="btn btn-line" type="button" data-refund="${escapeHtml(order.id)}">Refund</button>` : ""}
        <button class="btn btn-solid" type="button" data-update="${escapeHtml(order.id)}">Update</button>
      </div>
    </article>`).join("") : `<div class="order-card"><p>No orders match.</p></div>`;
}

function renderCustomers() {
  const { customers, orders } = portalData;
  document.getElementById("adminCustomers").innerHTML = customers.length ? customers.map((customer) => {
    const mine = orders.filter((o) => o.customerId === customer.id ||
      (o.email && customer.email && String(o.email).toLowerCase() === String(customer.email).toLowerCase()));
    const spent = mine.filter((o) => o.status !== "cancelled").reduce((s, o) => s + Number(o.total || 0), 0);
    return `
    <article class="order-card" data-cust="${escapeHtml(customer.id)}" style="cursor:pointer">
      <h3>${escapeHtml(customer.name)} <span class="text-muted" style="font-size:.75rem;font-weight:400">— click for orders</span></h3>
      <div class="order-meta-line">${escapeHtml(customer.email)} · ${escapeHtml(customer.phone)}${customer.tags ? " · " + escapeHtml(customer.tags) : ""}</div>
      <div class="order-meta-line">${mine.length} orders · ${money(spent)} spent</div>
      <div class="cust-orders hidden" id="custOrders-${escapeHtml(customer.id)}" style="margin-top:10px"></div>
      <div class="order-actions" style="margin-top:10px">
        <input class="cust-tags" data-cust="${escapeHtml(customer.id)}" value="${escapeHtml(customer.tags || "")}" placeholder="tags (comma separated)" style="flex:0 0 160px;padding:8px 10px;border:1px solid var(--adm-line);border-radius:9px;background:#fff;color:var(--adm-ink)"/>
        <input class="cust-notes" data-cust="${escapeHtml(customer.id)}" value="${escapeHtml(customer.notes || "")}" placeholder="internal notes…" style="flex:1;min-width:180px;padding:8px 10px;border:1px solid var(--adm-line);border-radius:9px;background:#fff;color:var(--adm-ink)"/>
        <button class="btn btn-line" type="button" data-notessave="${escapeHtml(customer.id)}">Save</button>
      </div>
    </article>`;
  }).join("") : `<div class="order-card"><p>No customer accounts yet.</p></div>`;
}

document.getElementById("adminCustomers")?.addEventListener("click", async (e) => {
  const saveBtn = e.target.closest("[data-notessave]");
  if (saveBtn) {
    const cid = saveBtn.dataset.notessave;
    const card = saveBtn.closest("[data-cust]");
    const body = {
      tags: card.querySelector(".cust-tags").value.trim(),
      notes: card.querySelector(".cust-notes").value.trim(),
    };
    saveBtn.disabled = true;
    try {
      await adminApi("/admin/customers/" + encodeURIComponent(cid), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      toast.textContent = "Customer notes saved";
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 1500);
      loadPortal();
    } catch (err) { alert(err.message); }
    saveBtn.disabled = false;
    return;
  }
  if (e.target.closest("input,textarea,select,button,a")) return;
  const card = e.target.closest("[data-cust]");
  if (!card) return;
  const box = document.getElementById("custOrders-" + card.dataset.cust);
  if (!box) return;
  if (!box.classList.contains("hidden")) { box.classList.add("hidden"); box.innerHTML = ""; return; }
  box.classList.remove("hidden");
  box.innerHTML = `<p class="text-muted">Loading orders…</p>`;
  try {
    const list = await adminApi("/admin/customers/" + encodeURIComponent(card.dataset.cust) + "/orders");
    box.innerHTML = list.length ? list.slice().reverse().map((o) => `
      <div class="order-meta-line" style="display:flex;justify-content:space-between;gap:8px">
        <span>${escapeHtml(o.id)} · ${escapeHtml(o.createdAt || "").slice(0, 10)}</span>
        <span>${escapeHtml(o.status)} · ${money(o.total)}</span>
      </div>`).join("") : `<p class="text-muted">No orders found for this customer.</p>`;
  } catch (err) {
    box.innerHTML = `<p class="text-muted">${escapeHtml(err.message)}</p>`;
  }
});

function renderVendors() {
  document.getElementById("adminVendors").innerHTML = portalData.vendors.map((vendor) => `
    <article class="order-card">
      <div class="order-card-top">
        <div>
          <h3>${escapeHtml(vendor.name)} ${vendor.suspended ? '<span class="pill cancelled">Suspended</span>' : ""}</h3>
          <div class="order-meta-line">${escapeHtml(vendor.username || "no username")} · ${escapeHtml(vendor.phone || "")} · ${escapeHtml(vendor.location || "")} · ${vendor.productCount ?? 0} products · ${vendor.orderCount ?? 0} orders</div>
        </div>
        <span class="pill ${vendor.kycStatus === "verified" ? "completed" : vendor.kycStatus === "rejected" ? "cancelled" : "pending_payment"}">KYC: ${escapeHtml(vendor.kycStatus || "pending")}</span>
      </div>
      <div class="order-actions" style="margin-top:10px">
        <select data-kyc="${escapeHtml(vendor.id)}" style="flex:0 0 auto;min-width:130px;padding:8px 10px;border:1px solid var(--adm-line);border-radius:9px;background:#fff;color:var(--adm-ink)">
          ${KYC_STATUSES.map((k) => `<option ${k === (vendor.kycStatus || "pending") ? "selected" : ""}>${k}</option>`).join("")}
        </select>
        <button class="btn ${vendor.suspended ? "btn-solid" : "btn-line"}" type="button" data-suspend="${escapeHtml(vendor.id)}" data-suspended="${vendor.suspended ? "1" : ""}">${vendor.suspended ? "Reactivate" : "Suspend"}</button>
      </div>
      <div class="order-actions" style="margin-top:10px">
        <input class="ven-user" data-id="${escapeHtml(vendor.id)}" value="${escapeHtml(vendor.username || "")}" placeholder="username" style="flex:1;min-width:120px;padding:8px 10px;border:1px solid var(--adm-line);border-radius:9px;background:#fff;color:var(--adm-ink)"/>
        <input class="ven-pass" data-id="${escapeHtml(vendor.id)}" type="password" placeholder="new password (min 6)" style="flex:1;min-width:140px;padding:8px 10px;border:1px solid var(--adm-line);border-radius:9px;background:#fff;color:var(--adm-ink)"/>
        <button class="btn btn-solid" type="button" data-vencred="${escapeHtml(vendor.id)}">Save login</button>
      </div>
    </article>`).join("");
}

function renderProducts() {
  const { products, vendors } = portalData;
  const vendorOpts = (selected) => vendors.map((v) =>
    `<option value="${escapeHtml(v.id)}" ${v.id === selected ? "selected" : ""}>${escapeHtml(v.name)}</option>`).join("");
  const catOpts = (selected) => PRODUCT_CATEGORIES.map((c) =>
    `<option ${c === selected ? "selected" : ""}>${c}</option>`).join("");
  const fieldStyle = "padding:8px 10px;border:1px solid var(--adm-line);border-radius:9px;background:#fff;color:var(--adm-ink)";
  document.getElementById("adminProducts").innerHTML = `
    <article class="order-card" style="margin-bottom:14px">
      <h3>Add product</h3>
      <div class="order-actions" style="margin-top:10px;flex-wrap:wrap">
        <input id="np-name" placeholder="Product name" style="flex:2;min-width:180px;${fieldStyle}"/>
        <select id="np-vendor" style="flex:1;min-width:140px;${fieldStyle}">${vendorOpts("")}</select>
        <select id="np-cat" style="${fieldStyle}">${catOpts("general")}</select>
        <input id="np-price" type="number" step="0.01" min="0" placeholder="Price $" style="width:100px;${fieldStyle}"/>
        <input id="np-stock" type="number" min="0" placeholder="Stock" style="width:80px;${fieldStyle}"/>
        <input id="np-image" placeholder="Image URL (optional)" style="flex:2;min-width:160px;${fieldStyle}"/>
        <button class="btn btn-solid" type="button" id="np-add">Add product</button>
      </div>
    </article>
    ` + (products.length ? `
    <div class="table-responsive">
      <table class="m-table">
        <thead><tr><th>Product</th><th>Vendor</th><th>Category</th><th>Price</th><th>Stock</th><th>Active</th><th></th></tr></thead>
        <tbody>${products.map((p) => `
          <tr>
            <td style="max-width:260px"><strong>${escapeHtml(p.name)}</strong><br/><span class="text-muted" style="font-size:.78rem">${escapeHtml((p.sourceUrl || "").slice(0, 60))}</span></td>
            <td><select data-field="vendorId" style="width:100%;padding:6px;border:1px solid var(--adm-line);border-radius:8px;background:#fff">${vendorOpts(p.vendorId)}</select></td>
            <td><select data-field="category" style="padding:6px;border:1px solid var(--adm-line);border-radius:8px;background:#fff">${catOpts(p.category)}</select></td>
            <td><input data-field="price" type="number" step="0.01" value="${Number(p.price || 0)}" style="width:90px;padding:6px;border:1px solid var(--adm-line);border-radius:8px"/></td>
            <td><input data-field="stock" type="number" value="${Number(p.stock || 0)}" style="width:70px;padding:6px;border:1px solid var(--adm-line);border-radius:8px"/></td>
            <td><input data-field="active" type="checkbox" ${p.active !== false ? "checked" : ""}/></td>
            <td><button class="btn btn-solid" type="button" data-saveprod="${escapeHtml(p.id)}">Save</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>` : `<div class="order-card"><p>No products in the catalogue.</p></div>`);
}

function renderPayouts() {
  const { payouts, vendors } = portalData;
  const list = payouts.length ? payouts : vendors.map((v) => ({ ...v, ordersCount: 0, gross: 0, commissionDeducted: 0, netPayable: 0 }));
  document.getElementById("adminPayouts").innerHTML = `
    <div class="order-actions" style="margin-bottom:12px">
      <button class="btn btn-solid" type="button" id="releaseAllPayouts">Release all eligible payouts</button>
      <span class="text-muted" style="font-size:.82rem">Releases delivered/pickup-confirmed/completed orders to <em>payout_released</em>, respecting the 3-day hold.</span>
    </div>
    <div class="table-responsive">
      <table class="m-table">
        <thead><tr><th>Vendor</th><th>KYC</th><th>Orders</th><th>Gross</th><th>Commission</th><th>Net payable</th><th></th></tr></thead>
        <tbody>${list.map((p) => `
          <tr>
            <td><strong style="cursor:pointer" data-pvendor="${escapeHtml(p.vendorId || p.id)}" title="Click for payout history">${escapeHtml(p.name)}</strong>${p.suspended ? ' <span class="pill cancelled">Suspended</span>' : ""}</td>
            <td>${escapeHtml(p.kycStatus || "pending")}</td>
            <td>${p.ordersCount ?? 0}</td>
            <td>${money(p.gross)}</td>
            <td>${money(p.commissionDeducted)}</td>
            <td><strong>${money(p.netPayable)}</strong></td>
            <td><button class="btn btn-line" type="button" data-release="${escapeHtml(p.vendorId || p.id)}">Release vendor</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>
    <div id="payoutDetail"></div>
    <div class="order-card" style="margin-top:12px"><p class="text-muted">Payouts are released per order via the Orders tab (status <em>payout_released</em>). Click a vendor name for their released-order history.</p></div>`;
}

function renderSettings() {
  const s = portalData.settings || {};
  const freeAbove = Number.isFinite(s.freeDeliveryAbove) ? s.freeDeliveryAbove : "";
  document.getElementById("adminSettings").innerHTML = `
    <article class="order-card" style="max-width:520px">
      <h3>Marketplace settings</h3>
      <div class="field" style="margin-top:12px"><label>Platform commission (%)</label>
        <input id="setCommission" type="number" step="0.5" min="0" max="50" value="${s.commissionPct ?? 8}"/></div>
      <div class="field"><label>Free delivery above ($, blank = never)</label>
        <input id="setFreeAbove" type="number" step="1" min="0" value="${freeAbove}" placeholder="e.g. 100"/></div>
      <div class="field"><label>Order email footer (appended to every order email)</label>
        <textarea id="setEmailFooter" rows="3" placeholder="e.g. Thank you for shopping with us!">${escapeHtml(s.orderEmailFooter || "")}</textarea></div>
      <div class="order-actions" style="margin-top:14px">
        <button class="btn btn-solid" type="button" id="saveSettings">Save settings</button>
      </div>
      <p class="text-muted" style="margin-top:10px;font-size:.82rem">Commission applies to new orders and POS sales. Free-delivery threshold applies to delivery quotes at checkout. Low-stock alerts are emailed to the shop address (max once per 20 hours) when any product drops to 5 units or fewer.</p>
    </article>`;
}

document.getElementById("adminVendors").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-vencred]");
  if (!btn) return;
  const card = btn.closest(".order-card");
  const username = card.querySelector(".ven-user").value.trim();
  const password = card.querySelector(".ven-pass").value;
  if (!username && !password) { alert("Enter a username or a new password"); return; }
  btn.disabled = true;
  try {
    const res = await fetch("/api/admin/vendors/" + encodeURIComponent(btn.dataset.vencred) + "/password", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ username: username || undefined, password: password || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not save vendor login");
    card.querySelector(".ven-pass").value = "";
    alert("Vendor login saved");
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
  }
});

document.getElementById("adminVendors").addEventListener("change", async (e) => {
  const sel = e.target.closest("[data-kyc]");
  if (!sel) return;
  try {
    await adminApi("/admin/vendors/" + encodeURIComponent(sel.dataset.kyc), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kycStatus: sel.value }),
    });
  } catch (err) { alert(err.message); }
  loadPortal();
});

document.getElementById("adminVendors").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-suspend]");
  if (!btn) return;
  const suspend = !btn.dataset.suspended;
  if (!confirm(suspend ? "Suspend this vendor? They will not be able to log in or manage orders." : "Reactivate this vendor?")) return;
  try {
    await adminApi("/admin/vendors/" + encodeURIComponent(btn.dataset.suspend), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suspended: suspend }),
    });
    loadPortal();
  } catch (err) { alert(err.message); }
});

document.getElementById("adminProducts")?.addEventListener("click", async (e) => {
  if (e.target.id === "np-add") {
    const body = {
      name: document.getElementById("np-name").value.trim(),
      vendorId: document.getElementById("np-vendor").value,
      category: document.getElementById("np-cat").value,
      price: Number(document.getElementById("np-price").value),
      stock: Number(document.getElementById("np-stock").value) || 0,
      image: document.getElementById("np-image").value.trim(),
    };
    if (!body.name || !isFinite(body.price) || body.price <= 0) { alert("Enter a name and a valid price"); return; }
    e.target.disabled = true;
    try {
      await adminApi("/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      loadPortal();
    } catch (err) { alert(err.message); e.target.disabled = false; }
    return;
  }
  const btn = e.target.closest("[data-saveprod]");
  if (!btn) return;
  const row = btn.closest("tr");
  const body = {};
  row.querySelectorAll("[data-field]").forEach((el) => {
    const f = el.dataset.field;
    body[f] = f === "active" ? el.checked : (f === "price" || f === "stock" ? Number(el.value) : el.value);
  });
  btn.disabled = true;
  try {
    await adminApi("/admin/products/" + encodeURIComponent(btn.dataset.saveprod), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    toast.textContent = "Product saved";
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1500);
  } catch (err) { alert(err.message); }
  btn.disabled = false;
});

document.getElementById("adminSettings")?.addEventListener("click", async (e) => {
  if (e.target.id !== "saveSettings") return;
  const body = {
    commissionPct: Number(document.getElementById("setCommission").value),
    freeDeliveryAbove: document.getElementById("setFreeAbove").value === "" ? null : Number(document.getElementById("setFreeAbove").value),
    orderEmailFooter: document.getElementById("setEmailFooter").value,
  };
  try {
    portalData.settings = await adminApi("/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    toast.textContent = "Settings saved";
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 1500);
  } catch (err) { alert(err.message); }
});

document.getElementById("adminPayouts")?.addEventListener("click", async (e) => {
  const name = e.target.closest("[data-pvendor]");
  if (name) {
    const vid = name.dataset.pvendor;
    const box = document.getElementById("payoutDetail");
    if (box.dataset.vid === vid && !box.classList.contains("hidden")) { box.classList.add("hidden"); box.innerHTML = ""; delete box.dataset.vid; return; }
    const released = portalData.orders.filter((o) => o.status === "payout_released" && (o.lines || []).some((l) => l.vendorId === vid));
    box.innerHTML = `<article class="order-card" style="margin-top:12px"><h3>Payout history — ${escapeHtml(name.textContent.trim())}</h3>` +
      (released.length ? released.map((o) => {
        const share = o.lines.filter((l) => l.vendorId === vid).reduce((a, l) => a + l.lineTotal, 0);
        return `<div class="order-meta-line" style="display:flex;justify-content:space-between;gap:8px"><span>${escapeHtml(o.id)} · ${escapeHtml(String(o.payoutReleasedAt || o.createdAt || "").slice(0, 10))}</span><span>${money(share)}</span></div>`;
      }).join("") : `<p class="text-muted">No released payouts for this vendor yet.</p>`) + `</article>`;
    box.classList.remove("hidden");
    box.dataset.vid = vid;
    return;
  }
  const btn = e.target.closest("#releaseAllPayouts, [data-release]");
  if (!btn) return;
  const vendorId = btn.dataset.release || null;
  if (!confirm(`Release ${vendorId ? "this vendor's" : "all eligible"} payouts? Orders still inside the 3-day hold will be skipped.`)) return;
  btn.disabled = true;
  try {
    const data = await adminApi("/admin/payouts/release", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vendorId }),
    });
    alert(`Released ${data.released} order(s)${data.skipped ? `, ${data.skipped} still inside the hold period` : ""}.`);
    loadPortal();
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
  }
});

document.getElementById("orderStatusFilter")?.addEventListener("change", (e) => {
  orderFilter.status = e.target.value;
  renderOrders();
});
document.getElementById("orderSearch")?.addEventListener("input", (e) => {
  orderFilter.q = e.target.value;
  renderOrders();
});

document.getElementById("exportOrders")?.addEventListener("click", () => {
  const { status, q } = orderFilter;
  const needle = q.trim().toLowerCase();
  const rows = portalData.orders
    .filter((o) => status === "all" || o.status === status)
    .filter((o) => !needle || JSON.stringify(o).toLowerCase().includes(needle));
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["id", "createdAt", "buyer", "phone", "email", "guest", "fulfillment", "paymentMethod", "status", "subtotal", "deliveryFee", "total", "items"];
  const lines = rows.map((o) => [
    o.id, o.createdAt, o.buyer && o.buyer.name, o.buyer && o.buyer.phone, o.email,
    o.guest ? "yes" : "no", o.fulfillment, o.paymentMethod, o.status,
    o.subtotal, o.deliveryFee, o.total,
    (o.lines || []).map((l) => `${l.qty}x ${l.name}`).join("; "),
  ].map(esc).join(","));
  const csv = [header.join(","), ...lines].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "orders-" + new Date().toISOString().slice(0, 10) + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById("adminOrders").addEventListener("click", async (e) => {
  const button = e.target.closest("[data-update]");
  if (!button) return;
  const id = button.dataset.update;
  const to = document.querySelector(`[data-status="${id}"]`).value;
  button.disabled = true;
  try {
    const res = await fetch("/api/orders/" + encodeURIComponent(id) + "/transition", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ to, actor: "admin" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not update");
    await loadPortal();
  } catch (err) {
    button.disabled = false;
    alert(err.message);
  }
});

document.getElementById("adminOrders").addEventListener("click", async (e) => {
  const button = e.target.closest("[data-pop]");
  if (!button) return;
  button.disabled = true;
  try {
    const res = await fetch("/api/admin/orders/" + encodeURIComponent(button.dataset.pop) + "/pop", { headers: authHeaders() });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Could not open proof of payment");
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    alert(err.message);
  } finally {
    button.disabled = false;
  }
});

document.getElementById("adminOrders").addEventListener("click", async (e) => {
  const button = e.target.closest("[data-refund]");
  if (!button) return;
  if (!confirm("Refund this order? Stock will be restored and the order marked refunded. This cannot be undone.")) return;
  button.disabled = true;
  try {
    const res = await fetch("/api/orders/" + encodeURIComponent(button.dataset.refund) + "/transition", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ to: "refunded", actor: "admin" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not refund");
    await loadPortal();
  } catch (err) {
    button.disabled = false;
    alert(err.message);
  }
});

function enterPanel() {
  document.body.classList.remove("adm-guest");
  loginCard.classList.add("hidden");
  adminPanel.classList.remove("hidden");
  init();
  loadMailbox();
  loadPortal().catch(() => {});
}

document.getElementById("loginBtn").addEventListener("click", async () => {
  loginError.textContent = "";
  try {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: "admin",
        username: document.getElementById("adminUser").value.trim(),
        password: document.getElementById("adminPass").value,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Login failed");
    setAuth(data);
    enterPanel();
  } catch (err) { showLogin(err.message); }
});

async function boot() {
  if (!getToken()) return showLogin();
  try {
    const res = await fetch("/api/admin/slides", { headers: authHeaders() });
    if (res.status === 401) { clearAuth(); return showLogin("Session expired — sign in again"); }
  } catch { /* API offline — local editing still works after login */ }
  enterPanel();
}
boot();
