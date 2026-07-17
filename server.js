const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { hashPassword, verifyPassword } = require('./auth');

const app = express();
const port = process.env.PORT || 3000;
const dataFile = path.join(__dirname, 'data.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'aurasun_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4'
};

let pool;

async function isPasswordMatch(plainPassword, storedPassword) {
  if (!storedPassword) return false;
  if (storedPassword === plainPassword) return true;
  try {
    return await verifyPassword(plainPassword, storedPassword);
  } catch (error) {
    return false;
  }
}

function readData() {
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({ products: [], users: [], orders: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

function writeData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

async function initializeDatabase() {
  try {
    pool = await mysql.createPool(dbConfig);
    await pool.query('SELECT 1');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        image VARCHAR(255),
        discount BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'customer',
        join_date VARCHAR(50)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_name VARCHAR(255) NOT NULL,
        customer_email VARCHAR(255) NOT NULL,
        items JSON NOT NULL,
        total DECIMAL(10,2) NOT NULL,
        created_at VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'Completed'
      )
    `);

    const [productRows] = await pool.query('SELECT COUNT(*) AS count FROM products');
    if (productRows[0].count === 0) {
      const defaultProducts = [
        { name: 'Customise Printed Bags', price: 35.00, image: 'product_1.png', discount: false },
        { name: 'Custom Printed Paper Bags', price: 18.00, image: 'product_5.png', discount: false },
        { name: 'Eco-Friendly Tote Bags', price: 22.00, image: 'product_6.png', discount: true },
        { name: 'Promotional Gift Bags', price: 26.00, image: 'product_7.png', discount: false },
        { name: 'Luxury Event Bags', price: 30.00, image: 'product_8.png', discount: false }
      ];

      for (const product of defaultProducts) {
        await pool.query('INSERT INTO products (name, price, image, discount) VALUES (?, ?, ?, ?)', [product.name, product.price, product.image, product.discount]);
      }
    }

    const [userRows] = await pool.query('SELECT COUNT(*) AS count FROM users');
    if (userRows[0].count === 0) {
      const adminPasswordHash = await hashPassword('admin');
      await pool.query('INSERT INTO users (name, email, password, role, join_date) VALUES (?, ?, ?, ?, ?)', ['Admin', 'admin@aurasun.com', adminPasswordHash, 'admin', 'Today']);
    }
  } catch (error) {
    pool = null;
    console.warn('MySQL unavailable, falling back to JSON storage:', error.message);
  }
}

function ensureFallbackAdminUser() {
  const data = readData();
  if (!data.users.some((user) => user.email === 'admin@aurasun.com')) {
    data.users.push({
      id: Date.now(),
      name: 'Admin',
      email: 'admin@aurasun.com',
      password: 'admin',
      role: 'admin',
      join_date: new Date().toLocaleDateString()
    });
    writeData(data);
  }
}

initializeDatabase().catch((error) => {
  console.error('Database initialization failed:', error);
}).finally(() => {
  if (!pool) {
    ensureFallbackAdminUser();
  }
});

app.get('/api/products', async (req, res) => {
  try {
    if (pool) {
      try {
        const [rows] = await pool.query('SELECT * FROM products ORDER BY id ASC');
        return res.json(rows);
      } catch (error) {
        pool = null;
      }
    }
    return res.json(readData().products);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { name, price, image, discount } = req.body;
    if (pool) {
      try {
        const [result] = await pool.query('INSERT INTO products (name, price, image, discount) VALUES (?, ?, ?, ?)', [name, price, image, discount]);
        return res.json({ id: result.insertId, name, price, image, discount });
      } catch (error) {
        pool = null;
      }
    }

    const data = readData();
    const product = { id: Date.now(), name, price, image, discount };
    data.products.push(product);
    writeData(data);
    return res.json(product);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { name, price, image, discount } = req.body;
    if (pool) {
      try {
        await pool.query('UPDATE products SET name = ?, price = ?, image = ?, discount = ? WHERE id = ?', [name, price, image, discount, req.params.id]);
        return res.json({ success: true });
      } catch (error) {
        pool = null;
      }
    }

    const data = readData();
    data.products = data.products.map((item) => item.id === Number(req.params.id) ? { ...item, name, price, image, discount } : item);
    writeData(data);
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    if (pool) {
      try {
        await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        return res.json({ success: true });
      } catch (error) {
        pool = null;
      }
    }

    const data = readData();
    data.products = data.products.filter((item) => item.id !== Number(req.params.id));
    writeData(data);
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    if (pool) {
      try {
        const [rows] = await pool.query('SELECT id, name, email, role, join_date FROM users ORDER BY id ASC');
        return res.json(rows);
      } catch (error) {
        pool = null;
      }
    }
    return res.json(readData().users);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    const hashedPassword = await hashPassword(password);

    if (pool) {
      try {
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length) {
          return res.status(409).json({ error: 'Email already exists' });
        }

        const [result] = await pool.query('INSERT INTO users (name, email, password, role, join_date) VALUES (?, ?, ?, ?, ?)', [name, email, hashedPassword, 'customer', new Date().toLocaleDateString()]);
        return res.json({ id: result.insertId, name, email, role: 'customer' });
      } catch (error) {
        pool = null;
      }
    }

    const data = readData();
    if (data.users.some((item) => item.email === email)) {
      return res.status(409).json({ error: 'Email already exists' });
    }

    const user = { id: Date.now(), name, email, password: hashedPassword, role: 'customer', join_date: new Date().toLocaleDateString() };
    data.users.push(user);
    writeData(data);
    return res.json({ id: user.id, name, email, role: 'customer' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (pool) {
      try {
        const [rows] = await pool.query('SELECT id, name, email, role, password FROM users WHERE email = ?', [email]);
        if (rows.length) {
          const user = rows[0];
          const matches = await isPasswordMatch(password, user.password);
          if (matches) {
            return res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
          }
        }
        return res.status(401).json({ error: 'Invalid credentials' });
      } catch (error) {
        pool = null;
      }
    }

    const user = readData().users.find((item) => item.email === email);
    if (user && await isPasswordMatch(password, user.password)) {
      return res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
    }
    return res.status(401).json({ error: 'Invalid credentials' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    if (pool) {
      try {
        const [rows] = await pool.query('SELECT * FROM orders ORDER BY id DESC');
        return res.json(rows);
      } catch (error) {
        pool = null;
      }
    }
    return res.json(readData().orders);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const { customerName, customerEmail, items, total, createdAt, status } = req.body;
    if (pool) {
      try {
        const [result] = await pool.query('INSERT INTO orders (customer_name, customer_email, items, total, created_at, status) VALUES (?, ?, ?, ?, ?, ?)', [customerName, customerEmail, JSON.stringify(items), total, createdAt, status]);
        return res.json({ id: result.insertId });
      } catch (error) {
        pool = null;
      }
    }

    const data = readData();
    const order = { id: Date.now(), customer_name: customerName, customer_email: customerEmail, items, total, created_at: createdAt, status };
    data.orders.push(order);
    writeData(data);
    return res.json({ id: order.id });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
