(function () {
  "use strict";

  const products = window.SOLE_PRODUCTS || [];
  const CART_STORAGE_KEY = "sole-cart";
  let cart = [];
  let previousCartFocus = null;

  const formatCurrency = (value) => new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0
  }).format(value);

  const getProductType = (product) => product.category
    .replace(/^(Men's|Women's|Unisex)\s+/i, "")
    .trim();

  const getGender = (product) => {
    if (/^Men's/i.test(product.category)) return "men";
    if (/^Women's/i.test(product.category)) return "women";
    return "unisex";
  };

  const getProductOptions = (product) => {
    const type = getProductType(product);
    const sizes = product.sizes || (type === "Sandals"
      ? ["37", "38", "39", "40", "41", "42"]
      : ["39", "40", "41", "42", "43", "44"]);
    const colors = product.colors || ["Black", "White"];
    return { sizes, colors };
  };

  cart = readCart();

  const createProductCard = (product) => {
    const article = document.createElement("article");
    article.className = "product-card";
    article.dataset.productId = product.id;
    article.innerHTML = `
      <div class="product-image-wrap">
        <span class="product-badge">${product.badge}</span>
        <button class="wishlist-button" type="button" aria-label="Add ${product.name} to wishlist" aria-pressed="false">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"></path></svg>
        </button>
        <img src="${product.image}" alt="${product.name}" loading="lazy">
        <button class="quick-add" type="button" data-product-id="${product.id}">QUICK ADD <span>+</span></button>
      </div>
      <div class="product-info">
        <p>${product.category}</p>
        <h3>${product.name}</h3>
        <div class="product-price">
          <strong>${formatCurrency(product.price)}</strong>
          ${product.originalPrice ? `<del>${formatCurrency(product.originalPrice)}</del>` : ""}
        </div>
      </div>
    `;
    return article;
  };

  const renderProducts = (predicate, targetId, initialLimit = null) => {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.replaceChildren();
    const matchingProducts = products.filter(predicate);
    const visibleProducts = initialLimit
      ? matchingProducts.slice(0, initialLimit)
      : matchingProducts;

    visibleProducts.forEach((product) => target.appendChild(createProductCard(product)));

    const existingViewAll = target.parentElement.querySelector(".view-all-button");
    existingViewAll?.remove();

    if (initialLimit && matchingProducts.length > initialLimit) {
      const wrapper = document.createElement("div");
      wrapper.className = "section-view-all";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-dark view-all-button";
      button.textContent = "VIEW ALL";
      button.setAttribute("aria-controls", targetId);
      button.setAttribute("aria-expanded", "false");

      button.addEventListener("click", () => {
        matchingProducts.slice(initialLimit).forEach((product) =>
          target.appendChild(createProductCard(product))
        );
        button.hidden = true;
        button.setAttribute("aria-expanded", "true");
      });

      wrapper.appendChild(button);
      target.insertAdjacentElement("afterend", wrapper);
    }
  };

  const showToast = (message) => {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2600);
  };

  const updateCounter = (id, amount) => {
    const counter = document.getElementById(id);
    if (!counter) return;
    counter.textContent = String(Number(counter.textContent) + amount);
  };

  const setupHeader = () => {
    const header = document.querySelector(".site-header");
    const menuToggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".main-nav");
    const searchToggle = document.querySelector(".search-toggle");
    const searchPanel = document.querySelector(".search-panel");
    const searchInput = document.getElementById("search-input");

    const closeMenu = () => {
      menuToggle?.classList.remove("active");
      nav?.classList.remove("open");
      menuToggle?.setAttribute("aria-expanded", "false");
    };

    menuToggle?.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      searchPanel.classList.remove("open");
      searchToggle.setAttribute("aria-expanded", "false");
    });

    nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));

    searchToggle?.addEventListener("click", () => {
      const isOpen = searchPanel.classList.toggle("open");
      searchToggle.setAttribute("aria-expanded", String(isOpen));
      searchPanel.setAttribute("aria-hidden", String(!isOpen));
      closeMenu();
      if (isOpen) window.setTimeout(() => searchInput?.focus(), 180);
    });

    window.addEventListener("scroll", () => {
      header?.classList.toggle("scrolled", window.scrollY > 20);
    }, { passive: true });
  };

  const setupCategoryFilters = () => {
    const categoryTitle = document.getElementById("category-listing-title");
    const filterButtons = [...document.querySelectorAll(".category-filter")];

    const setCategoryFilter = (category) => {
      filterButtons.forEach((button) => {
        const isActive = button.dataset.category === category;
        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });

      const filteredProducts = category === "All"
        ? products
        : products.filter((product) => getProductType(product) === category);
      const target = document.getElementById("category-products");
      target.replaceChildren();
      filteredProducts.forEach((product) => target.appendChild(createProductCard(product)));
      categoryTitle.textContent = category === "All" ? "ALL FOOTWEAR" : category.toUpperCase();
    };

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => setCategoryFilter(button.dataset.category));
    });

    document.querySelectorAll(".category-card[data-category]").forEach((card) => {
      card.addEventListener("click", () => setCategoryFilter(card.dataset.category));
    });
  };

  const setupProductActions = () => {
    document.addEventListener("click", (event) => {
      const wishlistButton = event.target.closest(".wishlist-button");
      const quickAddButton = event.target.closest(".quick-add");

      if (wishlistButton) {
        const isAdded = wishlistButton.getAttribute("aria-pressed") === "true";
        wishlistButton.setAttribute("aria-pressed", String(!isAdded));
        wishlistButton.classList.toggle("added", !isAdded);
        updateCounter("wishlist-count", isAdded ? -1 : 1);
        showToast(isAdded ? "Removed from wishlist" : "Added to wishlist");
      }

      if (quickAddButton) {
        addToCart(quickAddButton.dataset.productId);
      }
    });
  };

  const setupSearch = () => {
    const form = document.getElementById("search-form");
    const input = document.getElementById("search-input");
    const status = document.getElementById("search-status");
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = input.value.trim().toLowerCase();
      if (!query) {
        status.textContent = "Type a product name or category to search.";
        return;
      }
      const match = products.find((product) =>
        `${product.name} ${product.category}`.toLowerCase().includes(query)
      );
      status.textContent = match
        ? `Found: ${match.name} — ${match.category}`
        : `No matches found for "${input.value.trim()}".`;
    });
  };

  const setupNewsletter = () => {
    const form = document.getElementById("newsletter-form");
    const email = document.getElementById("newsletter-email");
    const status = document.getElementById("newsletter-status");
    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!email.checkValidity()) {
        status.textContent = "Please enter a valid email address.";
        status.className = "form-error";
        email.focus();
        return;
      }
      status.textContent = "You're on the list — welcome to SOLE.";
      status.className = "form-success";
      form.reset();
    });
  };

  function readCart() {
    try {
      const storedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (!storedCart) return [];
      const parsedCart = JSON.parse(storedCart);
      if (!Array.isArray(parsedCart)) throw new Error("Stored cart is not an array.");

      return parsedCart.reduce((validItems, item) => {
        const product = products.find((entry) => entry.id === item.id);
        const quantity = Number(item.quantity);
        if (!product || !Number.isFinite(quantity) || quantity < 1) return validItems;
        const options = getProductOptions(product);
        validItems.push({
          id: product.id,
          quantity,
          size: options.sizes.includes(item.size) ? item.size : options.sizes[0],
          color: options.colors.includes(item.color) ? item.color : options.colors[0]
        });
        return validItems;
      }, []);
    } catch (error) {
      console.warn("SOLE could not read the stored cart.", error);
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
      } catch (removeError) {
        console.warn("SOLE could not clear the invalid stored cart.", removeError);
      }
      return [];
    }
  }

  const saveCart = () => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      console.warn("SOLE could not save the cart.", error);
      showToast("Your bag could not be saved in this browser.");
    }
  };

  const cartItemKey = (item) => `${item.id}|${item.size}|${item.color}`;

  const getCartQuantity = () => cart.reduce((total, item) => total + item.quantity, 0);

  const updateCartCounter = () => {
    const counter = document.getElementById("bag-count");
    if (counter) counter.textContent = String(getCartQuantity());
  };

  const updateCartTotal = () => {
    const total = cart.reduce((sum, item) => {
      const product = products.find((entry) => entry.id === item.id);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);
    const totalElement = document.getElementById("cart-total");
    if (totalElement) totalElement.textContent = formatCurrency(total);
  };

  const renderCart = () => {
    const cartItems = document.getElementById("cart-items");
    const cartEmpty = document.getElementById("cart-empty");
    const cartFooter = document.getElementById("cart-footer");
    if (!cartItems || !cartEmpty || !cartFooter) return;

    cartItems.replaceChildren();
    const isEmpty = cart.length === 0;
    cartEmpty.hidden = !isEmpty;
    cartItems.hidden = isEmpty;
    cartFooter.hidden = isEmpty;

    cart.forEach((item) => {
      const product = products.find((entry) => entry.id === item.id);
      if (!product) return;
      const options = getProductOptions(product);
      const row = document.createElement("div");
      row.className = "cart-item";
      row.dataset.cartKey = cartItemKey(item);
      row.innerHTML = `
        <img src="${product.image}" alt="${product.name}">
        <div class="cart-item-details">
          <div class="cart-item-heading">
            <div>
              <p>${product.category}</p>
              <h3>${product.name}</h3>
            </div>
            <strong>${formatCurrency(product.price * item.quantity)}</strong>
          </div>
          <div class="cart-item-options">
            <label>SIZE
              <select data-cart-field="size" aria-label="Size for ${product.name}">
                ${options.sizes.map((size) => `<option value="${size}" ${size === item.size ? "selected" : ""}>${size}</option>`).join("")}
              </select>
            </label>
            <label>COLOUR
              <select data-cart-field="color" aria-label="Colour for ${product.name}">
                ${options.colors.map((color) => `<option value="${color}" ${color === item.color ? "selected" : ""}>${color}</option>`).join("")}
              </select>
            </label>
          </div>
          <div class="cart-item-actions">
            <div class="quantity-control" aria-label="Quantity for ${product.name}">
              <button type="button" data-cart-action="decrease" aria-label="Decrease quantity">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-cart-action="increase" aria-label="Increase quantity">+</button>
            </div>
            <button class="remove-item" type="button" data-cart-action="remove">REMOVE</button>
          </div>
        </div>
      `;
      cartItems.appendChild(row);
    });

    updateCartCounter();
    updateCartTotal();
  };

  const persistAndRenderCart = () => {
    saveCart();
    renderCart();
  };

  const addToCart = (productId) => {
    const product = products.find((entry) => entry.id === productId);
    if (!product) {
      console.warn(`SOLE could not add unknown product "${productId}".`);
      return;
    }

    const options = getProductOptions(product);
    const newItem = {
      id: product.id,
      quantity: 1,
      size: options.sizes[0],
      color: options.colors[0]
    };
    const existingItem = cart.find((item) => cartItemKey(item) === cartItemKey(newItem));
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push(newItem);
    }
    persistAndRenderCart();
    showToast(`${product.name} added to your bag`);
  };

  const updateCartItem = (key, field, value) => {
    const itemIndex = cart.findIndex((item) => cartItemKey(item) === key);
    if (itemIndex < 0) return;
    const updatedItem = { ...cart[itemIndex], [field]: value };
    const existingIndex = cart.findIndex((item, index) =>
      index !== itemIndex && cartItemKey(item) === cartItemKey(updatedItem)
    );

    if (existingIndex >= 0) {
      cart[existingIndex].quantity += updatedItem.quantity;
      cart.splice(itemIndex, 1);
    } else {
      cart[itemIndex] = updatedItem;
    }
    persistAndRenderCart();
  };

  const updateQuantity = (key, change) => {
    const item = cart.find((entry) => cartItemKey(entry) === key);
    if (!item) return;
    if (change < 0 && item.quantity === 1) {
      cart = cart.filter((entry) => cartItemKey(entry) !== key);
    } else {
      item.quantity += change;
    }
    persistAndRenderCart();
  };

  const removeCartItem = (key) => {
    cart = cart.filter((item) => cartItemKey(item) !== key);
    persistAndRenderCart();
    showToast("Item removed from your bag");
  };

  const setupCart = () => {
    const drawer = document.getElementById("cart-drawer");
    const overlay = document.getElementById("cart-overlay");
    const bagToggle = document.querySelector(".bag-toggle");
    const closeButton = document.querySelector(".cart-close");
    const cartItems = document.getElementById("cart-items");
    const continueButton = document.querySelector(".cart-continue");

    const openCart = () => {
      previousCartFocus = document.activeElement;
      overlay.hidden = false;
      drawer.setAttribute("aria-hidden", "false");
      bagToggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("cart-open");
      window.setTimeout(() => closeButton.focus(), 50);
    };

    const closeCart = () => {
      drawer.setAttribute("aria-hidden", "true");
      bagToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("cart-open");
      overlay.hidden = true;
      previousCartFocus?.focus();
    };

    bagToggle?.addEventListener("click", openCart);
    closeButton?.addEventListener("click", closeCart);
    overlay?.addEventListener("click", closeCart);
    continueButton?.addEventListener("click", closeCart);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && drawer.getAttribute("aria-hidden") === "false") {
        closeCart();
      }
    });

    cartItems?.addEventListener("click", (event) => {
      const actionButton = event.target.closest("[data-cart-action]");
      if (!actionButton) return;
      const itemRow = actionButton.closest(".cart-item");
      const key = itemRow.dataset.cartKey;
      const action = actionButton.dataset.cartAction;
      if (action === "increase") updateQuantity(key, 1);
      if (action === "decrease") updateQuantity(key, -1);
      if (action === "remove") removeCartItem(key);
    });

    cartItems?.addEventListener("change", (event) => {
      const select = event.target.closest("[data-cart-field]");
      if (!select) return;
      const itemRow = select.closest(".cart-item");
      updateCartItem(itemRow.dataset.cartKey, select.dataset.cartField, select.value);
    });

    renderCart();
  };

  renderProducts((product) => product.collection === "trending", "trending-products", 4);
  renderProducts((product) => product.collection === "arrival", "arrival-products", 4);
  renderProducts((product) => product.collection === "best", "best-products", 4);
  renderProducts((product) => getGender(product) === "men" || getGender(product) === "unisex", "men-products", 4);
  renderProducts((product) => getGender(product) === "women" || getGender(product) === "unisex", "women-products", 4);
  renderProducts(() => true, "category-products");
  setupHeader();
  setupCategoryFilters();
  setupProductActions();
  setupSearch();
  setupNewsletter();
  setupCart();
})();
