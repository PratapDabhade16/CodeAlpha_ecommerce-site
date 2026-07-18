const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
  }
});

// Helper functions to wrap sqlite3 callbacks in Promises
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// Initialize tables and seed data
async function initDb() {
  // Enable foreign keys
  await run('PRAGMA foreign_keys = ON;');

  // Create Users Table
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Products Table
  await run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image_url TEXT,
      category TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Orders Table
  await run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total_amount REAL NOT NULL,
      shipping_address TEXT NOT NULL,
      items_json TEXT NOT NULL,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Seed data if products table is empty
  const countRow = await get('SELECT COUNT(*) as count FROM products');
  if (countRow.count === 0) {
    console.log('Seeding initial products into database...');
    const seedProducts = [
      {
        name: 'Apex Mechanical Keyboard',
        description: 'Premium mechanical keyboard with customizable RGB, linear mechanical switches, and an anodized aluminum frame for maximum durability.',
        price: 149.99,
        image_url: '/images/keyboard.png',
        category: 'Keyboards',
        stock: 25
      },
      {
        name: 'Nova Wireless Gaming Mouse',
        description: 'Ultra-lightweight gaming mouse with a 26,000 DPI optical sensor, 80-hour rechargeable battery life, and zero-latency wireless connectivity.',
        price: 89.99,
        image_url: '/images/mouse.png',
        category: 'Mice',
        stock: 40
      },
      {
        name: 'Horizon Ultrawide Monitor',
        description: '34-inch curved ultra-wide gaming monitor with a 144Hz refresh rate, 1ms response time, and HDR400 for stunning, immersive visuals.',
        price: 499.99,
        image_url: '/images/monitor.png',
        category: 'Monitors',
        stock: 10
      },
      {
        name: 'Spectre ANC Headphones',
        description: 'Over-ear wireless headphones with hybrid active noise cancellation, custom-tuned high-fidelity audio drivers, and up to 45 hours of battery life.',
        price: 249.99,
        image_url: '/images/headphones.png',
        category: 'Audio',
        stock: 15
      },
      {
        name: 'Aero Smartwatch Series 5',
        description: 'Premium fitness and health tracker featuring an Always-On AMOLED touchscreen display, blood oxygen monitoring, and built-in standalone GPS.',
        price: 199.99,
        image_url: '/images/watch.png',
        category: 'Wearables',
        stock: 30
      },
      {
        name: 'Vortex RGB Desk Mat',
        description: 'Extra-large desk pad with a micro-textured premium cloth surface, water-resistant coating, and customizable 360-degree dynamic RGB lighting.',
        price: 39.99,
        image_url: '/images/deskmat.png',
        category: 'Accessories',
        stock: 50
      },
      {
        name: 'Prism Desktop Speakers',
        description: 'Compact USB-powered studio monitor speakers featuring Bluetooth 5.0 wireless playback, dual bass reflex ports, and custom equalizer profiles.',
        price: 129.99,
        image_url: '/images/speakers.png',
        category: 'Audio',
        stock: 20
      },
      {
        name: 'Titan Ergo Gaming Chair',
        description: 'Ergonomic racing-style gaming chair with high-density molded foam cushions, 4D adjustable armrests, and a magnetic memory foam neck pillow.',
        price: 349.99,
        image_url: '/images/chair.png',
        category: 'Furniture',
        stock: 8
      }
    ];

    for (const p of seedProducts) {
      await run(
        `INSERT INTO products (name, description, price, image_url, category, stock) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [p.name, p.description, p.price, p.image_url, p.category, p.stock]
      );
    }
    console.log('Seeding completed successfully!');
  }
}

module.exports = {
  db,
  run,
  get,
  all,
  initDb
};
