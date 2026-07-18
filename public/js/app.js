let activeCategory = '';
let searchTimeout = null;

document.addEventListener('DOMContentLoaded', () => {
  initCatalog();
});

function initCatalog() {
  fetchProducts();

  // Category buttons
  const catButtons = document.querySelectorAll('.category-btn');
  catButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      catButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category;
      fetchProducts();
    });
  });

  // Search input
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        fetchProducts(activeCategory, e.target.value.trim());
      }, 300); // 300ms debounce
    });
  }
}

async function fetchProducts(category = activeCategory, search = '') {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  grid.innerHTML = `
    <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-secondary);">
      Loading awesome gear...
    </div>
  `;

  try {
    let url = '/api/products';
    const params = [];
    if (category) params.push(`category=${encodeURIComponent(category)}`);
    if (search) params.push(`search=${encodeURIComponent(search)}`);
    
    if (params.length > 0) {
      url += '?' + params.join('&');
    }

    const res = await fetch(url);
    const products = await res.json();

    if (!res.ok) {
      throw new Error(products.error || 'Failed to fetch products');
    }

    grid.innerHTML = '';

    if (products.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: var(--text-secondary);">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 1rem; opacity: 0.5;">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <p style="font-size: 1.1rem; font-weight: 500;">No products found matching your criteria.</p>
        </div>
      `;
      return;
    }

    products.forEach(p => {
      const card = document.createElement('div');
      card.className = 'product-card glass-card';
      
      const isOutOfStock = p.stock <= 0;
      const priceFormatted = p.price.toFixed(2);
      
      card.innerHTML = `
        <div class="product-image-container">
          <span class="product-category-tag">${p.category}</span>
          <a href="/product.html?id=${p.id}">
            <img src="${p.image_url}" alt="${p.name}" loading="lazy">
          </a>
        </div>
        <div class="product-details">
          <a href="/product.html?id=${p.id}" class="product-title" title="${p.name}">${p.name}</a>
          <p class="product-desc">${p.description}</p>
          <div class="product-meta">
            <span class="product-price">$${priceFormatted}</span>
            ${isOutOfStock 
              ? `<span style="font-size: 0.85rem; font-weight: 600; color: #ef4444;">Out of stock</span>`
              : `<button class="btn btn-add-cart" onclick="event.stopPropagation(); addToCart(${p.id}, '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${p.image_url}')" title="Add to Cart">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                 </button>`
            }
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
  } catch (err) {
    console.error('Error rendering catalog:', err);
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: #ef4444;">
        Failed to load catalog. Please try reloading the page.
      </div>
    `;
  }
}
