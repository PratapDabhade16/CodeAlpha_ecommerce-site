document.addEventListener('DOMContentLoaded', () => {
  initCheckout();
});

// Hook search key event
const searchInput = document.getElementById('search-input');
if (searchInput) {
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      window.location.href = `/?search=${encodeURIComponent(val)}`;
    }
  });
}

async function initCheckout() {
  const container = document.getElementById('checkout-main-content');
  if (!container) return;

  const cart = getCart();
  if (cart.length === 0) {
    container.innerHTML = `
      <div class="glass-card" style="max-width: 600px; margin: 4rem auto; padding: 3rem; text-align: center;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.5;">
          <circle cx="9" cy="21" r="1"></circle>
          <circle cx="20" cy="21" r="1"></circle>
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
        </svg>
        <h2 style="margin-bottom: 1rem;">Your Cart is Empty</h2>
        <p style="color: var(--text-secondary); margin-bottom: 2rem;">Add items to your cart before proceeding to checkout.</p>
        <a href="/" class="btn">Browse Products</a>
      </div>
    `;
    return;
  }

  // Check login session
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    
    if (!data.loggedIn) {
      container.innerHTML = `
        <div class="glass-card" style="max-width: 600px; margin: 4rem auto; padding: 3rem; text-align: center;">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.5;">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="8.5" cy="7" r="4"></circle>
            <line x1="20" y1="8" x2="20" y2="14"></line>
            <line x1="23" y1="11" x2="17" y2="11"></line>
          </svg>
          <h2 style="margin-bottom: 1rem;">Authentication Required</h2>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">Please register or sign in to complete your checkout and process the order.</p>
          <div style="display: flex; gap: 1rem; justify-content: center;">
            <button class="btn" onclick="openAuthModal('login')">Log In</button>
            <button class="btn btn-secondary" onclick="openAuthModal('register')">Register Account</button>
          </div>
        </div>
      `;
      return;
    }

    renderCheckoutForm(cart);
  } catch (err) {
    console.error('Checkout initialization error:', err);
    container.innerHTML = `<div style="text-align: center; color: #ef4444; padding: 3rem;">An error occurred. Please try again.</div>`;
  }
}

function renderCheckoutForm(cart) {
  const container = document.getElementById('checkout-main-content');
  if (!container) return;

  // Totals calculations
  let subtotal = 0;
  cart.forEach(item => {
    subtotal += item.price * item.quantity;
  });

  const shipping = subtotal > 300 ? 0 : 15.00;
  const tax = subtotal * 0.08; // 8% tax
  const total = subtotal + shipping + tax;

  container.innerHTML = `
    <div class="checkout-layout">
      <!-- Shipping and Payment Details Form -->
      <div class="glass-card checkout-form">
        <h2 class="checkout-section-title">Shipping & Payment</h2>
        <div id="checkout-error" class="auth-error" style="margin-bottom: 1.5rem;"></div>
        <form id="payment-form">
          <!-- Shipping Info -->
          <div style="margin-bottom: 2rem;">
            <h3 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 1rem; color: var(--secondary-color);">Shipping Details</h3>
            
            <div class="form-group">
              <label for="shipping-name">Full Name</label>
              <input type="text" id="shipping-name" required placeholder="John Doe">
            </div>
            
            <div class="form-group">
              <label for="shipping-addr">Street Address</label>
              <input type="text" id="shipping-addr" required placeholder="123 Nebula Way, Suite A">
            </div>
            
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 1rem;">
              <div class="form-group">
                <label for="shipping-city">City / State</label>
                <input type="text" id="shipping-city" required placeholder="Neo City, NC">
              </div>
              <div class="form-group">
                <label for="shipping-zip">Zip Code</label>
                <input type="text" id="shipping-zip" required placeholder="27513">
              </div>
            </div>
          </div>

          <!-- Dummy Payment Info -->
          <div>
            <h3 style="font-size: 1.1rem; font-weight: 600; margin-bottom: 1rem; color: var(--secondary-color);">Payment Simulation</h3>
            
            <div class="form-group">
              <label for="card-num">Card Number</label>
              <input type="text" id="card-num" required placeholder="4111 2222 3333 4444" pattern="^[0-9\\s]{16,19}$" title="Enter a valid card number.">
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
              <div class="form-group">
                <label for="card-expiry">Expiry Date</label>
                <input type="text" id="card-expiry" required placeholder="MM/YY" pattern="^(0[1-9]|1[0-2])\\/([0-9]{2})$" title="MM/YY format.">
              </div>
              <div class="form-group">
                <label for="card-cvv">CVV</label>
                <input type="password" id="card-cvv" required placeholder="***" pattern="^[0-9]{3,4}$" title="3 or 4 digit CVV.">
              </div>
            </div>
          </div>

          <button type="submit" class="btn" style="width: 100%; margin-top: 1.5rem; padding: 1rem;">
            Place Secure Order ($${total.toFixed(2)})
          </button>
        </form>
      </div>

      <!-- Checkout Order Summary -->
      <div class="glass-card checkout-summary">
        <h2 class="checkout-section-title">Order Summary</h2>
        
        <div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1.5rem; max-height: 250px; overflow-y: auto; padding-right: 0.5rem;">
          ${cart.map(item => `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.95rem;">
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <img src="${item.image_url}" alt="${item.name}" style="width: 44px; height: 44px; border-radius: var(--border-radius-sm); object-fit: cover; border: 1px solid var(--border-light);">
                <div>
                  <div style="font-weight: 600; color: var(--text-primary); max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${item.name}</div>
                  <div style="font-size: 0.8rem; color: var(--text-secondary);">Qty: ${item.quantity}</div>
                </div>
              </div>
              <div style="font-weight: 700;">$${(item.price * item.quantity).toFixed(2)}</div>
            </div>
          `).join('')}
        </div>

        <div class="checkout-summary-item" style="margin-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.04); padding-top: 1rem;">
          <span>Subtotal</span>
          <span>$${subtotal.toFixed(2)}</span>
        </div>
        <div class="checkout-summary-item">
          <span>Shipping</span>
          <span>${shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}</span>
        </div>
        <div class="checkout-summary-item">
          <span>Estimated Tax (8%)</span>
          <span>$${tax.toFixed(2)}</span>
        </div>

        <div class="checkout-summary-total">
          <span>Grand Total</span>
          <span>$${total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  `;

  // Bind Checkout Submission
  const form = document.getElementById('payment-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errorDiv = document.getElementById('checkout-error');
      errorDiv.style.display = 'none';

      // Address concatenation
      const name = document.getElementById('shipping-name').value.trim();
      const addr = document.getElementById('shipping-addr').value.trim();
      const city = document.getElementById('shipping-city').value.trim();
      const zip = document.getElementById('shipping-zip').value.trim();
      const fullAddress = `${name}, ${addr}, ${city} ${zip}`;

      // Assemble cart items for backend validation
      const itemsPayload = cart.map(item => ({
        id: item.id,
        quantity: item.quantity
      }));

      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            shipping_address: fullAddress,
            items: itemsPayload
          })
        });

        const data = await res.json();
        
        if (res.ok) {
          clearCart();
          renderSuccess(data.orderId, total);
        } else {
          errorDiv.textContent = data.error || 'Failed to place order.';
          errorDiv.style.display = 'block';
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch (err) {
        errorDiv.textContent = 'Server communication error. Order not placed.';
        errorDiv.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }
}

function renderSuccess(orderId, total) {
  const container = document.getElementById('checkout-main-content');
  if (!container) return;

  container.innerHTML = `
    <div class="glass-card checkout-success-card">
      <div class="success-icon">
        <svg viewBox="0 0 24 24">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
        </svg>
      </div>
      <h2 style="font-size: 2rem; font-weight: 800; margin-bottom: 0.5rem; background: var(--accent-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Order Confirmed!</h2>
      <p style="color: var(--text-secondary); margin-bottom: 2rem;">Order ID: #${orderId}</p>
      
      <p style="font-size: 1.05rem; margin-bottom: 2rem; color: var(--text-primary);">
        Thank you for your purchase! We have successfully received your payment of <strong>$${total.toFixed(2)}</strong>. 
        Your items are being prepped and will ship out soon.
      </p>

      <div style="display: flex; flex-direction: column; gap: 1rem;">
        <a href="/orders.html" class="btn">View Order History</a>
        <a href="/" class="btn btn-secondary">Continue Shopping</a>
      </div>
    </div>
  `;
}
