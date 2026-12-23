(() => {
  const storageKey = 'glowhous-cart-v1';
  const cartToggle = document.querySelector('.cart-toggle');
  const cartDrawer = document.querySelector('.cart-drawer');
  const cartBackdrop = document.querySelector('.cart-backdrop');
  const cartClose = document.querySelector('.cart-close');
  const cartItems = document.querySelector('.cart-items');
  const cartCount = document.querySelector('.cart-count');
  const drawerCount = document.querySelector('.drawer-count');
  const cartSubtotal = document.querySelector('.cart-subtotal');
  const checkoutForm = document.querySelector('.checkout-form');
  const checkoutPanel = document.querySelector('.checkout-panel');
  const checkoutBack = document.querySelector('.checkout-back');
  const checkoutButton = document.querySelector('.checkout-button');
  const checkoutMessage = document.querySelector('.checkout-message');
  const searchInput = document.querySelector('.search-bar input');
  const filterStatus = document.querySelector('.filter-status');
  const showAllButton = document.querySelector('.show-all-button');
  const productCards = [...document.querySelectorAll('.product-card')];
  const catalogCards = [...document.querySelectorAll('.catalog-grid .product-card')];
  let activeCategory = '';

  function loadCart() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Map(stored.filter((item) => Number.isInteger(Number(item.id)) && Number(item.quantity) > 0)
        .map((item) => [String(item.id), { ...item, id: Number(item.id), quantity: Number(item.quantity), price: Number(item.price) }]));
    } catch {
      return new Map();
    }
  }

  const cart = loadCart();

  function formatPrice(amount) {
    return `₱${Number(amount).toFixed(2)}`;
  }

  function saveCart() {
    localStorage.setItem(storageKey, JSON.stringify([...cart.values()]));
  }

  function setCheckoutExpanded(expanded) {
    checkoutPanel.classList.toggle('is-expanded', expanded);
    checkoutPanel.setAttribute('aria-hidden', String(!expanded));
    checkoutButton.setAttribute('aria-expanded', String(expanded));
    checkoutButton.type = expanded ? 'submit' : 'button';
    checkoutButton.textContent = expanded ? 'Place Order' : 'Proceed to Checkout';
  }

  function renderCart() {
    const products = [...cart.values()];
    const itemCount = products.reduce((total, product) => total + product.quantity, 0);
    const subtotal = products.reduce((total, product) => total + product.price * product.quantity, 0);
    cartCount.textContent = itemCount;
    cartToggle.setAttribute('aria-label', `Open shopping cart, ${itemCount} items`);
    drawerCount.textContent = `(${itemCount})`;
    cartSubtotal.textContent = formatPrice(subtotal);
    checkoutButton.disabled = itemCount === 0;

    if (!products.length) {
      cartItems.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
      return;
    }

    cartItems.replaceChildren(...products.map((product) => {
      const article = document.createElement('article');
      article.className = 'cart-item';
      article.dataset.productId = product.id;
      const img = document.createElement('img');
      img.src = product.image;
      img.alt = product.name;
      const details = document.createElement('div');
      details.className = 'cart-item-details';
      const title = document.createElement('h3');
      title.textContent = product.name;
      const price = document.createElement('span');
      price.className = 'cart-item-price';
      price.textContent = formatPrice(product.price);
      const actions = document.createElement('div');
      actions.className = 'cart-item-actions quantity-control';
      actions.innerHTML = `<button type="button" data-action="decrease" aria-label="Decrease quantity">−</button><span>${product.quantity}</span><button type="button" data-action="increase" aria-label="Increase quantity">+</button><button type="button" class="remove-item" data-action="remove">Remove</button>`;
      details.append(title, price, actions);
      article.append(img, details);
      return article;
    }));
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

  checkoutButton.addEventListener('click', () => {
    if (checkoutPanel.classList.contains('is-expanded')) return;
    checkoutMessage.textContent = '';
    setCheckoutExpanded(true);
    checkoutForm.querySelector('input').focus({ preventScroll: true });
  });
  checkoutBack.addEventListener('click', () => setCheckoutExpanded(false));

  document.querySelectorAll('[data-add-to-cart]').forEach((button) => {
    button.addEventListener('click', () => {
      const card = button.closest('.product-card');
      const id = Number(button.dataset.addToCart);
      const priceText = card.querySelector('.product-info strong').textContent;
      const product = {
        id,
        name: card.querySelector('.product-info h3').textContent.trim(),
        price: Number(priceText.replace(/[^\d.]/g, '')),
        image: card.querySelector('.product-image-wrap img').getAttribute('src'),
        quantity: 1,
      };
      const existing = cart.get(String(id));
      if (existing) existing.quantity += 1;
      else cart.set(String(id), product);
      saveCart();
      renderCart();
      const label = button.querySelector('span');
      label.textContent = 'Added ✓';
      button.classList.add('added');
      window.setTimeout(() => {
        label.textContent = 'Add to Cart';
        button.classList.remove('added');
      }, 1400);
    });
  });

  cartItems.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const productId = button.closest('[data-product-id]').dataset.productId;
    const product = cart.get(productId);
    if (!product) return;
    if (button.dataset.action === 'increase') product.quantity += 1;
    if (button.dataset.action === 'decrease') product.quantity -= 1;
    if (button.dataset.action === 'remove' || product.quantity <= 0) cart.delete(productId);
    saveCart();
    renderCart();
  });

  function updateCatalog() {
    const query = searchInput.value.trim().toLocaleLowerCase();
    let visible = 0;
    productCards.forEach((card) => {
      const text = card.textContent.toLocaleLowerCase();
      const matchesCategory = !activeCategory || card.dataset.category === activeCategory;
      const matchesSearch = !query || text.includes(query);
      card.hidden = !(matchesCategory && matchesSearch);
      if (catalogCards.includes(card) && !card.hidden) visible += 1;
    });
    filterStatus.textContent = activeCategory
      ? `${visible} ${activeCategory} product${visible === 1 ? '' : 's'}`
      : (query ? `${visible} matching product${visible === 1 ? '' : 's'}` : 'Explore all skincare essentials');
    showAllButton.hidden = !activeCategory && !query;
  }

  searchInput.addEventListener('input', updateCatalog);
  document.querySelectorAll('[data-category-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.categoryFilter;
      updateCatalog();
      document.querySelector('#products').scrollIntoView({ behavior: 'smooth' });
    });
  });
  showAllButton.addEventListener('click', () => {
    activeCategory = '';
    searchInput.value = '';
    updateCatalog();
  });

  checkoutForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!cart.size) return;
    checkoutButton.disabled = true;
    checkoutMessage.textContent = 'Placing your order…';
    const formData = new FormData(checkoutForm);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: formData.get('customer_name'),
          customer_email: formData.get('customer_email'),
          shipping_address: formData.get('shipping_address'),
          items: [...cart.values()].map(({ id, quantity }) => ({ id, quantity })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Checkout failed. Please try again.');
      checkoutMessage.textContent = `${result.message} Order #${result.order_id}. Total ${formatPrice(result.total_amount)}.`;
      cart.clear();
      saveCart();
      renderCart();
      checkoutForm.reset();
      setCheckoutExpanded(false);
    } catch (error) {
      checkoutMessage.textContent = error.message;
      checkoutButton.disabled = cart.size === 0;
    }
  });

  renderCart();
  updateCatalog();
})();
