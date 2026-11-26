/**
 * AgriSmart Database Configuration
 * SQLite database manager supporting better-sqlite3 and native Node.js SQLite (DatabaseSync)
 */
const path = require('path');
const fs = require('fs');

// Ensure database directory exists
const dbDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, 'agrismart.db');

// Database wrapper class to guarantee identical API across better-sqlite3 and node:sqlite
let db;

try {
  // First attempt to load better-sqlite3 if present
  const BetterSqlite3 = require('better-sqlite3');
  db = new BetterSqlite3(dbPath);
  db.pragma('foreign_keys = ON');
  console.log('[AgriSmart DB] Connected using better-sqlite3 engine.');
} catch (err) {
  // Fall back to Node.js built-in DatabaseSync (Node 22+)
  const { DatabaseSync } = require('node:sqlite');
  const rawDb = new DatabaseSync(dbPath);
  rawDb.exec('PRAGMA foreign_keys = ON;');
  
  // Wrap rawDb to ensure seamless better-sqlite3 syntax compatibility
  db = {
    exec: (sql) => rawDb.exec(sql),
    pragma: (sql) => rawDb.exec(`PRAGMA ${sql}`),
    prepare: (sql) => {
      const stmt = rawDb.prepare(sql);
      return {
        run: (...params) => {
          // If single array passed, spread it
          const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
          return stmt.run(...flatParams);
        },
        get: (...params) => {
          const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
          return stmt.get(...flatParams);
        },
        all: (...params) => {
          const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
          return stmt.all(...flatParams);
        }
      };
    }
  };
  console.log('[AgriSmart DB] Connected using high-performance native SQLite engine.');
}

/**
 * Initialize all database tables if they do not exist
 */
function initDatabase() {
  db.exec(`
    -- 1. Users Table
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      password_hash TEXT NOT NULL,
      farm_location TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. Farms Table
    CREATE TABLE IF NOT EXISTS farms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farm_name TEXT NOT NULL,
      location TEXT NOT NULL,
      area REAL NOT NULL,
      soil_type TEXT,
      irrigation_type TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- 3. Crops Table
    CREATE TABLE IF NOT EXISTS crops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farm_id INTEGER NOT NULL,
      crop_name TEXT NOT NULL,
      crop_type TEXT,
      season TEXT,
      sowing_date TEXT,
      harvest_date TEXT,
      cultivated_area REAL,
      growth_stage TEXT,
      status TEXT DEFAULT 'Growing',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE
    );

    -- 4. Irrigation Schedule Table
    CREATE TABLE IF NOT EXISTS irrigation (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farm_id INTEGER NOT NULL,
      crop_id INTEGER,
      irrigation_date TEXT NOT NULL,
      irrigation_time TEXT,
      water_quantity REAL,
      method TEXT,
      status TEXT DEFAULT 'Scheduled',
      notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
      FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE SET NULL
    );

    -- 5. Fertilizers Table
    CREATE TABLE IF NOT EXISTS fertilizers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farm_id INTEGER NOT NULL,
      crop_id INTEGER,
      fertilizer_name TEXT NOT NULL,
      fertilizer_type TEXT,
      quantity REAL,
      application_date TEXT NOT NULL,
      method TEXT,
      notes TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE CASCADE,
      FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE SET NULL
    );

    -- 6. Tasks Table
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farm_id INTEGER,
      crop_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      due_date TEXT NOT NULL,
      priority TEXT DEFAULT 'Medium',
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE SET NULL,
      FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE SET NULL
    );

    -- 7. Expenses Table
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farm_id INTEGER,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE SET NULL
    );
  `);
  console.log('[AgriSmart DB] All tables verified and ready.');
}

// Auto-initialize when loaded
initDatabase();

module.exports = db;

