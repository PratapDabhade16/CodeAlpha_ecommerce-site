// Global state
let currentUser = null;

// On load
document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  initCartUI();
});

// ==========================================
// AUTHENTICATION LOGIC
// ==========================================

async function initAuth() {
  // Check session
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    if (data.loggedIn) {
      currentUser = data.user;
      updateAuthUI(true);
    } else {
      currentUser = null;
      updateAuthUI(false);
    }
  } catch (err) {
    console.error('Error fetching current user:', err);
    updateAuthUI(false);
  }

  // Bind auth modal close buttons
  const authBackdrop = document.getElementById('auth-modal');
  const closeBtn = document.querySelector('.modal-close');
  if (closeBtn && authBackdrop) {
    closeBtn.addEventListener('click', () => {
      authBackdrop.classList.remove('open');
    });
    authBackdrop.addEventListener('click', (e) => {
      if (e.target === authBackdrop) {
        authBackdrop.classList.remove('open');
      }
    });
  }

  // Bind tab switching
  const tabLogin = document.getElementById('tab-login-btn');
  const tabRegister = document.getElementById('tab-register-btn');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  if (tabLogin && tabRegister && loginForm && registerForm) {
    tabLogin.addEventListener('click', () => {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
      document.querySelector('.auth-error').style.display = 'none';
    });

    tabRegister.addEventListener('click', () => {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      registerForm.style.display = 'block';
      loginForm.style.display = 'none';
      document.querySelector('.auth-error').style.display = 'none';
    });
  }

  // Bind forms
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = loginForm.username.value.trim();
      const password = loginForm.password.value;
      const errorDiv = document.querySelector('.auth-error');

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (res.ok) {
          window.location.reload();
        } else {
          errorDiv.textContent = data.error || 'Login failed';
          errorDiv.style.display = 'block';
        }
      } catch (err) {
        errorDiv.textContent = 'Server communication error.';
        errorDiv.style.display = 'block';
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = registerForm.username.value.trim();
      const email = registerForm.email.value.trim();
      const password = registerForm.password.value;
      const errorDiv = document.querySelector('.auth-error');

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();
        if (res.ok) {
          window.location.reload();
        } else {
          errorDiv.textContent = data.error || 'Registration failed';
          errorDiv.style.display = 'block';
        }
      } catch (err) {
        errorDiv.textContent = 'Server communication error.';
        errorDiv.style.display = 'block';
      }
    });
  }

  // Bind user dropdown menu toggle
  const userBtn = document.getElementById('user-menu-btn');
  const userDropdown = document.getElementById('user-dropdown');
  if (userBtn && userDropdown) {
    userBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      userDropdown.classList.toggle('show');
    });

    document.addEventListener('click', () => {
      userDropdown.classList.remove('show');
    });
  }

  // Bind Logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
      } catch (err) {
        console.error('Logout error:', err);
      }
    });
  }
}

function updateAuthUI(isLoggedIn) {
  const loginNavBtn = document.getElementById('nav-login-btn');
  const userMenu = document.getElementById('user-menu');
  const userBtnText = document.getElementById('user-btn-name');

  if (isLoggedIn && currentUser) {
    if (loginNavBtn) loginNavBtn.style.display = 'none';
    if (userMenu) userMenu.style.display = 'block';
    if (userBtnText) userBtnText.textContent = currentUser.username;
    
    // Enable Orders link
    const ordersLink = document.getElementById('nav-orders-link');
    if (ordersLink) ordersLink.style.display = 'inline-block';
  } else {
    if (loginNavBtn) loginNavBtn.style.display = 'block';
    if (userMenu) userMenu.style.display = 'none';
    
    // Hide Orders link
    const ordersLink = document.getElementById('nav-orders-link');
    if (ordersLink) ordersLink.style.display = 'none';
  }
}

function openAuthModal(tab = 'login') {
  const authBackdrop = document.getElementById('auth-modal');
  if (!authBackdrop) return;
  
  authBackdrop.classList.add('open');
  const tabLogin = document.getElementById('tab-login-btn');
  const tabRegister = document.getElementById('tab-register-btn');
  
  if (tab === 'login') {
    tabLogin.click();
  } else {
    tabRegister.click();
  }
}

// ==========================================
// CART LOGIC
// ==========================================

function getCart() {
  const cart = localStorage.getItem('cart');
  return cart ? JSON.parse(cart) : [];
}

function saveCart(cart) {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartBadge();
  renderCartDrawer();
}

function addToCart(productId, name, price, imageUrl, quantity = 1) {
  const cart = getCart();
  const existingItemIndex = cart.findIndex(item => item.id === productId);

  if (existingItemIndex > -1) {
    cart[existingItemIndex].quantity += quantity;
  } else {
    cart.push({
      id: productId,
      name: name,
      price: price,
      image_url: imageUrl,
      quantity: quantity
    });
  }

  saveCart(cart);
  animateCartBtn();
  toggleCartDrawer(true);
}

function removeFromCart(productId) {
  let cart = getCart();
  cart = cart.filter(item => item.id !== productId);
  saveCart(cart);
}

function updateCartQty(productId, delta) {
  const cart = getCart();
  const idx = cart.findIndex(item => item.id === productId);
  if (idx > -1) {
    cart[idx].quantity += delta;
    if (cart[idx].quantity <= 0) {
      cart.splice(idx, 1);
    }
    saveCart(cart);
  }
}

function clearCart() {
  localStorage.removeItem('cart');
  updateCartBadge();
  renderCartDrawer();
}

function updateCartBadge() {
  const cart = getCart();
  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  const badges = document.querySelectorAll('.cart-badge');
  badges.forEach(badge => {
    badge.textContent = totalQty;
    badge.style.display = totalQty > 0 ? 'flex' : 'none';
  });
}

function animateCartBtn() {
  const cartBtn = document.getElementById('cart-toggle-btn');
  if (cartBtn) {
    cartBtn.classList.add('cart-animate');
    setTimeout(() => {
      cartBtn.classList.remove('cart-animate');
    }, 400);
  }
}

// ==========================================
// CART UI LOGIC
// ==========================================

function initCartUI() {
  // Bind toggle buttons
  const cartBtn = document.getElementById('cart-toggle-btn');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartCloseBtn = document.querySelector('.cart-close-btn');

  if (cartBtn && cartDrawer) {
    cartBtn.addEventListener('click', () => {
      toggleCartDrawer(true);
    });
  }

  if (cartCloseBtn) {
    cartCloseBtn.addEventListener('click', () => {
      toggleCartDrawer(false);
    });
  }

  // Update badge and drawer contents on load
  updateCartBadge();
  renderCartDrawer();
}

function toggleCartDrawer(open) {
  const cartDrawer = document.getElementById('cart-drawer');
  if (cartDrawer) {
    if (open) {
      cartDrawer.classList.add('open');
    } else {
      cartDrawer.classList.remove('open');
    }
  }
}

function renderCartDrawer() {
  const container = document.querySelector('.cart-items-container');
  const subtotalEl = document.getElementById('cart-subtotal-val');
  
  if (!container || !subtotalEl) return;

  const cart = getCart();
  container.innerHTML = '';

  if (cart.length === 0) {
    container.innerHTML = '<div class="cart-empty-message">Your cart is empty.</div>';
    subtotalEl.textContent = '$0.00';
    return;
  }

  let subtotal = 0;

  cart.forEach(item => {
    const itemTotal = item.price * item.quantity;
    subtotal += itemTotal;

    const itemEl = document.createElement('div');
    itemEl.className = 'cart-item';
    itemEl.innerHTML = `
      <img src="${item.image_url}" alt="${item.name}" class="cart-item-image">
      <div class="cart-item-details">
        <a href="/product.html?id=${item.id}" class="cart-item-name">${item.name}</a>
        <div class="cart-item-controls">
          <div class="cart-item-qty">
            <button onclick="updateCartQty(${item.id}, -1)">-</button>
            <span>${item.quantity}</span>
            <button onclick="updateCartQty(${item.id}, 1)">+</button>
          </div>
          <button class="cart-item-remove" onclick="removeFromCart(${item.id})">Remove</button>
        </div>
      </div>
      <div class="cart-item-price">$${itemTotal.toFixed(2)}</div>
    `;
    container.appendChild(itemEl);
  });

  subtotalEl.textContent = `$${subtotal.toFixed(2)}`;
}
