const { v4: uuidv4 } = require('uuid');
const db = require('../db/knex');

// GET /api/sales
async function getAll(req, res) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const query = db('sales')
      .leftJoin('customers', 'sales.customer_id', 'customers.id')
      .join('users', 'sales.user_id', 'users.id')
      .select(
        'sales.*',
        db.raw("CONCAT(customers.first_name, ' ', customers.last_name) as customer_name"),
        db.raw("CONCAT(users.first_name, ' ', users.last_name) as cashier_name")
      )
      .orderBy('sales.created_at', 'desc');

    const [{ count }] = await db('sales').count('id as count');
    const sales = await query.limit(Number(limit)).offset(offset);

    res.json({ sales, total: Number(count), page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/sales/:id
async function getOne(req, res) {
  try {
    const sale = await db('sales')
      .leftJoin('customers', 'sales.customer_id', 'customers.id')
      .join('users', 'sales.user_id', 'users.id')
      .select(
        'sales.*',
        db.raw("CONCAT(customers.first_name, ' ', customers.last_name) as customer_name"),
        'customers.email as customer_email',
        'customers.phone as customer_phone',
        db.raw("CONCAT(users.first_name, ' ', users.last_name) as cashier_name")
      )
      .where('sales.id', req.params.id)
      .first();

    if (!sale) return res.status(404).json({ message: 'Sale not found' });

    const items = await db('sale_items')
      .join('products', 'sale_items.product_id', 'products.id')
      .select('sale_items.*', 'products.name as product_name', 'products.sku')
      .where('sale_items.sale_id', req.params.id);

    res.json({ ...sale, items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/sales  – create sale + items + decrement inventory (transaction)
async function create(req, res) {
  const trx = await db.transaction();
  try {
    const { customer_id, payment_method, items } = req.body;
    const userId = req.user.id;

    if (!items || items.length === 0) {
      await trx.rollback();
      return res.status(400).json({ message: 'Sale must have at least one item' });
    }

    // Validate stock & compute total
    let totalAmount = 0;
    const enrichedItems = [];

    for (const item of items) {
      const product = await trx('products').where({ id: item.product_id }).first();
      if (!product) {
        await trx.rollback();
        return res.status(404).json({ message: `Product ${item.product_id} not found` });
      }

      const inv = await trx('inventory').where({ product_id: item.product_id }).first();
      if (!inv || inv.quantity_on_hand < item.quantity) {
        await trx.rollback();
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }

      const subtotal = Number(product.unit_price) * Number(item.quantity);
      totalAmount += subtotal;
      enrichedItems.push({
        product,
        quantity: item.quantity,
        unit_price: product.unit_price,
        subtotal,
      });
    }

    // Create the sale header
    const saleId = uuidv4();
    const [sale] = await trx('sales')
      .insert({
        id: saleId,
        customer_id: customer_id || null,
        user_id: userId,
        total_amount: totalAmount,
        payment_method,
        sale_date: db.fn.now(),
      })
      .returning('*');

    // Insert sale items, decrement inventory, record movements
    for (const e of enrichedItems) {
      await trx('sale_items').insert({
        id: uuidv4(),
        sale_id: saleId,
        product_id: e.product.id,
        quantity: e.quantity,
        unit_price: e.unit_price,
        subtotal: e.subtotal,
      });

      await trx('inventory')
        .where({ product_id: e.product.id })
        .decrement('quantity_on_hand', e.quantity)
        .update({ updated_at: db.fn.now() });

      await trx('stock_movements').insert({
        id: uuidv4(),
        product_id: e.product.id,
        user_id: userId,
        type: 'OUT',
        quantity: e.quantity,
        reference: `SALE-${saleId.slice(0, 8).toUpperCase()}`,
      });
    }

    await trx.commit();
    res.status(201).json(sale);
  } catch (err) {
    await trx.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getAll, getOne, create };
