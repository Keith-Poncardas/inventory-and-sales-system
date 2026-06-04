const { v4: uuidv4 } = require('uuid');
const db = require('../db/knex');

// GET /api/customers
async function getAll(req, res) {
  try {
    const { search = '' } = req.query;
    const query = db('customers').orderBy('created_at', 'desc');
    if (search) {
      query.where((b) =>
        b.whereILike('first_name', `%${search}%`)
         .orWhereILike('last_name', `%${search}%`)
         .orWhereILike('email', `%${search}%`)
         .orWhereILike('phone', `%${search}%`)
      );
    }
    const customers = await query;
    res.json(customers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// GET /api/customers/:id
async function getOne(req, res) {
  try {
    const customer = await db('customers').where({ id: req.params.id }).first();
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// POST /api/customers
async function create(req, res) {
  try {
    const { first_name, last_name, phone, email } = req.body;
    const [customer] = await db('customers')
      .insert({ id: uuidv4(), first_name, last_name, phone, email })
      .returning('*');
    res.status(201).json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// PUT /api/customers/:id
async function update(req, res) {
  try {
    const { first_name, last_name, phone, email } = req.body;
    const [customer] = await db('customers')
      .where({ id: req.params.id })
      .update({ first_name, last_name, phone, email })
      .returning('*');
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

// DELETE /api/customers/:id
async function remove(req, res) {
  try {
    const deleted = await db('customers').where({ id: req.params.id }).del();
    if (!deleted) return res.status(404).json({ message: 'Customer not found' });
    res.json({ message: 'Customer deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getAll, getOne, create, update, remove };
