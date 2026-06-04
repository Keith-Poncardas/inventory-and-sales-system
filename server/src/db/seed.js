/**
 * Seed Script – adds demo data after migration.
 * Run: npm run seed
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./knex');

async function seed() {
  try {
    console.log('⏳ Seeding database...');

    // ── user ─────────────────────────────────────────────────────────────
    const password = await bcrypt.hash('password123', 10);
    const userId = uuidv4();
    await db('users').insert({
      id: userId,
      first_name: 'Admin',
      last_name: 'User',
      email: 'admin@example.com',
      password_hash: password,
    }).onConflict('email').ignore();
    console.log('  ✅ Demo user: admin@example.com / password123');

    // ── products & inventory ──────────────────────────────────────────────
    const products = [
      { sku: 'PRD-001', name: 'Wireless Mouse',   unit_price: 29.99, cost_price: 12.00 },
      { sku: 'PRD-002', name: 'Mechanical Keyboard', unit_price: 89.99, cost_price: 40.00 },
      { sku: 'PRD-003', name: 'USB-C Hub',         unit_price: 49.99, cost_price: 18.00 },
      { sku: 'PRD-004', name: 'Monitor Stand',     unit_price: 39.99, cost_price: 15.00 },
      { sku: 'PRD-005', name: 'Webcam 1080p',      unit_price: 69.99, cost_price: 28.00 },
    ];

    for (const p of products) {
      const pid = uuidv4();
      await db('products').insert({ id: pid, ...p }).onConflict('sku').ignore();
      const inserted = await db('products').where('sku', p.sku).first();
      await db('inventory').insert({
        id: uuidv4(),
        product_id: inserted.id,
        quantity_on_hand: Math.floor(Math.random() * 50) + 5,
        reorder_level: 10,
      }).onConflict('product_id').ignore();
    }
    console.log('  ✅ 5 products + inventory records seeded');

    // ── customers ─────────────────────────────────────────────────────────
    await db('customers').insert([
      { id: uuidv4(), first_name: 'John', last_name: 'Doe',   email: 'john@example.com', phone: '555-0001' },
      { id: uuidv4(), first_name: 'Jane', last_name: 'Smith', email: 'jane@example.com', phone: '555-0002' },
    ]).onConflict().ignore();
    console.log('  ✅ 2 customers seeded');

    console.log('\n🎉 Seed complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
}

seed();
