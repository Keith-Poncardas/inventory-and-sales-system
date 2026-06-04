const { v4: uuidv4 } = require('uuid');
const db = require('../db/knex');

// GET /api/products
async function getAll(req, res) {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const query = db('products')
      .leftJoin('inventory', 'products.id', 'inventory.product_id')
      .select(
        'products.*',
        db.raw('COALESCE(inventory.quantity_on_hand, 0) as quantity_on_hand'),
        db.raw('COALESCE(inventory.reorder_level, 10) as reorder_level')
      )
      .orderBy('products.created_at', 'desc');

    if (search) {
      query.where((b) =>
        b.whereILike('products.name', `%${search}%`)
         .orWhereILike('products.sku', `%${search}%`)
      );
    }

    // Run count as a clean separate query (no SELECT *, no ORDER BY)
    let countQuery = db('products').leftJoin('inventory', 'products.id', 'inventory.product_id');
    if (search) {
      countQuery = countQuery.where((b) =>
        b.whereILike('products.name', `%${search}%`)
         .orWhereILike('products.sku', `%${search}%`)
      );
    }
    const [{ count }] = await countQuery.count('products.id as count');
    const products = await query.limit(Number(limit)).offset(offset);

    res.json({ products, total: Number(count), page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/products/:id
async function getOne(req, res) {
  try {
    const product = await db('products')
      .leftJoin('inventory', 'products.id', 'inventory.product_id')
      .select(
        'products.*',
        db.raw('COALESCE(inventory.quantity_on_hand, 0) as quantity_on_hand'),
        db.raw('COALESCE(inventory.reorder_level, 10) as reorder_level')
      )
      .where('products.id', req.params.id)
      .first();

    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/products
async function create(req, res) {
  try {
    const { sku, name, description, unit_price, cost_price, reorder_level = 10 } = req.body;

    const [product] = await db('products')
      .insert({ id: uuidv4(), sku, name, description, unit_price, cost_price })
      .returning('*');

    // Create corresponding inventory record
    await db('inventory').insert({
      id: uuidv4(),
      product_id: product.id,
      quantity_on_hand: 0,
      reorder_level: Number(reorder_level),
    });

    res.status(201).json(product);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'SKU already exists' });
    }
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/products/:id
async function update(req, res) {
  try {
    const { sku, name, description, unit_price, cost_price, reorder_level } = req.body;

    const [product] = await db('products')
      .where({ id: req.params.id })
      .update({ sku, name, description, unit_price, cost_price, updated_at: db.fn.now() })
      .returning('*');

    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (reorder_level !== undefined) {
      await db('inventory')
        .where({ product_id: req.params.id })
        .update({ reorder_level: Number(reorder_level), updated_at: db.fn.now() });
    }

    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/products/:id
async function remove(req, res) {
  const { id } = req.params;
  try {
    const deleted = await db.transaction(async (trx) => {
      // Verify the product exists first
      const product = await trx('products').where({ id }).first();
      if (!product) return null;

      // Remove dependent rows that use RESTRICT (order matters)
      await trx('stock_movements').where({ product_id: id }).del();
      await trx('sale_items').where({ product_id: id }).del();
      await trx('inventory').where({ product_id: id }).del();

      // Now safe to delete the product
      await trx('products').where({ id }).del();
      return true;
    });

    if (!deleted) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    console.error(err);
    if (err.code === '23001' || err.code === '23503') {
      return res.status(409).json({ message: 'Cannot delete product: it is referenced by other records.' });
    }
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getAll, getOne, create, update, remove };
