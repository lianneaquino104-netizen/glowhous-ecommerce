const cart = new Map();

const cartToggle = document.querySelector('.cart-toggle');
const cartDrawer = document.querySelector('.cart-drawer');
const cartBackdrop = document.querySelector('.cart-backdrop');
const cartClose = document.querySelector('.cart-close');
const cartItems = document.querySelector('.cart-items');
const cartCount = document.querySelector('.cart-count');
const drawerCount = document.querySelector('.drawer-count');
const cartSubtotal = document.querySelector('.cart-subtotal');
const checkoutButton = document.querySelector('.checkout-button');

function formatPrice(amount) {
  return `$${amount.toFixed(2)}`;
}

function renderCart() {
  const products = [...cart.values()];
  const itemCount = products.reduce((total, product) => total + product.quantity, 0);
  const subtotal = products.reduce((total, product) => total + product.price * product.quantity, 0);

  cartCount.textContent = itemCount;
  drawerCount.textContent = `(${itemCount})`;
  cartSubtotal.textContent = formatPrice(subtotal);
  checkoutButton.disabled = itemCount === 0;

  if (products.length === 0) {
    cartItems.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
    return;
  }

  cartItems.innerHTML = products.map((product) => `
    <article class="cart-item" data-product-id="${product.id}">
      <img src="${product.image}" alt="${product.name}">
      <div>
        <h3>${product.name}</h3>
        <span class="cart-item-price">${formatPrice(product.price)}</span>
        <div class="cart-item-actions quantity-control">
          <button type="button" data-action="decrease" aria-label="Decrease ${product.name} quantity">−</button>
          <span>${product.quantity}</span>
          <button type="button" data-action="increase" aria-label="Increase ${product.name} quantity">+</button>
          <button type="button" class="remove-item" data-action="remove">Remove</button>
        </div>
      </div>
    </article>
  `).join('');
}

function openCart() {
  cartBackdrop.hidden = false;
  requestAnimationFrame(() => cartDrawer.classList.add('is-open'));
  cartDrawer.setAttribute('aria-hidden', 'false');
  cartToggle.setAttribute('aria-expanded', 'true');
  document.body.classList.add('cart-is-open');
  cartClose.focus();
}

function closeCart() {
  cartDrawer.classList.remove('is-open');
  cartDrawer.setAttribute('aria-hidden', 'true');
  cartToggle.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('cart-is-open');
  window.setTimeout(() => {
    if (!cartDrawer.classList.contains('is-open')) cartBackdrop.hidden = true;
  }, 250);
  cartToggle.focus();
}

cartToggle.addEventListener('click', openCart);
cartClose.addEventListener('click', closeCart);
cartBackdrop.addEventListener('click', closeCart);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && cartDrawer.classList.contains('is-open')) closeCart();
});

document.querySelectorAll('.product-card').forEach((card, index) => {
  const link = card.querySelector('.product-link');
  link.addEventListener('click', (event) => {
    event.preventDefault();
    const name = card.querySelector('.product-info h3').textContent.trim();
    const price = Number(card.querySelector('.product-info strong').textContent.replace(/[^\d.]/g, ''));
    const image = card.querySelector('.product-image-wrap img').src;
    const existing = cart.get(String(index));

    if (existing) existing.quantity += 1;
    else cart.set(String(index), { id: String(index), name, price, image, quantity: 1 });

    renderCart();
    const label = link.querySelector('span') || link;
    label.textContent = 'Added';
    link.classList.add('added');
    window.setTimeout(() => {
      label.textContent = link.classList.contains('add-to-cart-button') ? 'Add to Cart' : 'Shop product';
      link.classList.remove('added');
    }, 1400);
  });
});

cartItems.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const item = button.closest('[data-product-id]');
  const product = cart.get(item.dataset.productId);
  if (!product) return;

  if (button.dataset.action === 'increase') product.quantity += 1;
  if (button.dataset.action === 'decrease') product.quantity -= 1;
  if (button.dataset.action === 'remove' || product.quantity <= 0) cart.delete(product.id);
  renderCart();
});

const searchInput = document.querySelector('.search-bar input');
searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim().toLocaleLowerCase();
  document.querySelectorAll('.product-card').forEach((card) => {
    const searchableText = `${card.querySelector('h3').textContent} ${card.querySelector('.product-info p').textContent}`.toLocaleLowerCase();
    card.hidden = !searchableText.includes(query);
  });
});

renderCart();
