document.addEventListener('DOMContentLoaded', () => {
  initOrders();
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

async function initOrders() {
  const container = document.getElementById('orders-main-content');
  if (!container) return;

  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();

    if (!data.loggedIn) {
      container.innerHTML = `
        <div class="glass-card" style="max-width: 600px; margin: 4rem auto; padding: 3rem; text-align: center;">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.5;">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <h2 style="margin-bottom: 1rem;">Access Denied</h2>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">Please register or log in to view your order history.</p>
          <button class="btn" onclick="openAuthModal('login')">Log In</button>
        </div>
      `;
      return;
    }

    fetchOrderHistory();
  } catch (err) {
    console.error('Orders initialization error:', err);
    container.innerHTML = `<div style="text-align: center; color: #ef4444; padding: 3rem;">Failed to initialize. Please reload page.</div>`;
  }
}

async function fetchOrderHistory() {
  const container = document.getElementById('orders-main-content');
  if (!container) return;

  try {
    const res = await fetch('/api/orders');
    const orders = await res.json();

    if (!res.ok) {
      throw new Error(orders.error || 'Failed to retrieve orders');
    }

    container.innerHTML = `
      <h1 style="font-size: 2.25rem; font-weight: 800; margin-bottom: 1.5rem; background: var(--accent-gradient); -webkit-background-clip: text; -webkit-text-fill-color: transparent; display: inline-block;">My Order History</h1>
      <div class="orders-list"></div>
    `;

    const listEl = container.querySelector('.orders-list');

    if (orders.length === 0) {
      listEl.innerHTML = `
        <div class="glass-card" style="padding: 3rem; text-align: center;">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.4;">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <h3 style="margin-bottom: 0.5rem;">No Orders Placed Yet</h3>
          <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">You haven't made any purchases on AeroTech yet.</p>
          <a href="/" class="btn">Explore Store</a>
        </div>
      `;
      return;
    }

    orders.forEach(order => {
      const card = document.createElement('div');
      card.className = 'order-card glass-card';
      
      const orderDate = new Date(order.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      // Status indicator style
      let statusColor = '#eab308'; // Pending / Processing yellow
      if (order.status === 'Shipped') statusColor = '#3b82f6'; // Blue
      if (order.status === 'Completed') statusColor = '#10b981'; // Green
      if (order.status === 'Cancelled') statusColor = '#ef4444'; // Red

      card.innerHTML = `
        <div class="order-header">
          <div>
            <span class="order-id">Order #${order.id}</span>
            <div class="order-meta-info" style="margin-top: 0.25rem;">
              <span>Placed on: ${orderDate}</span>
            </div>
          </div>
          <span style="font-size: 0.85rem; font-weight: 700; padding: 0.35rem 0.85rem; border-radius: 50px; background: ${statusColor}1a; color: ${statusColor}; border: 1px solid ${statusColor}33;">
            ● ${order.status}
          </span>
        </div>

        <div class="order-body" style="margin: 1.5rem 0;">
          ${order.items.map(item => `
            <div class="order-item-row">
              <div class="order-item-qty-name">
                <span style="color: var(--secondary-color); font-weight: 700; min-width: 25px;">${item.quantity}x</span>
                <span>${item.name}</span>
              </div>
              <span class="order-item-price-sum">$${item.total.toFixed(2)}</span>
            </div>
          `).join('')}
        </div>

        <div class="order-footer">
          <div class="order-address">
            <strong>Delivery Destination:</strong><br>
            ${order.shipping_address}
          </div>
          <div style="text-align: right;">
            <div style="font-size: 0.8rem; color: var(--text-secondary);">Total Paid</div>
            <div class="order-total">$${order.total_amount.toFixed(2)}</div>
          </div>
        </div>
      `;
      listEl.appendChild(card);
    });
  } catch (err) {
    console.error('Fetch order history error:', err);
    container.innerHTML = `<div style="text-align: center; color: #ef4444; padding: 3rem;">Failed to load order history.</div>`;
  }
}
