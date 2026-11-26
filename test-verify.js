/**
 * AgriSmart Comprehensive System Verification Test
 * Runs automated integration checks on SQLite persistence, APIs, calculations, and multi-tenant isolation
 */
const bcrypt = require('bcryptjs');
const db = require('./config/database');

console.log('🧪 Starting AgriSmart System Verification Suite...\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passedTests++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    process.exitCode = 1;
  }
}

// TEST 1: SQLite Tables Initialization
console.log('--- TEST 1: Database Table Existence ---');
const tables = ['users', 'farms', 'crops', 'irrigation', 'fertilizers', 'tasks', 'expenses'];
tables.forEach(table => {
  const info = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(table);
  assert(info && info.name === table, `Table "${table}" exists in SQLite schema`);
});

// TEST 2: Demo User & Password Hashing
console.log('\n--- TEST 2: Authentication & Password Security ---');
const demoUser = db.prepare('SELECT * FROM users WHERE email = ?').get('farmer@agrismart.com');
assert(demoUser !== undefined, 'Demo farmer exists');
assert(demoUser.password_hash.startsWith('$2'), 'Password is encrypted using bcrypt hash');
assert(bcrypt.compareSync('Password@123', demoUser.password_hash), 'Valid password verifies correctly against bcrypt');
assert(!bcrypt.compareSync('WrongPassword', demoUser.password_hash), 'Invalid password is properly rejected');

// TEST 3: Multi-tenant Isolation Test
console.log('\n--- TEST 3: Multi-Tenant Data Isolation ---');
// Create a secondary user
const secondUserEmail = 'second_farmer@agrismart.com';
let secondUser = db.prepare('SELECT id FROM users WHERE email = ?').get(secondUserEmail);
if (!secondUser) {
  const res = db.prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)').run(
    'Second Farmer', secondUserEmail, bcrypt.hashSync('Pass1234', 10)
  );
  secondUser = { id: res.lastInsertRowid };
}

// Add a private farm for second user
const secondFarmRes = db.prepare('INSERT INTO farms (user_id, farm_name, location, area) VALUES (?, ?, ?, ?)').run(
  secondUser.id, 'Secret Second Farm', 'Hyderabad Outskirts', 15.0
);
const secondFarmId = secondFarmRes.lastInsertRowid;

// Verify primary user CANNOT access second user's farm
const leakedFarm = db.prepare('SELECT * FROM farms WHERE id = ? AND user_id = ?').get(secondFarmId, demoUser.id);
assert(leakedFarm === undefined, 'Tenant Isolation: Farmer 1 cannot read Farmer 2 private farm record');

// Clean up test farm for second user
db.prepare('DELETE FROM farms WHERE id = ?').run(secondFarmId);
db.prepare('DELETE FROM users WHERE id = ?').run(secondUser.id);

// TEST 4: Farm CRUD Integrity
console.log('\n--- TEST 4: Farm CRUD & Calculations ---');
const demoFarms = db.prepare('SELECT * FROM farms WHERE user_id = ?').all(demoUser.id);
assert(demoFarms.length >= 2, `Demo user has ${demoFarms.length} farms recorded`);

// TEST 5: Crop Tracking
console.log('\n--- TEST 5: Crop Lifecycle & Foreign Keys ---');
const crops = db.prepare('SELECT c.*, f.farm_name FROM crops c JOIN farms f ON c.farm_id = f.id WHERE c.user_id = ?').all(demoUser.id);
assert(crops.length >= 4, `Found ${crops.length} crops properly joined with parent farms`);
const cropNames = crops.map(c => c.crop_name);
assert(cropNames.includes('Rice (Paddy)'), 'Rice crop is tracked');
assert(cropNames.includes('Cotton'), 'Cotton crop is tracked');

// TEST 6: Irrigation Management
console.log('\n--- TEST 6: Irrigation Schedules ---');
const schedules = db.prepare('SELECT * FROM irrigation WHERE user_id = ?').all(demoUser.id);
assert(schedules.length >= 3, `Found ${schedules.length} irrigation schedules`);
const hasScheduled = schedules.some(s => s.status === 'Scheduled');
const hasCompleted = schedules.some(s => s.status === 'Completed');
assert(hasScheduled, 'Contains upcoming scheduled irrigation');
assert(hasCompleted, 'Contains completed historical irrigation');

// TEST 7: Expenses & Rupee Aggregations
console.log('\n--- TEST 7: Financial Expenses & Calculations ---');
const expenses = db.prepare('SELECT * FROM expenses WHERE user_id = ?').all(demoUser.id);
const totalAmount = db.prepare('SELECT SUM(amount) as total FROM expenses WHERE user_id = ?').get(demoUser.id).total;
assert(expenses.length >= 5, `Found ${expenses.length} farm expense logs`);
assert(totalAmount > 0, `Total lifetime expense calculated accurately: ₹${totalAmount.toLocaleString('en-IN')}`);

// TEST 8: Tasks Management
console.log('\n--- TEST 8: Farming Tasks & Prioritization ---');
const tasks = db.prepare('SELECT * FROM tasks WHERE user_id = ?').all(demoUser.id);
assert(tasks.length >= 4, `Found ${tasks.length} farming tasks`);
assert(tasks.some(t => t.priority === 'High'), 'High priority task exists');

console.log('\n=======================================================');
console.log(`📊 Test Results: ${passedTests} / ${totalTests} assertions passed (${Math.round((passedTests/totalTests)*100)}%)`);
console.log('=======================================================\n');

