/**
 * AgriSmart Database Seeder
 * Populates realistic sample data for college demonstration and evaluation
 */
const bcrypt = require('bcryptjs');
const db = require('./config/database');

console.log('🌱 Starting AgriSmart Demonstration Data Seeding...');

try {
  // Demo farmer credentials
  const demoEmail = 'farmer@agrismart.com';
  const demoPassword = 'Password@123';
  const passwordHash = bcrypt.hashSync(demoPassword, 10);

  // Check if demo user already exists
  let user = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail);

  if (!user) {
    const insertUser = db.prepare(`
      INSERT INTO users (full_name, email, phone, password_hash, farm_location)
      VALUES (?, ?, ?, ?, ?)
    `);
    const res = insertUser.run(
      'Rajesh Kumar',
      demoEmail,
      '+91 98765 43210',
      passwordHash,
      'Warangal, Telangana'
    );
    user = { id: res.lastInsertRowid };
    console.log(`✅ Demo user created: ${demoEmail} (Password: ${demoPassword})`);
  } else {
    console.log(`ℹ️ Demo user already exists with ID: ${user.id}`);
  }

  const userId = user.id;

  // Clear existing records for this user to make seed repeatable
  db.prepare('DELETE FROM expenses WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM tasks WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM fertilizers WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM irrigation WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM crops WHERE user_id = ?').run(userId);
  db.prepare('DELETE FROM farms WHERE user_id = ?').run(userId);

  // 1. Seed Farms
  const insertFarm = db.prepare(`
    INSERT INTO farms (user_id, farm_name, location, area, soil_type, irrigation_type, description)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const farm1 = insertFarm.run(
    userId,
    'Green Valley Farm',
    'Kazipet, Warangal',
    12.5,
    'Clay Loam',
    'Drip Irrigation',
    'Primary fertile land dedicated to paddy rice and commercial cotton cultivation.'
  );

  const farm2 = insertFarm.run(
    userId,
    'Sunrise Agriculture Farm',
    'Hanamkonda, Warangal',
    8.0,
    'Black Soil',
    'Sprinkler System',
    'Upland farm plot with high water retention suitable for maize and chilli.'
  );

  const farm1Id = farm1.lastInsertRowid;
  const farm2Id = farm2.lastInsertRowid;
  console.log(`✅ Seeded 2 Farms: Green Valley Farm (#${farm1Id}) and Sunrise Agriculture Farm (#${farm2Id})`);

  // 2. Seed Crops
  const insertCrop = db.prepare(`
    INSERT INTO crops (
      user_id, farm_id, crop_name, crop_type, season,
      sowing_date, harvest_date, cultivated_area, growth_stage, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const today = new Date();
  const dateStr = (offsetDays) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  };

  const crop1 = insertCrop.run(
    userId, farm1Id, 'Rice (Paddy)', 'Food Grain', 'Kharif',
    dateStr(-45), dateStr(75), 6.0, 'Tillering', 'Growing'
  );

  const crop2 = insertCrop.run(
    userId, farm1Id, 'Cotton', 'Cash Crop', 'Kharif',
    dateStr(-60), dateStr(90), 4.5, 'Square Formation', 'Growing'
  );

  const crop3 = insertCrop.run(
    userId, farm2Id, 'Maize', 'Food Grain', 'Rabi',
    dateStr(-20), dateStr(70), 3.5, 'Vegetative', 'Growing'
  );

  const crop4 = insertCrop.run(
    userId, farm2Id, 'Chilli', 'Horticulture', 'Rabi',
    dateStr(-30), dateStr(60), 2.0, 'Flowering', 'Growing'
  );

  const crop1Id = crop1.lastInsertRowid;
  const crop2Id = crop2.lastInsertRowid;
  const crop3Id = crop3.lastInsertRowid;
  const crop4Id = crop4.lastInsertRowid;
  console.log('✅ Seeded 4 Crops: Rice, Cotton, Maize, Chilli');

  // 3. Seed Irrigation Schedules
  const insertIrrigation = db.prepare(`
    INSERT INTO irrigation (
      user_id, farm_id, crop_id, irrigation_date, irrigation_time,
      water_quantity, method, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertIrrigation.run(userId, farm1Id, crop1Id, dateStr(1), '06:30', 2500, 'Drip Irrigation', 'Scheduled', 'Early morning watering for paddy field plot A.');
  insertIrrigation.run(userId, farm2Id, crop3Id, dateStr(2), '07:00', 1800, 'Sprinkler System', 'Scheduled', 'Maintain root moisture for maize.');
  insertIrrigation.run(userId, farm1Id, crop2Id, dateStr(-2), '06:00', 2000, 'Drip Irrigation', 'Completed', 'Completed on schedule without nozzle blockages.');
  insertIrrigation.run(userId, farm2Id, crop4Id, dateStr(4), '17:30', 1200, 'Micro-Drip', 'Scheduled', 'Evening drip cycle for chilli plot.');
  console.log('✅ Seeded 4 Irrigation schedules (Upcoming and Completed)');

  // 4. Seed Fertilizer Records
  const insertFertilizer = db.prepare(`
    INSERT INTO fertilizers (
      user_id, farm_id, crop_id, fertilizer_name, fertilizer_type,
      quantity, application_date, method, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertFertilizer.run(userId, farm1Id, crop1Id, 'Urea (46% N)', 'Chemical', 50, dateStr(-10), 'Broadcasting', 'Split nitrogen dosage during vegetative stage.');
  insertFertilizer.run(userId, farm1Id, crop2Id, 'DAP (Di-Ammonium Phosphate)', 'Chemical', 40, dateStr(-18), 'Band Placement', 'Basal application for root establishment.');
  insertFertilizer.run(userId, farm2Id, crop4Id, 'Neem Cake & Compost', 'Organic', 75, dateStr(-5), 'Soil Incorporation', 'Organic enrichment and termite deterrence.');
  insertFertilizer.run(userId, farm2Id, crop3Id, 'NPK 19-19-19', 'Biofertilizer', 25, dateStr(-2), 'Foliar Spray', 'Foliar micro-nutrient supplement.');
  console.log('✅ Seeded 4 Fertilizer applications');

  // 5. Seed Farming Tasks
  const insertTask = db.prepare(`
    INSERT INTO tasks (
      user_id, farm_id, crop_id, title, description,
      due_date, priority, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertTask.run(userId, farm1Id, crop1Id, 'Water the rice field', 'Inspect drip lateral pipes and check flow pressure across sector 2.', dateStr(1), 'High', 'Pending');
  insertTask.run(userId, farm1Id, crop2Id, 'Apply fertilizers', 'Prepare secondary booster mix for cotton square development.', dateStr(3), 'Medium', 'Pending');
  insertTask.run(userId, farm2Id, crop4Id, 'Remove weeds', 'Manual weeding along irrigation ridges in the chilli field.', dateStr(2), 'High', 'In Progress');
  insertTask.run(userId, farm1Id, crop1Id, 'Inspect crop health', 'Check underside of leaves for brown planthopper infestation.', dateStr(4), 'Medium', 'Pending');
  insertTask.run(userId, farm2Id, crop3Id, 'Prepare soil for sowing', 'Harrowing and land levelling for next inter-crop patch.', dateStr(-3), 'Low', 'Completed');
  console.log('✅ Seeded 5 Farming Tasks');

  // 6. Seed Expenses
  const insertExpense = db.prepare(`
    INSERT INTO expenses (
      user_id, farm_id, title, category, amount, expense_date, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertExpense.run(userId, farm1Id, 'Certified Basmati Paddy Seeds', 'Seeds', 6800, dateStr(-40), 'Purchased from National Seeds Corporation depot.');
  insertExpense.run(userId, farm1Id, 'Urea & Potash Bags', 'Fertilizers', 8400, dateStr(-25), '5 bags of urea and 2 bags of MOP.');
  insertExpense.run(userId, farm2Id, 'Organic Neem Oil Pest Spray', 'Pesticides', 3200, dateStr(-12), 'Cold pressed neem bio-pesticide spray.');
  insertExpense.run(userId, farm1Id, 'Seasonal Labour - Weeding Crew', 'Labour', 14500, dateStr(-8), '6 farm workers for 4 days of field weeding.');
  insertExpense.run(userId, farm1Id, 'Drip Irrigation Pipe Fittings & Filters', 'Irrigation', 12000, dateStr(-30), 'Replacement disc filters and sub-main connectors.');
  insertExpense.run(userId, farm2Id, 'Tractor Rotavator Tilling Rent', 'Equipment', 7500, dateStr(-35), 'Deep ploughing and bed preparation.');
  insertExpense.run(userId, farm2Id, 'Diesel Fuel for Irrigation Pump', 'Other', 4200, dateStr(-5), '50 litres diesel for backup generator pump.');
  console.log('✅ Seeded 7 Realistic Farm Expenses (Total ~₹56,600)');

  console.log('\n🎉 Demonstration data successfully seeded!');
  console.log('=======================================================');
  console.log('🔑 Login Credentials:');
  console.log(`   Email:    ${demoEmail}`);
  console.log(`   Password: ${demoPassword}`);
  console.log('=======================================================\n');
} catch (error) {
  console.error('❌ Error seeding database:', error);
}

