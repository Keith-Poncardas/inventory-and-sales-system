/**
 * Database Migration Script
 * Creates all tables based on the ERD.
 * Run: npm run migrate
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const db = require('./knex');

async function migrate() {
  try {
    console.log('⏳ Running migrations...');

    // Enable UUID extension
    await db.raw('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    // ── users ──────────────────────────────────────────────────────────────
    const hasUsers = await db.schema.hasTable('users');
    if (!hasUsers) {
      await db.schema.createTable('users', (t) => {
        t.uuid('id').primary().defaultTo(db.raw('uuid_generate_v4()'));
        t.string('first_name').notNullable();
        t.string('last_name').notNullable();
        t.string('email').unique().notNullable();
        t.string('password_hash').notNullable();
        t.timestamp('created_at').defaultTo(db.fn.now());
        t.timestamp('updated_at').defaultTo(db.fn.now());
      });
      console.log('  ✅ users table created');
    }

    // ── products ───────────────────────────────────────────────────────────
    const hasProducts = await db.schema.hasTable('products');
    if (!hasProducts) {
      await db.schema.createTable('products', (t) => {
        t.uuid('id').primary().defaultTo(db.raw('uuid_generate_v4()'));
        t.string('sku').unique().notNullable();
        t.string('name').notNullable();
        t.text('description');
        t.decimal('unit_price', 12, 2).notNullable();
        t.decimal('cost_price', 12, 2);
        t.timestamp('created_at').defaultTo(db.fn.now());
        t.timestamp('updated_at').defaultTo(db.fn.now());
      });
      console.log('  ✅ products table created');
    }

    // ── inventory ──────────────────────────────────────────────────────────
    const hasInventory = await db.schema.hasTable('inventory');
    if (!hasInventory) {
      await db.schema.createTable('inventory', (t) => {
        t.uuid('id').primary().defaultTo(db.raw('uuid_generate_v4()'));
        t.uuid('product_id').notNullable().unique().references('id').inTable('products').onDelete('CASCADE');
        t.integer('quantity_on_hand').notNullable().defaultTo(0);
        t.integer('reorder_level').defaultTo(10);
        t.timestamp('updated_at').defaultTo(db.fn.now());
      });
      console.log('  ✅ inventory table created');
    }

    // ── customers ──────────────────────────────────────────────────────────
    const hasCustomers = await db.schema.hasTable('customers');
    if (!hasCustomers) {
      await db.schema.createTable('customers', (t) => {
        t.uuid('id').primary().defaultTo(db.raw('uuid_generate_v4()'));
        t.string('first_name');
        t.string('last_name');
        t.string('phone');
        t.string('email');
        t.timestamp('created_at').defaultTo(db.fn.now());
      });
      console.log('  ✅ customers table created');
    }

    // ── sales ──────────────────────────────────────────────────────────────
    const hasSales = await db.schema.hasTable('sales');
    if (!hasSales) {
      await db.schema.createTable('sales', (t) => {
        t.uuid('id').primary().defaultTo(db.raw('uuid_generate_v4()'));
        t.uuid('customer_id').references('id').inTable('customers').onDelete('SET NULL');
        t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
        t.decimal('total_amount', 12, 2).notNullable();
        t.string('payment_method');
        t.timestamp('sale_date').defaultTo(db.fn.now());
        t.timestamp('created_at').defaultTo(db.fn.now());
      });
      console.log('  ✅ sales table created');
    }

    // ── sale_items ─────────────────────────────────────────────────────────
    const hasSaleItems = await db.schema.hasTable('sale_items');
    if (!hasSaleItems) {
      await db.schema.createTable('sale_items', (t) => {
        t.uuid('id').primary().defaultTo(db.raw('uuid_generate_v4()'));
        t.uuid('sale_id').notNullable().references('id').inTable('sales').onDelete('CASCADE');
        t.uuid('product_id').notNullable().references('id').inTable('products').onDelete('RESTRICT');
        t.integer('quantity').notNullable();
        t.decimal('unit_price', 12, 2).notNullable();
        t.decimal('subtotal', 12, 2).notNullable();
      });
      console.log('  ✅ sale_items table created');
    }

    // ── stock_movements ────────────────────────────────────────────────────
    const hasMovements = await db.schema.hasTable('stock_movements');
    if (!hasMovements) {
      await db.schema.createTable('stock_movements', (t) => {
        t.uuid('id').primary().defaultTo(db.raw('uuid_generate_v4()'));
        t.uuid('product_id').notNullable().references('id').inTable('products').onDelete('RESTRICT');
        t.uuid('user_id').notNullable().references('id').inTable('users').onDelete('RESTRICT');
        t.string('type').notNullable(); // IN | OUT | ADJUSTMENT
        t.integer('quantity').notNullable();
        t.string('reference');
        t.timestamp('created_at').defaultTo(db.fn.now());
      });
      console.log('  ✅ stock_movements table created');
    }

    console.log('\n🎉 All migrations complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  }
}

migrate();
