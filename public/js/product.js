let currentProduct = null;
let purchaseQty = 1;

document.addEventListener('DOMContentLoaded', () => {
  initProductDetails();
});

function initProductDetails() {
  // Grab product ID from URL query parameters
  const params = new URLSearchParams(window.location.search);
  const productId = parseInt(params.get('id'));

  if (!productId || isNaN(productId)) {
    renderError('Invalid product selection.');
    return;
  }

  fetchProductDetails(productId);

  // Hook global search redirection
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = e.target.value.trim();
        window.location.href = `/?search=${encodeURIComponent(val)}`;
      }
    });
  }
}

async function fetchProductDetails(id) {
  const container = document.getElementById('product-detail-content');
  if (!container) return;

  try {
    const res = await fetch(`/api/products/${id}`);
    const product = await res.json();

    if (!res.ok) {
      throw new Error(product.error || 'Failed to fetch details');
    }

    currentProduct = product;
    renderDetails(product);
  } catch (err) {
    console.error('Fetch product details error:', err);
    renderError('Product not found or system is offline.');
  }
}

function renderError(message) {
  const container = document.getElementById('product-detail-content');
  if (!container) return;
  container.innerHTML = `
    <div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: #ef4444;">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem;">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <p style="font-size: 1.2rem; font-weight: 600;">${message}</p>
      <a href="/" class="btn" style="margin-top: 1.5rem;">Return to Catalog</a>
    </div>
  `;
}

function renderDetails(p) {
  const container = document.getElementById('product-detail-content');
  if (!container) return;

  const isOutOfStock = p.stock <= 0;
  const stockBadge = isOutOfStock 
    ? `<span class="stock-status stock-out">Out of stock</span>`
    : `<span class="stock-status stock-in">${p.stock} Available</span>`;

  container.innerHTML = `
    <!-- Image Box -->
    <div class="product-gallery">
      <div class="product-detail-image-box">
        <img src="${p.image_url}" alt="${p.name}">
      </div>
    </div>
    
    <!-- Info Box -->
    <div class="product-info-box">
      <div>
        <span class="detail-category">${p.category}</span>
        <h1 class="detail-title" style="margin-top: 0.5rem;">${p.name}</h1>
      </div>
      
      <div class="detail-price">
        <span>$${p.price.toFixed(2)}</span>
        ${stockBadge}
      </div>
      
      <p class="detail-desc">${p.description}</p>
      
      ${isOutOfStock 
        ? `<div style="padding: 1rem; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: var(--border-radius-md); text-align: center; color: #ef4444; font-weight: 600;">
            This product is currently sold out. Check back later!
           </div>`
        : `<div class="purchase-section">
            <div class="quantity-picker">
              <button onclick="changeQty(-1)">-</button>
              <span id="qty-val">1</span>
              <button onclick="changeQty(1)">+</button>
            </div>
            <button class="btn" style="flex: 1;" onclick="addProductToCart()">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              Add to Cart
            </button>
           </div>`
      }
    </div>
  `;
}

function changeQty(delta) {
  if (!currentProduct) return;
  const newQty = purchaseQty + delta;
  if (newQty >= 1 && newQty <= currentProduct.stock) {
    purchaseQty = newQty;
    document.getElementById('qty-val').textContent = purchaseQty;
  }
}

function addProductToCart() {
  if (!currentProduct) return;
  addToCart(
    currentProduct.id, 
    currentProduct.name, 
    currentProduct.price, 
    currentProduct.image_url, 
    purchaseQty
  );
  // Reset local state picker
  purchaseQty = 1;
  const qtyVal = document.getElementById('qty-val');
  if (qtyVal) qtyVal.textContent = 1;
}
