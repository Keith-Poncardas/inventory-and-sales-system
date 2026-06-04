const { v4: uuidv4 } = require('uuid');
const db = require('../db/knex');

// GET /api/inventory  – list all with product info
async function getAll(req, res) {
  try {
    const { search = '', low_stock } = req.query;

    const query = db('inventory')
      .join('products', 'inventory.product_id', 'products.id')
      .select(
        'inventory.*',
        'products.name',
        'products.sku',
        'products.unit_price',
        'products.cost_price'
      )
      .orderBy('products.name');

    if (search) {
      query.where((b) =>
        b.whereILike('products.name', `%${search}%`)
         .orWhereILike('products.sku', `%${search}%`)
      );
    }

    if (low_stock === 'true') {
      query.whereRaw('inventory.quantity_on_hand <= inventory.reorder_level');
    }

    const items = await query;
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/inventory/adjust  – manual stock adjustment
async function adjust(req, res) {
  const trx = await db.transaction();
  try {
    const { product_id, type, quantity, reference } = req.body;
    const userId = req.user.id;

    const inv = await trx('inventory').where({ product_id }).first();
    if (!inv) {
      await trx.rollback();
      return res.status(404).json({ message: 'Inventory record not found' });
    }

    let newQty = inv.quantity_on_hand;
    if (type === 'IN') newQty += Number(quantity);
    else if (type === 'OUT') newQty -= Number(quantity);
    else if (type === 'ADJUSTMENT') newQty = Number(quantity);

    if (newQty < 0) {
      await trx.rollback();
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    await trx('inventory')
      .where({ product_id })
      .update({ quantity_on_hand: newQty, updated_at: db.fn.now() });

    const [movement] = await trx('stock_movements')
      .insert({
        id: uuidv4(),
        product_id,
        user_id: userId,
        type,
        quantity: Number(quantity),
        reference,
      })
      .returning('*');

    await trx.commit();
    res.status(201).json({ movement, new_quantity: newQty });
  } catch (err) {
    await trx.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/inventory/movements – stock movement log
async function getMovements(req, res) {
  try {
    const { product_id, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const query = db('stock_movements')
      .join('products', 'stock_movements.product_id', 'products.id')
      .join('users', 'stock_movements.user_id', 'users.id')
      .select(
        'stock_movements.*',
        'products.name as product_name',
        'products.sku',
        db.raw("CONCAT(users.first_name, ' ', users.last_name) as user_name")
      )
      .orderBy('stock_movements.created_at', 'desc');

    if (product_id) query.where('stock_movements.product_id', product_id);

    // Separate count query avoids PostgreSQL GROUP BY conflict
    let countQ = db('stock_movements');
    if (product_id) countQ = countQ.where('product_id', product_id);
    const [{ count }] = await countQ.count('id as count');
    const movements = await query.limit(Number(limit)).offset(offset);

    res.json({ movements, total: Number(count), page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getAll, adjust, getMovements };
