(function () {
  "use strict";

  const products = window.SOLE_PRODUCTS || [];
  const CART_STORAGE_KEY = "sole-cart";
  const STORE_WHATSAPP_NUMBER = "2349021554020";

  const formatCurrency = (value) => new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0
  }).format(value);

  const getProductType = (product) => product.category
    .replace(/^(Men's|Women's|Unisex)\s+/i, "")
    .trim();

  const getProductOptions = (product) => {
    const type = getProductType(product);
    return {
      sizes: product.sizes || (type === "Sandals"
        ? ["37", "38", "39", "40", "41", "42"]
        : ["39", "40", "41", "42", "43", "44"]),
      colors: product.colors || ["Black", "White"]
    };
  };

  const readCart = () => {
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
      return [];
    }
  };

  const cart = readCart();
  const itemsContainer = document.getElementById("checkout-items");
  const emptyState = document.getElementById("checkout-empty");
  const summaryTotal = document.getElementById("summary-total");
  const totalElement = document.getElementById("checkout-total");
  const form = document.getElementById("checkout-form");
  const formStatus = document.getElementById("checkout-form-status");
  const submitButton = form?.querySelector('button[type="submit"]');

  const renderSummary = () => {
    itemsContainer.replaceChildren();
    const isEmpty = cart.length === 0;
    emptyState.hidden = !isEmpty;
    itemsContainer.hidden = isEmpty;
    summaryTotal.hidden = isEmpty;
    submitButton.disabled = isEmpty;

    let total = 0;
    cart.forEach((item) => {
      const product = products.find((entry) => entry.id === item.id);
      if (!product) return;
      const itemTotal = product.price * item.quantity;
      total += itemTotal;

      const row = document.createElement("article");
      row.className = "checkout-item";
      row.innerHTML = `
        <img src="${product.image}" alt="${product.name}">
        <div class="checkout-item-details">
          <div>
            <p>${product.category}</p>
            <h3>${product.name}</h3>
          </div>
          <div class="checkout-item-meta">
            <span>SIZE <b>${item.size}</b></span>
            <span>COLOUR <b>${item.color}</b></span>
            <span>QTY <b>${item.quantity}</b></span>
          </div>
          <div class="checkout-item-price">
            <span>${formatCurrency(product.price)} × ${item.quantity}</span>
            <strong>${formatCurrency(itemTotal)}</strong>
          </div>
        </div>
      `;
      itemsContainer.appendChild(row);
    });

    totalElement.textContent = formatCurrency(total);
  };

  const buildWhatsAppMessage = (formData, total) => {
    const lines = [
      "NEW SOLE ORDER",
      "",
      "CUSTOMER DETAILS",
      `Name: ${formData.get("fullName").trim()}`,
      `Phone: ${formData.get("phone").trim()}`,
      `Email: ${formData.get("email").trim() || "Not provided"}`,
      "",
      "DELIVERY DETAILS",
      `State: ${formData.get("state").trim()}`,
      `City: ${formData.get("city").trim()}`,
      `Address: ${formData.get("address").trim()}`,
      `Instructions: ${formData.get("instructions").trim() || "None"}`,
      "",
      "ORDER SUMMARY"
    ];

    cart.forEach((item, index) => {
      const product = products.find((entry) => entry.id === item.id);
      if (!product) return;
      const itemTotal = product.price * item.quantity;
      lines.push(
        `${index + 1}. ${product.name}`,
        `   Size: ${item.size}`,
        `   Colour: ${item.color}`,
        `   Quantity: ${item.quantity}`,
        `   Unit price: ${formatCurrency(product.price)}`,
        `   Item total: ${formatCurrency(itemTotal)}`
      );
    });

    lines.push("", `TOTAL: ${formatCurrency(total)}`);
    return lines.join("\n");
  };

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    formStatus.className = "checkout-form-status";

    if (!form.checkValidity()) {
      formStatus.textContent = "Please complete all required delivery information.";
      formStatus.classList.add("form-error");
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    const total = cart.reduce((sum, item) => {
      const product = products.find((entry) => entry.id === item.id);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0);
    const message = buildWhatsAppMessage(formData, total);
    const whatsappUrl = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    formStatus.textContent = "WhatsApp opened with your order. Review it and press Send.";
    formStatus.classList.add("form-success");
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  });

  renderSummary();
})();
