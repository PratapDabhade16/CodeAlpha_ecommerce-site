const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Simple helper to sleep
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTests() {
  console.log('Starting E-Commerce Integration API Tests...');
  let cookie = '';

  // 1. Fetch products
  try {
    console.log('\n--- Test 1: Fetching Products ---');
    const res = await fetch(`${BASE_URL}/api/products`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const products = await res.json();
    console.log(`Successfully fetched ${products.length} products.`);
    if (products.length === 0) throw new Error('No products in database.');
    console.log(`First product: ${products[0].name} (Price: $${products[0].price}, Stock: ${products[0].stock})`);
  } catch (err) {
    console.error('FAIL: Test 1 failed:', err.message);
    process.exit(1);
  }

  // 2. Fetch single product details
  try {
    console.log('\n--- Test 2: Fetching Single Product Details ---');
    const res = await fetch(`${BASE_URL}/api/products/1`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const product = await res.json();
    console.log(`Successfully fetched product detail: ${product.name}`);
    if (product.id !== 1) throw new Error(`Mismatch id. Expected 1, got ${product.id}`);
  } catch (err) {
    console.error('FAIL: Test 2 failed:', err.message);
    process.exit(1);
  }

  // 3. Register a test user
  const randomSuffix = Math.floor(Math.random() * 10000);
  const testUser = {
    username: `testuser_${randomSuffix}`,
    email: `test_${randomSuffix}@example.com`,
    password: `password_${randomSuffix}`
  };

  try {
    console.log('\n--- Test 3: User Registration ---');
    console.log(`Registering user: ${testUser.username}`);
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP error ${res.status}`);
    console.log('Registration success:', data.message);
    
    // Capture session cookie
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      cookie = setCookie.split(';')[0];
      console.log('Captured Session Cookie successfully.');
    } else {
      throw new Error('No Set-Cookie header returned.');
    }
  } catch (err) {
    console.error('FAIL: Test 3 failed:', err.message);
    process.exit(1);
  }

  // 4. Verify auth session
  try {
    console.log('\n--- Test 4: Verify Auth Session (/api/auth/me) ---');
    const res = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: cookie ? { 'Cookie': cookie } : {}
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const data = await res.json();
    console.log('Session verification result:', data);
    if (!data.loggedIn) throw new Error('Session did not persist. Should be loggedIn: true.');
    if (data.user.username !== testUser.username) throw new Error('Username mismatch in session.');
  } catch (err) {
    console.error('FAIL: Test 4 failed:', err.message);
    process.exit(1);
  }

  // 5. Place an order
  try {
    console.log('\n--- Test 5: Order Processing & Stock Deduction ---');
    // We will buy 2 Keyboards (ID 1)
    const orderPayload = {
      shipping_address: 'Test User, 456 Quantum Drive, Charlotte, NC 28202',
      items: [
        { id: 1, quantity: 2 }
      ]
    };

    console.log('Sending order payload:', orderPayload);
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookie
      },
      body: JSON.stringify(orderPayload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP error ${res.status}`);
    console.log('Order success:', data.message);
    console.log(`Order ID: ${data.orderId}, Grand Total: $${data.total_amount}`);

    // Verify stock deduction
    const prodRes = await fetch(`${BASE_URL}/api/products/1`);
    const product = await prodRes.json();
    console.log(`Product ID 1 new stock level: ${product.stock} (Should be 23, since initial is 25)`);
    if (product.stock !== 23) {
      throw new Error(`Inventory stock deduction incorrect. Expected 23, got ${product.stock}`);
    }
  } catch (err) {
    console.error('FAIL: Test 5 failed:', err.message);
    process.exit(1);
  }

  // 6. View order history
  try {
    console.log('\n--- Test 6: Verify User Order History ---');
    const res = await fetch(`${BASE_URL}/api/orders`, {
      headers: { 'Cookie': cookie }
    });
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    const orders = await res.json();
    console.log(`Successfully fetched order history: ${orders.length} order(s) found.`);
    if (orders.length === 0) throw new Error('Order history is empty but order was placed.');
    console.log('Latest order details:', orders[0]);
  } catch (err) {
    console.error('FAIL: Test 6 failed:', err.message);
    process.exit(1);
  }

  console.log('\n=========================================');
  console.log('SUCCESS: All integration tests passed!');
  console.log('=========================================');
}

runTests();
