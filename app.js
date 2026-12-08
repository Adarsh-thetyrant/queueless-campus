// Menu data: each object describes one food.
const foods = [
  {
    id: "dosa",
    name: "Masala Dosa",
    description: "Crispy dosa served with chutney.",
    price: 45,
    emoji: "🥞"
  },
  {
    id: "idli",
    name: "Idli & Chutney",
    description: "Soft steamed idlis for a quick break.",
    price: 30,
    emoji: "🥟"
  },
  {
    id: "rice",
    name: "Veg Fried Rice",
    description: "Rice tossed with fresh vegetables.",
    price: 65,
    emoji: "🍚"
  },
  {
    id: "soda",
    name: "Lemon Soda",
    description: "Fresh lime and fizz.",
    price: 25,
    emoji: "🍋"
  }
];

const storageKey = "queueless-orders";

let basket = {};
let orders = loadOrders();

const menuGrid = document.querySelector("#menuGrid");
const cartItems = document.querySelector("#cartItems");
const cartTotal = document.querySelector("#cartTotal");
const pickupSlot = document.querySelector("#pickupSlot");
const placeOrderButton = document.querySelector("#placeOrderButton");
const orderNotice = document.querySelector("#orderNotice");
const studentView = document.querySelector("#studentView");
const kitchenView = document.querySelector("#kitchenView");
const viewToggle = document.querySelector("#viewToggle");
const orderList = document.querySelector("#orderList");

function loadOrders() {
  try {
    const savedOrders = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(savedOrders) ? savedOrders : [];
  } catch {
    return [];
  }
}

function saveOrders() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(orders));
    return true;
  } catch {
    return false;
  }
}

function money(amount) {
  return `₹${amount}`;
}

// Draw the menu using the foods array above.
function renderMenu() {
  menuGrid.innerHTML = foods.map((food) => `
    <article class="food-card">
      <span class="food-emoji" aria-hidden="true">${food.emoji}</span>
      <h3>${food.name}</h3>
      <p>${food.description}</p>
      <div class="food-card-bottom">
        <span class="food-price">${money(food.price)}</span>
        <button class="add-button" data-add="${food.id}" type="button">
          + Add
        </button>
      </div>
    </article>
  `).join("");
}

// Draw the basket and calculate its total.
function renderBasket() {
  const entries = Object.entries(basket)
    .filter(([, quantity]) => quantity > 0);

  if (entries.length === 0) {
    cartItems.innerHTML = '<p class="empty-cart">Your basket is empty. Add something tasty.</p>';
    cartTotal.textContent = "0";
    placeOrderButton.disabled = true;
    return;
  }

  let total = 0;

  cartItems.innerHTML = entries.map(([foodId, quantity]) => {
    const food = foods.find((item) => item.id === foodId);
    const lineTotal = food.price * quantity;
    total += lineTotal;

    return `
      <div class="cart-line">
        <span class="cart-line-name">${food.name} × ${quantity}</span>
        <span class="cart-line-price">${money(lineTotal)}</span>
        <div class="quantity-controls">
          <button data-change="${foodId}" data-amount="-1" type="button"
            aria-label="Remove one ${food.name}">−</button>
          <span>${quantity}</span>
          <button data-change="${foodId}" data-amount="1" type="button"
            aria-label="Add one ${food.name}">+</button>
        </div>
      </div>
    `;
  }).join("");

  cartTotal.textContent = total;
  placeOrderButton.disabled = false;
}

function addToBasket(foodId) {
  basket[foodId] = (basket[foodId] || 0) + 1;
  renderBasket();
}

function changeQuantity(foodId, amount) {
  basket[foodId] = (basket[foodId] || 0) + amount;

  if (basket[foodId] <= 0) {
    delete basket[foodId];
  }

  renderBasket();
}

// One click listener handles all the menu's Add buttons.
menuGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-add]");
  if (button) addToBasket(button.dataset.add);
});

// One click listener handles the plus and minus buttons in the basket.
cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("[data-change]");
  if (!button) return;

  changeQuantity(button.dataset.change, Number(button.dataset.amount));
});

placeOrderButton.addEventListener("click", () => {
  const items = Object.entries(basket)
    .filter(([, quantity]) => quantity > 0)
    .map(([foodId, quantity]) => {
      const food = foods.find((item) => item.id === foodId);
      return {
        name: food.name,
        quantity: quantity,
        price: food.price
      };
    });

  if (items.length === 0) return;

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const order = {
    code: `QL-${Date.now().toString().slice(-5)}`,
    items: items,
    total: total,
    pickup: pickupSlot.value,
    status: "Queued",
    createdAt: new Date().toISOString()
  };

  orders.unshift(order);
  const saved = saveOrders();

  orderNotice.textContent = saved
    ? `Order ${order.code} placed for ${order.pickup}. Pay ${money(total)} at pickup.`
    : `Order ${order.code} created. Browser storage is unavailable, so it may not remain after refresh.`;
  orderNotice.hidden = false;

  basket = {};
  renderBasket();
});

function renderKitchen() {
  const activeOrders = orders.filter((order) => order.status !== "Collected");
  const itemCount = activeOrders.reduce((sum, order) => {
    return sum + order.items.reduce((orderSum, item) => orderSum + item.quantity, 0);
  }, 0);

  document.querySelector("#activeCount").textContent = activeOrders.length;
  document.querySelector("#itemsToPrepare").textContent = itemCount;

  if (orders.length === 0) {
    orderList.innerHTML = `
      <div class="empty-queue">
        No orders yet. Place one from Student view and it will appear here.
      </div>
    `;
    return;
  }

  orderList.innerHTML = orders.map((order) => {
    const itemSummary = order.items
      .map((item) => `${item.quantity} × ${item.name}`)
      .join(", ");

    const nextStatus = order.status === "Queued" ? "Ready" : "Collected";
    const buttonText = order.status === "Queued"
      ? "Mark ready"
      : order.status === "Ready"
        ? "Mark collected"
        : "Collected";

    return `
      <article class="order-card">
        <div>
          <strong>${order.code}</strong>
          <small>${new Date(order.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })}</small>
        </div>
        <div class="order-items">${itemSummary}</div>
        <div>
          <span class="status">${order.status}</span>
          <small>${order.pickup} · ${money(order.total)}</small>
        </div>
        <button class="status-button" data-order="${order.code}"
          data-next="${nextStatus}" type="button"
          ${order.status === "Collected" ? "disabled" : ""}>
          ${buttonText}
        </button>
      </article>
    `;
  }).join("");
}

orderList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-order]");
  if (!button) return;

  const order = orders.find((item) => item.code === button.dataset.order);
  if (!order) return;

  order.status = button.dataset.next;
  saveOrders();
  renderKitchen();
});

viewToggle.addEventListener("click", () => {
  const kitchenIsOpen = !kitchenView.hidden;

  kitchenView.hidden = kitchenIsOpen;
  studentView.hidden = !kitchenIsOpen;
  viewToggle.textContent = kitchenIsOpen ? "Kitchen view →" : "← Student view";

  if (!kitchenIsOpen) renderKitchen();
});

// Initial page setup.
renderMenu();
renderBasket();
renderKitchen();