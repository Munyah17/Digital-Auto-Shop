/* Shared cart — localStorage-backed, synced with backend orders at checkout */

const CART_KEY = "das_cart_v1";

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}
function saveCart(cart) { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }

function addToCart(item) {
  const cart = getCart();
  const found = cart.find((c) => c.name === item.name);
  if (found) found.qty += item.qty || 1;
  else cart.push({ name: item.name, price: item.price, vendor: item.vendor || "", qty: item.qty || 1 });
  saveCart(cart);
  return cart;
}
function setQty(name, qty) {
  const cart = getCart().map((c) => (c.name === name ? { ...c, qty } : c));
  saveCart(cart.filter((c) => c.qty > 0));
  return getCart();
}
function removeFromCart(name) {
  saveCart(getCart().filter((c) => c.name !== name));
}
function clearCart() { localStorage.removeItem(CART_KEY); }
function cartCount() { return getCart().reduce((s, c) => s + c.qty, 0); }
function cartTotal() { return getCart().reduce((s, c) => s + c.price * c.qty, 0); }

function cartMoney(n) { return "$" + Number(n).toLocaleString(); }
function cartQty(name) { return getCart().find((c) => c.name === name)?.qty || 0; }

/* Keep header cart badge in sync on every page */
function syncCartBadge() {
  const el = document.getElementById("cartCount");
  if (el) el.textContent = cartCount();
}

/* ---------- Slide-out cart drawer ---------- */
function ensureCartDrawer() {
  if (document.getElementById("cartDrawer")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
    <div class="cart-overlay" id="cartOverlay"></div>
    <aside class="cart-drawer" id="cartDrawer" aria-hidden="true" aria-label="Shopping cart">
      <div class="cart-drawer-head">
        <h3>Your Cart <span id="cartDrawerCount"></span></h3>
        <button type="button" class="cart-drawer-close" id="cartDrawerClose" aria-label="Close cart">&times;</button>
      </div>
      <div class="cart-drawer-body" id="cartDrawerBody"></div>
      <div class="cart-drawer-foot">
        <div class="cart-drawer-total"><span>Subtotal</span><strong id="cartDrawerTotal">$0</strong></div>
        <a href="checkout.html" class="btn btn-solid cart-drawer-checkout">Checkout</a>
        <button type="button" class="btn btn-line cart-drawer-continue" id="cartDrawerContinue">Continue shopping</button>
      </div>
    </aside>`;
  document.body.appendChild(wrap);

  document.getElementById("cartDrawerBody").addEventListener("click", (e) => {
    const dec = e.target.closest("[data-dec]");
    const inc = e.target.closest("[data-inc]");
    const rem = e.target.closest("[data-remove]");
    if (dec) setQty(dec.dataset.dec, cartQty(dec.dataset.dec) - 1);
    else if (inc) setQty(inc.dataset.inc, cartQty(inc.dataset.inc) + 1);
    else if (rem) removeFromCart(rem.dataset.remove);
    else return;
    syncCartBadge();
    renderCartDrawer();
  });

  document.getElementById("cartOverlay").addEventListener("click", closeCartDrawer);
  document.getElementById("cartDrawerClose").addEventListener("click", closeCartDrawer);
  document.getElementById("cartDrawerContinue").addEventListener("click", closeCartDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCartDrawer();
  });
}

function renderCartDrawer() {
  const body = document.getElementById("cartDrawerBody");
  if (!body) return;
  const cart = getCart();
  const count = cartCount();
  document.getElementById("cartDrawerCount").textContent = count ? `(${count})` : "";
  document.getElementById("cartDrawerTotal").textContent = cartMoney(cartTotal());
  if (!cart.length) {
    body.innerHTML = `<p class="cart-empty">Your cart is empty.<br><a href="shop.html">Browse products &rarr;</a></p>`;
    return;
  }
  body.innerHTML = cart.map((c) => `
    <div class="cart-item">
      <div class="cart-item-info">
        <strong>${c.name}</strong>
        <span>${c.vendor ? c.vendor + " &bull; " : ""}${cartMoney(c.price)} each</span>
      </div>
      <div class="cart-item-side">
        <div class="qty-ctrl">
          <button type="button" data-dec="${c.name}">&minus;</button>
          <span>${c.qty}</span>
          <button type="button" data-inc="${c.name}">+</button>
        </div>
        <span class="cart-item-total">${cartMoney(c.price * c.qty)}</span>
        <button type="button" class="cart-item-remove" data-remove="${c.name}" aria-label="Remove ${c.name}">&times;</button>
      </div>
    </div>`).join("");
}

function openCartDrawer() {
  ensureCartDrawer();
  renderCartDrawer();
  document.body.classList.add("cart-open");
  document.getElementById("cartDrawer").setAttribute("aria-hidden", "false");
}
function closeCartDrawer() {
  document.body.classList.remove("cart-open");
  const drawer = document.getElementById("cartDrawer");
  if (drawer) drawer.setAttribute("aria-hidden", "true");
}

document.addEventListener("DOMContentLoaded", () => {
  syncCartBadge();
  document.addEventListener("click", (e) => {
    if (e.target.closest(".cart-btn")) {
      e.preventDefault();
      openCartDrawer();
    }
  });
});
