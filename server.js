const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const dbModule = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session Setup
app.use(session({
  secret: 'ecommerce-secret-key-129837',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24, // 24 hours
    httpOnly: true,
    secure: false // Set to true if running over HTTPS
  }
}));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Helper middleware to check if user is authenticated
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    next();
  } else {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
  }
}

// ==========================================
// AUTHENTICATION API
// ==========================================

// Register a new user
app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }

  if (username.length < 3 || password.length < 6) {
    return res.status(400).json({ error: 'Username must be at least 3 chars; password at least 6 chars.' });
  }

  try {
    // Check if user already exists
    const existingUser = await dbModule.get(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username.toLowerCase(), email.toLowerCase()]
    );

    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Insert user
    const result = await dbModule.run(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username.toLowerCase(), email.toLowerCase(), passwordHash]
    );

    // Set session
    req.session.userId = result.id;
    req.session.username = username;

    res.status(201).json({
      message: 'Registration successful',
      user: { id: result.id, username, email }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'An error occurred during registration.' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const user = await dbModule.get(
      'SELECT * FROM users WHERE username = ?',
      [username.toLowerCase()]
    );

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    // Set session
    req.session.userId = user.id;
    req.session.username = user.username;

    res.json({
      message: 'Login successful',
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'An error occurred during login.' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout session destroy error:', err);
      return res.status(500).json({ error: 'Failed to log out.' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful' });
  });
});

// Get current user details
app.get('/api/auth/me', async (req, res) => {
  if (req.session && req.session.userId) {
    try {
      const user = await dbModule.get(
        'SELECT id, username, email FROM users WHERE id = ?',
        [req.session.userId]
      );
      if (user) {
        return res.json({ loggedIn: true, user });
      }
    } catch (err) {
      console.error('Session user fetch error:', err);
    }
  }
  res.json({ loggedIn: false });
});

// ==========================================
// PRODUCTS API
// ==========================================

// Get all products (with optional filtering)
app.get('/api/products', async (req, res) => {
  const { category, search } = req.query;
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }

  if (search) {
    sql += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  try {
    const products = await dbModule.all(sql, params);
    res.json(products);
  } catch (error) {
    console.error('Fetch products error:', error);
    res.status(500).json({ error: 'Failed to retrieve products.' });
  }
});

// Get product details
app.get('/api/products/:id', async (req, res) => {
  const productId = parseInt(req.params.id);
  if (isNaN(productId)) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }

  try {
    const product = await dbModule.get('SELECT * FROM products WHERE id = ?', [productId]);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    console.error('Fetch product details error:', error);
    res.status(500).json({ error: 'Failed to retrieve product details.' });
  }
});

// ==========================================
// ORDERS API
// ==========================================

// Create a new order
app.post('/api/orders', requireAuth, async (req, res) => {
  const { shipping_address, items } = req.body;

  if (!shipping_address) {
    return res.status(400).json({ error: 'Shipping address is required.' });
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item.' });
  }

  try {
    // We will validate inventory and construct detailed order items JSON in a single db transaction flow
    // In SQLite, to avoid race conditions, we can serialize operations or query/update in a transaction
    await dbModule.run('BEGIN TRANSACTION');

    let totalAmount = 0;
    const orderItemsDetails = [];

    for (const item of items) {
      const product = await dbModule.get(
        'SELECT id, name, price, stock FROM products WHERE id = ?',
        [item.id]
      );

      if (!product) {
        await dbModule.run('ROLLBACK');
        return res.status(404).json({ error: `Product with ID ${item.id} not found.` });
      }

      if (product.stock < item.quantity) {
        await dbModule.run('ROLLBACK');
        return res.status(400).json({ 
          error: `Insufficient stock for product "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}` 
        });
      }

      // Deduct stock
      const newStock = product.stock - item.quantity;
      await dbModule.run(
        'UPDATE products SET stock = ? WHERE id = ?',
        [newStock, product.id]
      );

      const itemTotal = product.price * item.quantity;
      totalAmount += itemTotal;

      orderItemsDetails.push({
        id: product.id,
        name: product.name,
        quantity: item.quantity,
        price: product.price,
        total: itemTotal
      });
    }

    // Insert order
    const itemsJson = JSON.stringify(orderItemsDetails);
    const orderResult = await dbModule.run(
      'INSERT INTO orders (user_id, total_amount, shipping_address, items_json, status) VALUES (?, ?, ?, ?, ?)',
      [req.session.userId, totalAmount, shipping_address, itemsJson, 'Processing']
    );

    await dbModule.run('COMMIT');

    res.status(201).json({
      message: 'Order placed successfully!',
      orderId: orderResult.id,
      total_amount: totalAmount,
      items: orderItemsDetails
    });
  } catch (error) {
    await dbModule.run('ROLLBACK');
    console.error('Order processing error:', error);
    res.status(500).json({ error: 'Failed to process order. Please try again.' });
  }
});

// Get user orders history
app.get('/api/orders', requireAuth, async (req, res) => {
  try {
    const orders = await dbModule.all(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
      [req.session.userId]
    );

    // Parse items_json before sending to frontend
    const formattedOrders = orders.map(order => {
      try {
        order.items = JSON.parse(order.items_json);
      } catch (e) {
        order.items = [];
      }
      delete order.items_json;
      return order;
    });

    res.json(formattedOrders);
  } catch (error) {
    console.error('Fetch orders error:', error);
    res.status(500).json({ error: 'Failed to retrieve order history.' });
  }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Initialize database and start server
dbModule.initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});
