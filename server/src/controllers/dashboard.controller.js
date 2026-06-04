const db = require('../db/knex');

// GET /api/dashboard
async function getDashboard(req, res) {
  try {
    // Total products
    const [{ count: totalProducts }] = await db('products').count('id as count');

    // Total customers
    const [{ count: totalCustomers }] = await db('customers').count('id as count');

    // Today's sales
    const [{ count: salesToday, sum: revenueToday }] = await db('sales')
      .whereRaw("sale_date::date = CURRENT_DATE")
      .count('id as count')
      .sum('total_amount as sum');

    // Total revenue (all time)
    const [{ sum: totalRevenue }] = await db('sales').sum('total_amount as sum');

    // Low stock items
    const lowStock = await db('inventory')
      .join('products', 'inventory.product_id', 'products.id')
      .select('products.name', 'products.sku', 'inventory.quantity_on_hand', 'inventory.reorder_level')
      .whereRaw('inventory.quantity_on_hand <= inventory.reorder_level')
      .orderBy('inventory.quantity_on_hand')
      .limit(5);

    // Recent sales (last 5)
    const recentSales = await db('sales')
      .leftJoin('customers', 'sales.customer_id', 'customers.id')
      .join('users', 'sales.user_id', 'users.id')
      .select(
        'sales.id',
        'sales.total_amount',
        'sales.payment_method',
        'sales.sale_date',
        db.raw("COALESCE(CONCAT(customers.first_name, ' ', customers.last_name), 'Walk-in') as customer_name"),
        db.raw("CONCAT(users.first_name, ' ', users.last_name) as cashier_name")
      )
      .orderBy('sales.sale_date', 'desc')
      .limit(5);

    // Sales last 7 days for chart
    const salesChart = await db.raw(`
      SELECT
        TO_CHAR(sale_date::date, 'Mon DD') as day,
        COUNT(id) as sales_count,
        COALESCE(SUM(total_amount), 0) as revenue
      FROM sales
      WHERE sale_date >= NOW() - INTERVAL '7 days'
      GROUP BY sale_date::date
      ORDER BY sale_date::date
    `);

    res.json({
      stats: {
        totalProducts: Number(totalProducts),
        totalCustomers: Number(totalCustomers),
        salesToday: Number(salesToday),
        revenueToday: Number(revenueToday) || 0,
        totalRevenue: Number(totalRevenue) || 0,
      },
      lowStock,
      recentSales,
      salesChart: salesChart.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getDashboard };
