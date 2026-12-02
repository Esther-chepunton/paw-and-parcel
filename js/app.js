const CART_KEY = "paw-parcel-cart";
const PROMO_KEY = "paw-parcel-promo";

const PAW_SVG = `
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="7" cy="8" r="2.1" />
    <circle cx="12" cy="6" r="2.1" />
    <circle cx="17" cy="8" r="2.1" />
    <circle cx="9.2" cy="12.2" r="1.7" />
    <path d="M12 13.2c-3 0-6.2 1.7-6.2 4.1 0 1.9 2.1 3.7 6.2 3.7s6.2-1.8 6.2-3.7c0-2.4-3.2-4.1-6.2-4.1z" />
  </svg>`;

/* ---------- Storage helpers ---------- */

function storageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: the cart simply won't persist */
  }
}

/* ---------- Cart ---------- */

function readCart() {
  try {
    return JSON.parse(storageGet(CART_KEY)) || [];
  } catch {
    return [];
  }
}

function writeCart(items) {
  storageSet(CART_KEY, JSON.stringify(items));
  renderCartCount();
}

function cartCount() {
  return readCart().reduce((sum, item) => sum + item.qty, 0);
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/*
 * Adding to the cart: the product image flies into the cart icon (so the
 * shopper sees where it went), then the drawer slides in to confirm what was
 * added without leaving the page. On the cart page itself the list re-renders.
 */
function addToCart(productId, qty = 1, sourceImg = null) {
  const product = getProductById(productId);
  if (!product) return;
  const cart = readCart();
  const existing = cart.find((item) => item.id === productId);
  if (existing) existing.qty += qty;
  else cart.push({ id: productId, qty });
  storageSet(CART_KEY, JSON.stringify(cart));

  const onCartPage = Boolean(document.querySelector("[data-cart-page]"));
  const fromModal = Boolean(sourceImg?.closest("[data-modal]"));

  flyToCart(sourceImg).then(() => {
    renderCartCount();
    bumpCartIcon();
    if (onCartPage) {
      renderCartPage();
      toast(`${product.name} added to your parcel`);
      return;
    }
    if (fromModal) closeModal({ restoreFocus: false });
    openDrawer(productId);
  });
}

function flyToCart(img) {
  const icon = document.querySelector(".icon-btn[href='cart.html']");
  if (!img || !icon || reducedMotion()) return Promise.resolve();
  const from = img.getBoundingClientRect();
  const to = icon.getBoundingClientRect();
  if (!from.width || from.bottom < 0 || from.top > window.innerHeight) return Promise.resolve();

  const size = Math.min(140, from.width, from.height);
  const startX = from.left + from.width / 2 - size / 2;
  const startY = from.top + from.height / 2 - size / 2;
  const dx = to.left + to.width / 2 - (startX + size / 2);
  const dy = to.top + to.height / 2 - (startY + size / 2);

  const ghost = document.createElement("img");
  ghost.src = img.currentSrc || img.src;
  ghost.alt = "";
  ghost.className = `fly-ghost${img.classList.contains("is-cutout") || img.closest(".is-cutout") ? " is-cutout" : ""}`;
  Object.assign(ghost.style, { left: `${startX}px`, top: `${startY}px`, width: `${size}px`, height: `${size}px` });
  document.body.appendChild(ghost);

  // A lifted midpoint gives the path a gentle arc instead of a straight slide.
  const lift = Math.min(120, Math.abs(dy) * 0.4 + 60);
  const animation = ghost.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) scale(0.55)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.12)`, opacity: 0.6 },
    ],
    { duration: 720, easing: "cubic-bezier(0.45, 0, 0.25, 1)" }
  );
  return animation.finished.catch(() => {}).then(() => ghost.remove());
}

/* ---------- Cart drawer ---------- */

let drawerReturnFocus = null;

function ensureDrawer() {
  let drawer = document.querySelector("[data-drawer]");
  if (drawer) return drawer;
  document.body.insertAdjacentHTML(
    "beforeend",
    `
    <div class="drawer-overlay" data-drawer-overlay hidden></div>
    <aside class="drawer" data-drawer role="dialog" aria-modal="true" aria-labelledby="drawer-title" hidden>
      <div class="drawer-head">
        <div>
          <h2 id="drawer-title">Your parcel</h2>
          <p class="muted" data-drawer-status aria-live="polite"></p>
        </div>
        <button class="modal-close" type="button" data-drawer-close aria-label="Close cart">×</button>
      </div>
      <div class="delivery-progress drawer-progress" data-delivery-progress hidden>
        <p data-progress-text></p>
        <div class="progress-track" data-progress-bar><span></span></div>
      </div>
      <div class="drawer-lines" data-drawer-lines></div>
      <div class="drawer-foot">
        <div class="summary-row total"><span>Subtotal</span><strong data-drawer-subtotal>KSh 0</strong></div>
        <p class="muted drawer-note">Delivery and promo codes are worked out at checkout.</p>
        <div class="drawer-actions">
          <a class="btn btn-ghost" href="cart.html">View cart</a>
          <a class="btn" href="checkout.html" data-drawer-checkout>Checkout</a>
        </div>
        <button class="linkish drawer-continue" type="button" data-drawer-close>Keep shopping</button>
      </div>
    </aside>`
  );
  return document.querySelector("[data-drawer]");
}

function renderDrawer(highlightId = null) {
  const drawer = document.querySelector("[data-drawer]");
  if (!drawer) return;
  const lines = cartLines();
  const list = drawer.querySelector("[data-drawer-lines]");
  list.innerHTML = lines.length
    ? lines
        .map(
          (line) => `
        <article class="drawer-line ${line.id === highlightId ? "is-new" : ""}">
          <a href="product.html?id=${line.id}" class="cart-thumb ${line.cutout ? "is-cutout" : ""}" tabindex="-1" aria-hidden="true"><img src="${line.image}" alt="" /></a>
          <div>
            <h3><a href="product.html?id=${line.id}">${line.name}</a></h3>
            <p class="muted">${line.size}</p>
            <div class="cart-controls">
              <div class="qty" role="group" aria-label="Quantity for ${line.name}">
                <button type="button" data-qty="${line.id}" data-delta="-1" aria-label="Decrease">−</button>
                <span>${line.qty}</span>
                <button type="button" data-qty="${line.id}" data-delta="1" aria-label="Increase">+</button>
              </div>
              <button class="linkish" type="button" data-remove="${line.id}">Remove</button>
            </div>
          </div>
          <strong class="cart-line-total">${formatPrice(line.lineTotal)}</strong>
        </article>`
        )
        .join("")
    : `<div class="empty drawer-empty">
        <span class="empty-paw">${PAW_SVG}</span>
        <h3>Your parcel is empty.</h3>
        <button class="btn btn-ghost" type="button" data-drawer-close>Keep shopping</button>
      </div>`;
  const money = totals();
  drawer.querySelector("[data-drawer-subtotal]").textContent = formatPrice(money.subtotal);
  drawer.querySelector(".drawer-foot").hidden = !lines.length;
  renderDeliveryProgress(money.subtotal - money.discount);
}

function openDrawer(highlightId = null) {
  const drawer = ensureDrawer();
  const overlay = document.querySelector("[data-drawer-overlay]");
  const product = highlightId ? getProductById(highlightId) : null;
  drawer.querySelector("[data-drawer-status]").textContent = product ? `Added: ${product.name}` : "";
  renderDrawer(highlightId);
  if (drawer.classList.contains("is-open")) {
    drawer.querySelector(".is-new")?.scrollIntoView({ block: "nearest" });
    return;
  }
  if (!drawerReturnFocus) {
    const active = document.activeElement;
    drawerReturnFocus = active && active !== document.body ? active : lastFocus;
  }
  drawer.hidden = false;
  overlay.hidden = false;
  void drawer.offsetWidth;
  drawer.classList.add("is-open");
  overlay.classList.add("is-open");
  document.body.classList.add("has-modal");
  drawer.querySelector("[data-drawer-close]").focus({ preventScroll: true });
  drawer.querySelector(".is-new")?.scrollIntoView({ block: "nearest" });
}

function closeDrawer() {
  const drawer = document.querySelector("[data-drawer]");
  const overlay = document.querySelector("[data-drawer-overlay]");
  if (!drawer || !drawer.classList.contains("is-open")) return;
  drawer.classList.remove("is-open");
  overlay.classList.remove("is-open");
  document.body.classList.remove("has-modal");
  const hide = () => {
    if (drawer.classList.contains("is-open")) return;
    drawer.hidden = true;
    overlay.hidden = true;
  };
  if (reducedMotion()) hide();
  else window.setTimeout(hide, 380);
  const target = drawerReturnFocus;
  drawerReturnFocus = null;
  if (target && document.contains(target)) target.focus({ preventScroll: true });
}

function setQty(productId, qty) {
  const next = Math.max(0, qty);
  const cart = readCart()
    .map((item) => (item.id === productId ? { ...item, qty: next } : item))
    .filter((item) => item.qty > 0);
  writeCart(cart);
}

function cartLines() {
  return readCart()
    .map((item) => {
      const product = getProductById(item.id);
      if (!product) return null;
      return { ...product, qty: item.qty, lineTotal: product.price * item.qty };
    })
    .filter(Boolean);
}

function getPromo() {
  return storageGet(PROMO_KEY) === "PAW10";
}

function totals(method = "delivery") {
  const subtotal = cartLines().reduce((sum, line) => sum + line.lineTotal, 0);
  const discount = getPromo() ? Math.round(subtotal * 0.1) : 0;
  const afterDiscount = subtotal - discount;
  let delivery = 0;
  if (subtotal > 0 && method !== "pickup" && afterDiscount < FREE_DELIVERY_AT) delivery = DELIVERY_FEE;
  return { subtotal, discount, delivery, total: afterDiscount + delivery };
}

function renderCartCount() {
  const count = cartCount();
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = String(count);
    el.classList.toggle("is-on", count > 0);
  });
  document.querySelectorAll(".icon-btn[href='cart.html']").forEach((el) => {
    el.setAttribute("aria-label", `Open cart, ${count} ${count === 1 ? "item" : "items"}`);
  });
}

function bumpCartIcon() {
  document.querySelectorAll(".icon-btn[href='cart.html']").forEach((el) => {
    el.classList.remove("is-bumped");
    void el.offsetWidth;
    el.classList.add("is-bumped");
  });
}

function toast(message) {
  const el = document.querySelector("[data-toast]");
  if (!el) return;
  el.innerHTML = `<span class="toast-paw">${PAW_SVG}</span><span>${message}</span>`;
  el.classList.add("is-on");
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => el.classList.remove("is-on"), 2600);
}

function refreshMotion() {
  window.Motion?.refresh?.();
}

/* ---------- Product card ---------- */

function productCard(product, options = {}) {
  const badgeLabel = options.badge || product.badge;
  const badge = badgeLabel ? `<span class="badge">${badgeLabel}</span>` : "";
  const url = `product.html?id=${product.id}`;
  return `
    <article class="product-card">
      <div class="thumb">
        <a href="${url}" tabindex="-1" aria-hidden="true">
          <img src="${product.image}" alt="" loading="lazy" class="${product.cutout ? "is-cutout" : ""}" />
        </a>
        <span class="product-paw" aria-hidden="true">${PAW_SVG}</span>
        <button class="quick-view" type="button" data-open-product="${product.id}">Quick view</button>
      </div>
      <div class="product-body">
        ${badge}
        <h3><a href="${url}">${product.name}</a></h3>
        <p class="product-meta">${product.rating} ★ · ${product.reviews} reviews</p>
        <div class="price-row">
          <span class="price">${formatPrice(product.price)}</span>
          <button class="btn btn-sm" type="button" data-add="${product.id}" aria-label="Add ${product.name} to cart">Add</button>
        </div>
      </div>
    </article>
  `;
}

function renderFeatured() {
  const grid = document.querySelector("[data-featured-grid]");
  if (!grid) return;
  grid.innerHTML = WEEK_PICKS.map((id) => productCard(getProductById(id), { badge: "Best seller" })).join("");
  refreshMotion();
}

/* ---------- Shop ---------- */

function renderShop() {
  const grid = document.querySelector("[data-product-grid]");
  if (!grid) return;

  const chips = document.querySelector("[data-category-chips]");
  const search = document.querySelector("[data-search]");
  const sort = document.querySelector("[data-sort]");
  const pet = document.querySelector("[data-pet]");
  const count = document.querySelector("[data-result-count]");
  const params = new URLSearchParams(window.location.search);
  const state = {
    category: CATEGORIES.some((c) => c.id === params.get("category")) ? params.get("category") : "all",
    pet: ["dog", "cat"].includes(params.get("pet")) ? params.get("pet") : "all",
    q: params.get("q") || "",
    sort: params.get("sort") || "featured",
  };

  pet.value = state.pet;
  search.value = state.q;
  sort.value = [...sort.options].some((o) => o.value === state.sort) ? state.sort : "featured";

  chips.innerHTML = CATEGORIES.map(
    (category) =>
      `<button type="button" class="chip ${category.id === state.category ? "is-active" : ""}" data-filter="${category.id}" aria-pressed="${category.id === state.category}">${category.label}</button>`
  ).join("");

  const syncUrl = () => {
    const next = new URLSearchParams();
    if (state.category !== "all") next.set("category", state.category);
    if (state.pet !== "all") next.set("pet", state.pet);
    if (search.value.trim()) next.set("q", search.value.trim());
    if (sort.value !== "featured") next.set("sort", sort.value);
    const qs = next.toString();
    history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  };

  const paint = () => {
    const q = search.value.trim().toLowerCase();
    const list = PRODUCTS.filter((product) => {
      const categoryOk = state.category === "all" || product.category === state.category;
      const petOk = state.pet === "all" || product.pet === state.pet || product.pet === "all";
      const queryOk = !q || product.name.toLowerCase().includes(q) || product.description.toLowerCase().includes(q);
      return categoryOk && petOk && queryOk;
    });

    if (sort.value === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort.value === "price-desc") list.sort((a, b) => b.price - a.price);
    if (sort.value === "rating") list.sort((a, b) => b.rating - a.rating);
    if (sort.value === "name") list.sort((a, b) => a.name.localeCompare(b.name));

    count.textContent = `${list.length} ${list.length === 1 ? "good" : "goods"} on the shelf`;
    const next = list.length ? list.map(cardFor) : [emptyEl];
    syncUrl();

    if (firstPaint) {
      firstPaint = false;
      grid.replaceChildren(...next);
      refreshMotion();
      return;
    }
    flipGrid(grid, next);
  };

  /* Each card element is built once and reused, so a filter change can move
     the same element rather than destroying and recreating it. */
  const cardEls = new Map();
  const toElement = (html) => {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  };
  const cardFor = (product) => {
    if (!cardEls.has(product.id)) cardEls.set(product.id, toElement(productCard(product)));
    return cardEls.get(product.id);
  };
  const emptyEl = toElement(`
    <div class="empty">
      <span class="empty-paw motion-float">${PAW_SVG}</span>
      <h3>Nothing matches that.</h3>
      <p>Try another aisle or clear the search.</p>
      <button class="btn btn-ghost" type="button" data-clear-filters>Clear filters</button>
    </div>`);
  let firstPaint = true;

  chips.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    state.category = button.dataset.filter;
    chips.querySelectorAll(".chip").forEach((chip) => {
      chip.classList.toggle("is-active", chip === button);
      chip.setAttribute("aria-pressed", String(chip === button));
    });
    paint();
  });

  grid.addEventListener("click", (event) => {
    if (!event.target.closest("[data-clear-filters]")) return;
    state.category = "all";
    state.pet = "all";
    pet.value = "all";
    search.value = "";
    sort.value = "featured";
    chips.querySelectorAll(".chip").forEach((chip) => {
      const on = chip.dataset.filter === "all";
      chip.classList.toggle("is-active", on);
      chip.setAttribute("aria-pressed", String(on));
    });
    paint();
  });

  pet.addEventListener("change", () => {
    state.pet = pet.value;
    paint();
  });
  let searchTimer;
  search.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(paint, 120);
  });
  sort.addEventListener("change", paint);
  paint();
}

/*
 * FLIP: measure where every card is (First), move the DOM to its new order
 * (Last), then Invert each card back to where it was and Play it home.
 * Cards that stay slide, cards that leave fade out in place, new cards fade in,
 * so the shopper can see what the filter removed and what stayed.
 */
function flipGrid(grid, next) {
  // Once the shopper starts filtering, the grid's scroll-reveal hands over to FLIP.
  grid.classList.add("is-flip");
  const current = [...grid.children];
  const nextSet = new Set(next);
  const gridRect = grid.getBoundingClientRect();
  const first = new Map(current.map((el) => [el, el.getBoundingClientRect()]));

  // Stop anything mid-flight so a rapid second click starts from where cards are now.
  current.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));

  if (reducedMotion()) {
    grid.replaceChildren(...next);
    next.forEach((el) => el.classList.add("is-in"));
    return;
  }

  const exiting = current.filter((el) => !nextSet.has(el));
  exiting.forEach((el) => {
    const r = first.get(el);
    el.dataset.exiting = "true";
    Object.assign(el.style, {
      position: "absolute",
      left: `${r.left - gridRect.left}px`,
      top: `${r.top - gridRect.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      margin: "0",
      pointerEvents: "none",
      zIndex: "0",
    });
  });

  next.forEach((el) => {
    if (el.dataset.exiting) {
      delete el.dataset.exiting;
      el.removeAttribute("style");
    }
    el.classList.add("is-in");
    grid.appendChild(el);
  });
  exiting.forEach((el) => grid.appendChild(el));

  let entering = 0;
  next.forEach((el) => {
    const before = first.get(el);
    const after = el.getBoundingClientRect();
    const wasVisible = before && !exiting.includes(el) && current.includes(el);
    if (wasVisible) {
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 460, easing: EASE });
      }
    } else {
      el.animate(
        [
          { opacity: 0, transform: "scale(0.94)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 340, delay: 140 + Math.min(entering, 8) * 30, easing: EASE, fill: "backwards" }
      );
      entering += 1;
    }
  });

  exiting.forEach((el) => {
    const out = el.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "scale(0.94)" },
      ],
      { duration: 200, easing: "ease-in", fill: "forwards" }
    );
    out.onfinish = () => {
      if (!el.dataset.exiting) return;
      delete el.dataset.exiting;
      el.remove();
      el.removeAttribute("style");
      out.cancel();
    };
  });
}

/* ---------- Product detail ---------- */

function stars(value) {
  const full = Math.round(value);
  return `<span class="stars" aria-label="${value} out of 5 stars">${"★".repeat(full)}<span class="stars-off">${"★".repeat(5 - full)}</span></span>`;
}

function ratingBreakdown(rating) {
  const five = Math.min(92, Math.max(40, Math.round(40 + (rating - 4) * 52)));
  const four = Math.round((100 - five) * 0.68);
  const three = Math.round((100 - five - four) * 0.6);
  const two = Math.round((100 - five - four - three) * 0.6);
  const one = 100 - five - four - three - two;
  return [five, four, three, two, one];
}

function renderProductPage() {
  const root = document.querySelector("[data-product-page]");
  if (!root) return;
  const id = new URLSearchParams(window.location.search).get("id");
  const product = getProductById(id);

  if (!product) {
    root.innerHTML = `
      <div class="empty empty-lg">
        <span class="empty-paw motion-float">${PAW_SVG}</span>
        <h1>That product wandered off.</h1>
        <p>It may have sold out or moved aisles.</p>
        <a class="btn" href="shop.html">Back to the shop</a>
      </div>`;
    return;
  }

  document.title = `${product.name} — Paw & Parcel`;
  const info = CATEGORY_INFO[product.category];
  const petLabel = product.pet === "all" ? "Dogs & cats" : product.pet === "dog" ? "Dogs" : "Cats";
  const bars = ratingBreakdown(product.rating);
  let qty = 1;

  root.innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="index.html">Home</a><span aria-hidden="true">/</span>
      <a href="shop.html">Shop</a><span aria-hidden="true">/</span>
      <a href="shop.html?category=${product.category}">${categoryLabel(product.category)}</a><span aria-hidden="true">/</span>
      <span aria-current="page">${product.name}</span>
    </nav>

    <section class="pdp">
      <div class="pdp-media motion-reveal ${product.cutout ? "is-cutout" : ""}">
        <img src="${product.image}" alt="${product.name}" class="${product.cutout ? "motion-float" : ""}" />
        <span class="hero-deco motion-float-alt" aria-hidden="true">${PAW_SVG}</span>
        ${product.badge ? `<span class="badge pdp-badge">${product.badge}</span>` : ""}
      </div>

      <div class="pdp-info">
        <p class="eyebrow">${categoryLabel(product.category)} · ${petLabel}</p>
        <h1 data-split>${product.name}</h1>
        <a class="pdp-rating" href="#reviews">${stars(product.rating)} <span>${product.rating} · ${product.reviews} reviews</span></a>
        <p class="pdp-price">${formatPrice(product.price)}</p>
        <p class="lede">${product.description}</p>
        <dl class="pdp-specs">
          <div><dt>Size</dt><dd>${product.size}</dd></div>
          <div><dt>For</dt><dd>${petLabel}</dd></div>
          <div><dt>Stock</dt><dd><span class="dot-ok" aria-hidden="true"></span>In stock in Westlands</dd></div>
        </dl>
        <div class="pdp-buy">
          <div class="qty qty-lg" role="group" aria-label="Quantity">
            <button type="button" data-pdp-qty="-1" aria-label="Decrease quantity">−</button>
            <span data-pdp-qty-value aria-live="polite">1</span>
            <button type="button" data-pdp-qty="1" aria-label="Increase quantity">+</button>
          </div>
          <button class="btn btn-grow" type="button" data-pdp-add>Add to parcel · <span data-pdp-line>${formatPrice(product.price)}</span></button>
        </div>
        <ul class="perks">
          <li><i class="hgi-stroke hgi-delivery-truck-01" aria-hidden="true"></i>Free Nairobi delivery over ${formatPrice(FREE_DELIVERY_AT)}</li>
          <li><i class="hgi-stroke hgi-store-01" aria-hidden="true"></i>Pick up in Westlands, often the same day</li>
          <li><i class="hgi-stroke hgi-shield-01" aria-hidden="true"></i>Swap it within 14 days if it is not a fit</li>
        </ul>
        <div class="accordion">
          <details open>
            <summary>Details</summary>
            <div class="accordion-body"><ul>${info.details.map((d) => `<li>${d}</li>`).join("")}</ul></div>
          </details>
          <details>
            <summary>Care &amp; use</summary>
            <div class="accordion-body"><p>${info.care}</p></div>
          </details>
          <details>
            <summary>Delivery &amp; returns</summary>
            <div class="accordion-body"><p>Orders placed before 2pm leave the same afternoon within Nairobi. Unopened items can be swapped within 14 days, in store or by parcel.</p></div>
          </details>
        </div>
      </div>
    </section>

    <section class="section reviews" id="reviews">
      <div class="section-head motion-reveal"><h2>What owners say</h2></div>
      <div class="reviews-layout">
        <div class="rating-card motion-reveal">
          <p class="rating-big">${product.rating}</p>
          ${stars(product.rating)}
          <p class="muted">Based on ${product.reviews} reviews</p>
          <div class="rating-bars">
            ${bars
              .map(
                (pct, i) => `
              <div class="rating-bar">
                <span>${5 - i} ★</span>
                <span class="bar"><span style="--p:${pct / 100}"></span></span>
                <span class="muted">${pct}%</span>
              </div>`
              )
              .join("")}
          </div>
        </div>
        <div class="review-list motion-stagger">
          ${SAMPLE_REVIEWS.map(
            (r) => `
            <article class="review">
              <div class="review-head">
                <span class="avatar" aria-hidden="true">${r.name.charAt(0)}</span>
                <div><strong>${r.name}</strong><p class="muted">Verified buyer</p></div>
                ${stars(r.stars)}
              </div>
              <p>${r.text}</p>
            </article>`
          ).join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-head motion-reveal">
        <h2>Pairs well with</h2>
        <a href="shop.html?category=${product.category}">More ${categoryLabel(product.category).toLowerCase()} →</a>
      </div>
      <div class="product-grid motion-stagger" data-related></div>
    </section>
  `;

  const sameAisle = PRODUCTS.filter((p) => p.id !== product.id && p.category === product.category);
  const others = PRODUCTS.filter((p) => p.id !== product.id && p.category !== product.category && (p.pet === product.pet || p.pet === "all"));
  root.querySelector("[data-related]").innerHTML = [...sameAisle, ...others]
    .slice(0, 4)
    .map((p) => productCard(p))
    .join("");

  const qtyValue = root.querySelector("[data-pdp-qty-value]");
  const line = root.querySelector("[data-pdp-line]");
  root.addEventListener("click", (event) => {
    const step = event.target.closest("[data-pdp-qty]");
    if (step) {
      qty = Math.min(20, Math.max(1, qty + Number(step.dataset.pdpQty)));
      qtyValue.textContent = String(qty);
      line.textContent = formatPrice(product.price * qty);
    }
    if (event.target.closest("[data-pdp-add]")) addToCart(product.id, qty, root.querySelector(".pdp-media img"));
  });

  window.Motion?.splitHeadlines?.();
  refreshMotion();
}

/* ---------- Quick view modal ---------- */

let lastFocus = null;

function openModal(productId) {
  const product = getProductById(productId);
  const modal = document.querySelector("[data-modal]");
  if (!product || !modal) return;
  lastFocus = document.activeElement;
  modal.hidden = false;
  modal.classList.add("is-open");
  document.body.classList.add("has-modal");
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="product-title">
      <div class="modal-media ${product.cutout ? "is-cutout" : ""}"><img src="${product.image}" alt="${product.name}" /></div>
      <div class="modal-body">
        <button class="modal-close" type="button" data-close-modal aria-label="Close">×</button>
        <p class="eyebrow">${categoryLabel(product.category)}</p>
        <h2 id="product-title">${product.name}</h2>
        <p class="muted">${stars(product.rating)} ${product.rating} from ${product.reviews} reviews</p>
        <p>${product.description}</p>
        <p class="price">${formatPrice(product.price)}</p>
        <div class="hero-actions">
          <button class="btn" type="button" data-add="${product.id}">Add to parcel</button>
          <a class="btn btn-ghost" href="product.html?id=${product.id}">Full details</a>
        </div>
      </div>
    </div>
  `;
  modal.querySelector("[data-close-modal]").focus();
}

function closeModal({ restoreFocus = true } = {}) {
  const modal = document.querySelector("[data-modal]");
  if (!modal || modal.hidden) return;
  modal.classList.remove("is-open");
  modal.hidden = true;
  modal.innerHTML = "";
  document.body.classList.remove("has-modal");
  if (restoreFocus) lastFocus?.focus?.();
}

/* ---------- Cart page ---------- */

function renderDeliveryProgress(subtotalAfterDiscount) {
  const pct = Math.min(1, subtotalAfterDiscount / FREE_DELIVERY_AT);
  const left = FREE_DELIVERY_AT - subtotalAfterDiscount;
  document.querySelectorAll("[data-delivery-progress]").forEach((el) => {
    el.hidden = subtotalAfterDiscount === 0;
    el.querySelector("[data-progress-text]").innerHTML =
      left > 0
        ? `You are <strong>${formatPrice(left)}</strong> away from free Nairobi delivery.`
        : `<strong>Free delivery unlocked.</strong> Your parcel ships on us.`;
    el.querySelector("[data-progress-bar]").style.setProperty("--p", pct.toFixed(3));
    el.classList.toggle("is-complete", left <= 0);
  });
}

function renderCartPage() {
  const page = document.querySelector("[data-cart-page]");
  if (!page) return;
  const itemsEl = document.querySelector("[data-cart-items]");
  const lines = cartLines();

  if (!lines.length) {
    itemsEl.innerHTML = `
      <div class="empty">
        <span class="empty-paw motion-float">${PAW_SVG}</span>
        <h3>Your parcel is empty.</h3>
        <p>The shelf is still full.</p>
        <a class="btn" href="shop.html">Go shopping</a>
      </div>
    `;
  } else {
    itemsEl.innerHTML = lines
      .map(
        (line) => `
        <article class="cart-item">
          <a href="product.html?id=${line.id}" class="cart-thumb ${line.cutout ? "is-cutout" : ""}" tabindex="-1" aria-hidden="true"><img src="${line.image}" alt="" /></a>
          <div>
            <h3><a href="product.html?id=${line.id}">${line.name}</a></h3>
            <p class="muted">${line.size} · ${formatPrice(line.price)} each</p>
            <div class="cart-controls">
              <div class="qty" role="group" aria-label="Quantity for ${line.name}">
                <button type="button" data-qty="${line.id}" data-delta="-1" aria-label="Decrease">−</button>
                <span>${line.qty}</span>
                <button type="button" data-qty="${line.id}" data-delta="1" aria-label="Increase">+</button>
              </div>
              <button class="linkish" type="button" data-remove="${line.id}">Remove</button>
            </div>
          </div>
          <strong class="cart-line-total">${formatPrice(line.lineTotal)}</strong>
        </article>
      `
      )
      .join("");
  }

  const money = totals();
  renderDeliveryProgress(money.subtotal - money.discount);
  document.querySelector("[data-subtotal]").textContent = formatPrice(money.subtotal);
  document.querySelector("[data-discount]").textContent = money.discount ? `−${formatPrice(money.discount)}` : formatPrice(0);
  document.querySelector("[data-delivery]").textContent = !lines.length ? "—" : money.delivery ? formatPrice(money.delivery) : "Free";
  document.querySelector("[data-total]").textContent = formatPrice(money.total);
  const checkoutLink = document.querySelector("[data-checkout-link]");
  checkoutLink.classList.toggle("is-disabled", !lines.length);
  checkoutLink.setAttribute("aria-disabled", String(!lines.length));
  const promoState = document.querySelector("[data-promo-state]");
  if (promoState) promoState.textContent = getPromo() ? "PAW10 is applied: 10% off." : "";

  const recs = document.querySelector("[data-cart-recs]");
  if (recs && !recs.dataset.filled) {
    const inCart = new Set(lines.map((l) => l.id));
    recs.innerHTML = [...PRODUCTS]
      .filter((p) => !inCart.has(p.id))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4)
      .map((p) => productCard(p))
      .join("");
    recs.dataset.filled = "true";
    refreshMotion();
  }
}

/* ---------- Form validation (shared) ---------- */

const VALIDATORS = {
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "Enter an email address like name@example.com."),
  phone: (v) => (/^(?:\+?254|0)?[71]\d{8}$/.test(v.replace(/[\s-]/g, "")) ? "" : "Enter a Kenyan mobile number, for example 0712 345 678."),
  card: (v) => (v.replace(/\s/g, "").length === 16 ? "" : "Enter the 16-digit card number."),
  expiry: (v) => {
    const m = /^(\d{2})\/(\d{2})$/.exec(v);
    if (!m) return "Enter the expiry as MM/YY.";
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    if (month < 1 || month > 12) return "That month does not exist.";
    const now = new Date();
    if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) return "This card has expired.";
    return "";
  },
  cvc: (v) => (/^\d{3,4}$/.test(v) ? "" : "Enter the 3 or 4 digit security code."),
  message: (v) => (v.trim().length >= 10 ? "" : "Tell us a little more, at least 10 characters."),
};

function isFieldActive(input) {
  return !input.disabled && !input.closest("[hidden]");
}

function validateField(input) {
  if (!isFieldActive(input)) return "";
  const value = input.value.trim();
  const label = input.dataset.label || input.labels?.[0]?.textContent.replace("*", "").trim() || "This field";
  let message = "";
  if (input.required && !value) message = `Enter your ${label.toLowerCase()}.`;
  else if (value && VALIDATORS[input.dataset.validate]) message = VALIDATORS[input.dataset.validate](value);
  showFieldError(input, message);
  return message;
}

function showFieldError(input, message) {
  const field = input.closest(".field");
  const errorEl = field?.querySelector(".field-error");
  input.setAttribute("aria-invalid", message ? "true" : "false");
  field?.classList.toggle("has-error", Boolean(message));
  if (errorEl) {
    errorEl.textContent = message;
    if (!errorEl.id) errorEl.id = `${input.id}-error`;
    input.setAttribute("aria-describedby", errorEl.id);
  }
}

function setupValidation(form, onValid) {
  const inputs = () => [...form.querySelectorAll("input[required], select[required], textarea[required], [data-validate]")];
  const summary = form.querySelector("[data-error-summary]");

  form.addEventListener(
    "blur",
    (event) => {
      if (event.target.matches("input, select, textarea")) validateField(event.target);
    },
    true
  );
  form.addEventListener("input", (event) => {
    if (event.target.getAttribute("aria-invalid") === "true") validateField(event.target);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const errors = inputs()
      .map((input) => ({ input, message: validateField(input) }))
      .filter((e) => e.message);

    if (errors.length) {
      if (summary) {
        summary.hidden = false;
        summary.querySelector("ul").innerHTML = errors
          .map((e) => `<li><a href="#${e.input.id}">${e.message}</a></li>`)
          .join("");
        summary.focus();
      } else {
        errors[0].input.focus();
      }
      return;
    }
    if (summary) summary.hidden = true;
    onValid(new FormData(form));
  });

  summary?.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    event.preventDefault();
    form.querySelector(link.getAttribute("href"))?.focus();
  });
}

/* ---------- Checkout ---------- */

function checkoutMethod() {
  return document.querySelector("input[name='method']:checked")?.value || "delivery";
}

function renderCheckout() {
  const page = document.querySelector("[data-checkout-page]");
  if (!page) return;
  const lines = cartLines();
  if (!lines.length) {
    page.innerHTML = `
      <div class="empty">
        <span class="empty-paw motion-float">${PAW_SVG}</span>
        <h3>Nothing to check out yet.</h3>
        <p>Add something to your parcel first.</p>
        <a class="btn" href="shop.html">Shop first</a>
      </div>`;
    return;
  }
  document.querySelector("[data-checkout-items]").innerHTML = lines
    .map(
      (line) => `
      <div class="mini-line">
        <span class="mini-thumb ${line.cutout ? "is-cutout" : ""}"><img src="${line.image}" alt="" /><b>${line.qty}</b></span>
        <span>${line.name}<small class="muted">${line.size}</small></span>
        <strong>${formatPrice(line.lineTotal)}</strong>
      </div>`
    )
    .join("");
  paintCheckoutTotals();
}

function paintCheckoutTotals() {
  const money = totals(checkoutMethod());
  const set = (sel, text) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = text;
  };
  set("[data-subtotal]", formatPrice(money.subtotal));
  set("[data-discount]", money.discount ? `−${formatPrice(money.discount)}` : formatPrice(0));
  set("[data-delivery]", money.delivery ? formatPrice(money.delivery) : "Free");
  set("[data-total]", formatPrice(money.total));
  set("[data-pay-total]", formatPrice(money.total));
}

function bindCheckout() {
  const form = document.querySelector("[data-checkout-form]");
  if (!form) return;

  const syncPanels = () => {
    const method = checkoutMethod();
    const payment = form.querySelector("input[name='payment']:checked")?.value;
    form.querySelector("[data-address-block]").hidden = method !== "delivery";
    form.querySelector("[data-pickup-note]").hidden = method !== "pickup";
    form.querySelectorAll("[data-pay]").forEach((panel) => {
      panel.hidden = panel.dataset.pay !== payment;
    });
    const payOnPickup = form.querySelector("input[name='payment'][value='on-pickup']");
    payOnPickup.disabled = method !== "pickup";
    payOnPickup.closest(".choice").classList.toggle("is-disabled", method !== "pickup");
    if (payOnPickup.disabled && payOnPickup.checked) {
      form.querySelector("input[name='payment'][value='mpesa']").checked = true;
      syncPanels();
      return;
    }
    paintCheckoutTotals();
  };

  form.addEventListener("change", (event) => {
    if (event.target.name === "method" || event.target.name === "payment") syncPanels();
  });

  const card = form.querySelector("#card");
  const expiry = form.querySelector("#expiry");
  card.addEventListener("input", () => {
    const digits = card.value.replace(/\D/g, "").slice(0, 16);
    card.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
  });
  expiry.addEventListener("input", () => {
    const digits = expiry.value.replace(/\D/g, "").slice(0, 4);
    expiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  });

  setupValidation(form, (data) => {
    const submit = form.querySelector("[type='submit']");
    submit.classList.add("is-loading");
    submit.disabled = true;
    const money = totals(checkoutMethod());
    const orderNo = `PP-${Math.floor(100000 + Math.random() * 900000)}`;

    const resetSubmit = () => {
      submit.classList.remove("is-loading");
      submit.disabled = false;
    };

    const pay =
      data.get("payment") === "mpesa"
        ? runMpesaPrompt({ phone: String(data.get("phone")), total: money.total, ref: orderNo })
        : new Promise((resolve) => window.setTimeout(resolve, 900));

    pay.then(() => {
      writeCart([]);
      storageSet(PROMO_KEY, null);
      document.querySelector("[data-checkout-page]").hidden = true;
      document.querySelector("[data-steps]")?.setAttribute("data-step", "3");
      const success = document.querySelector("[data-success]");
      success.querySelector("[data-order-no]").textContent = orderNo;
      success.querySelector("[data-order-total]").textContent = formatPrice(money.total);
      success.querySelector("[data-order-name]").textContent = String(data.get("name")).split(" ")[0];
      success.querySelector("[data-order-how]").textContent =
        data.get("method") === "pickup" ? "Ready for pickup in Westlands within 2 hours." : "Leaving our door this afternoon.";
      success.classList.add("is-on");
      success.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }).catch(() => {
      resetSubmit();
      toast("Payment cancelled. Your details are still filled in.");
      submit.focus();
    });
  });

  syncPanels();
}

/*
 * Simulated M-Pesa STK push. A real prompt makes the shopper wait while they
 * type their PIN on their phone, so the dialog shows each stage honestly:
 * sending → check your phone (with the prompt's expiry ticking) → received.
 * Demo timings are compressed to a few seconds.
 */
function runMpesaPrompt({ phone, total, ref }) {
  const root = document.querySelector("[data-mpesa]");
  if (!root) return Promise.resolve();

  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("254")) digits = `0${digits.slice(3)}`;
  if (digits.length === 9) digits = `0${digits}`;
  const masked = `${digits.slice(0, 4)} ••• ${digits.slice(-3)}`;

  const $ = (sel) => root.querySelector(sel);
  const title = $("[data-mpesa-title]");
  const text = $("[data-mpesa-text]");
  const count = $("[data-mpesa-count]");
  const ring = $("[data-mpesa-ring]");
  const cancelBtn = $("[data-mpesa-cancel]");
  const circumference = 2 * Math.PI * 19;
  const timers = [];
  let tick = null;

  $("[data-mpesa-amount]").textContent = formatPrice(total);
  $("[data-mpesa-ref]").textContent = ref;
  ring.style.strokeDasharray = String(circumference);
  ring.style.strokeDashoffset = "0";
  count.textContent = "1:00";

  const setState = (state, heading, body) => {
    root.dataset.state = state;
    title.textContent = heading;
    text.textContent = body;
  };

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      timers.forEach(window.clearTimeout);
      window.clearInterval(tick);
      cancelBtn.removeEventListener("click", onCancel);
      document.removeEventListener("keydown", onKey);
      root.hidden = true;
      document.body.classList.remove("has-modal");
    };
    const onCancel = () => {
      cleanup();
      reject(new Error("cancelled"));
    };
    const onKey = (event) => {
      if (event.key === "Escape") onCancel();
    };

    setState("sending", "Sending the payment prompt…", `Requesting ${formatPrice(total)} from ${masked}.`);
    root.hidden = false;
    document.body.classList.add("has-modal");
    cancelBtn.disabled = false;
    cancelBtn.addEventListener("click", onCancel);
    document.addEventListener("keydown", onKey);
    cancelBtn.focus();

    timers.push(
      window.setTimeout(() => {
        setState("waiting", "Check your phone", `Enter your M-Pesa PIN on the prompt sent to ${masked} to pay ${formatPrice(total)}.`);
        let left = 60;
        tick = window.setInterval(() => {
          left -= 1;
          count.textContent = `0:${String(left).padStart(2, "0")}`;
          ring.style.strokeDashoffset = String(circumference * (1 - left / 60));
        }, 1000);
      }, 1300)
    );

    timers.push(
      window.setTimeout(() => {
        window.clearInterval(tick);
        cancelBtn.disabled = true;
        setState("paid", "Payment received", `M-Pesa confirmed ${formatPrice(total)}. Packing your parcel…`);
      }, 5400)
    );

    timers.push(
      window.setTimeout(() => {
        cleanup();
        resolve();
      }, 6800)
    );
  });
}

/* ---------- Contact ---------- */

function bindContact() {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;
  setupValidation(form, (data) => {
    const done = document.querySelector("[data-contact-success]");
    done.querySelector("[data-contact-name]").textContent = String(data.get("name")).split(" ")[0];
    form.hidden = true;
    done.hidden = false;
    done.focus();
    form.reset();
  });
  document.querySelector("[data-contact-again]")?.addEventListener("click", () => {
    form.hidden = false;
    document.querySelector("[data-contact-success]").hidden = true;
    form.querySelector("input").focus();
  });
}

/* ---------- Opening hours (Nairobi time) ---------- */

const OPENING_HOURS = { 0: [11, 16], 1: null, 2: [10, 18], 3: [10, 18], 4: [10, 18], 5: [10, 18], 6: [10, 17] };

function nairobiNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, hour: Number(get("hour")) + Number(get("minute")) / 60 };
}

function renderOpenStatus() {
  const targets = document.querySelectorAll("[data-open-status]");
  const rows = document.querySelectorAll("[data-day]");
  if (!targets.length && !rows.length) return;
  const { day, hour } = nairobiNow();
  const today = OPENING_HOURS[day];
  const open = today && hour >= today[0] && hour < today[1];
  let text;
  if (open) text = `Open now · until ${today[1] > 12 ? today[1] - 12 : today[1]}pm`;
  else {
    let next = (day + 1) % 7;
    if (today && hour < today[0]) next = day;
    while (!OPENING_HOURS[next]) next = (next + 1) % 7;
    const name = next === day ? "today" : next === (day + 1) % 7 ? "tomorrow" : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][next];
    text = `Closed · opens ${name} at ${OPENING_HOURS[next][0]}am`;
  }
  targets.forEach((el) => {
    el.textContent = text;
    el.classList.toggle("is-open", Boolean(open));
  });
  rows.forEach((row) => {
    const days = row.dataset.day.split(",").map(Number);
    row.classList.toggle("is-today", days.includes(day));
  });
}

/* ---------- FAQ ---------- */

function bindFaq() {
  const list = document.querySelector("[data-faq-list]");
  if (!list) return;
  const search = document.querySelector("[data-faq-search]");
  const chips = document.querySelector("[data-faq-filters]");
  const empty = document.querySelector("[data-faq-empty]");
  let topic = "all";

  const paint = () => {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    list.querySelectorAll(".faq-item").forEach((item) => {
      const ok = (topic === "all" || item.dataset.topic === topic) && (!q || item.textContent.toLowerCase().includes(q));
      item.hidden = !ok;
      if (ok) shown += 1;
    });
    empty.hidden = shown > 0;
  };

  chips.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-topic]");
    if (!chip) return;
    topic = chip.dataset.topic;
    chips.querySelectorAll(".chip").forEach((c) => {
      c.classList.toggle("is-active", c === chip);
      c.setAttribute("aria-pressed", String(c === chip));
    });
    paint();
  });
  search.addEventListener("input", paint);
}

/* ---------- Global ---------- */

function bindGlobalClicks() {
  document.addEventListener("click", (event) => {
    const add = event.target.closest("[data-add]");
    if (add) {
      const img = add.closest(".product-card, .modal-card")?.querySelector("img");
      addToCart(add.dataset.add, 1, img);
    }

    const open = event.target.closest("[data-open-product]");
    if (open) openModal(open.dataset.openProduct);

    if (event.target.closest("[data-close-modal]") || event.target.matches("[data-modal]")) closeModal();

    if (event.target.closest("[data-drawer-close]") || event.target.matches("[data-drawer-overlay]")) closeDrawer();

    const qty = event.target.closest("[data-qty]");
    if (qty) {
      const line = cartLines().find((item) => item.id === qty.dataset.qty);
      if (line) {
        setQty(line.id, line.qty + Number(qty.dataset.delta));
        renderCartPage();
        renderDrawer();
      }
    }

    const remove = event.target.closest("[data-remove]");
    if (remove) {
      const item = remove.closest(".cart-item, .drawer-line");
      const finish = () => {
        setQty(remove.dataset.remove, 0);
        renderCartPage();
        renderDrawer();
      };
      if (item && !reducedMotion()) {
        item.classList.add("is-leaving");
        window.setTimeout(finish, 260);
      } else finish();
    }

    const disabled = event.target.closest(".is-disabled[aria-disabled='true']");
    if (disabled) event.preventDefault();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
      closeDrawer();
    }
    if (event.key === "Tab") {
      const card =
        document.querySelector("[data-modal].is-open .modal-card") ||
        document.querySelector("[data-drawer].is-open") ||
        document.querySelector("[data-mpesa]:not([hidden]) .mpesa-card");
      if (!card) return;
      const focusables = [...card.querySelectorAll("a, button")].filter((el) => el.offsetParent !== null && !el.disabled);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
}

function bindMenu() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("#nav");
  if (!toggle || !nav) return;
  toggle.setAttribute("aria-controls", "nav");
  toggle.setAttribute("aria-expanded", "false");
  const set = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  toggle.addEventListener("click", () => set(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) set(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      set(false);
      toggle.focus();
    }
  });
}

function bindHeaderScroll() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function bindForms() {
  const promo = document.querySelector("[data-promo-form]");
  if (promo) {
    promo.addEventListener("submit", (event) => {
      event.preventDefault();
      const code = new FormData(promo).get("promo").toString().trim().toUpperCase();
      if (code === "PAW10") {
        storageSet(PROMO_KEY, "PAW10");
        toast("PAW10 applied: 10% off");
      } else {
        storageSet(PROMO_KEY, null);
        toast("That code did not match. Try PAW10.");
      }
      renderCartPage();
    });
  }

  const newsletter = document.querySelector("[data-newsletter]");
  if (newsletter) {
    newsletter.addEventListener("submit", (event) => {
      event.preventDefault();
      newsletter.reset();
      const aside = newsletter.closest(".newsletter-aside");
      const success = document.querySelector("[data-newsletter-success]");
      const paw = document.querySelector("[data-newsletter-paw]");
      if (aside) aside.classList.add("is-done");
      if (success) success.hidden = false;
      if (paw) paw.classList.add("is-seeking", "is-success");
      toast("You're in. Welcome to the pack.");
    });
  }

  bindContact();
  bindCheckout();
}

document.addEventListener("DOMContentLoaded", () => {
  renderCartCount();
  renderFeatured();
  renderShop();
  renderProductPage();
  renderCartPage();
  renderCheckout();
  renderOpenStatus();
  bindGlobalClicks();
  bindMenu();
  bindHeaderScroll();
  bindForms();
  bindFaq();
});
