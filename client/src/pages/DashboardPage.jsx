import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Users, ShoppingCart, TrendingUp, AlertTriangle, Plus } from 'lucide-react';
import api from '../services/api';
import { StatCard, Card, Badge, Spinner } from '../components/ui';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (!data) return <p className="text-[#9090b0]">Failed to load dashboard.</p>;

  const { stats, lowStock, recentSales, salesChart } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-[#9090b0] mt-0.5">Welcome back — here's what's happening today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Package}      label="Total Products"  value={stats.totalProducts}  color="indigo" />
        <StatCard icon={Users}        label="Customers"       value={stats.totalCustomers} color="green" />
        <StatCard icon={ShoppingCart} label="Sales Today"     value={stats.salesToday}     color="amber" />
        <StatCard icon={TrendingUp}   label="Revenue Today"   value={fmt(stats.revenueToday)} color="rose" />
      </div>

      {/* Chart placeholder + low stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales bar chart (lightweight) */}
        <Card className="lg:col-span-2">
          <h2 className="font-semibold text-white mb-4">Sales Last 7 Days</h2>
          {salesChart.length === 0 ? (
            <p className="text-sm text-[#9090b0]">No sales data yet.</p>
          ) : (
            <div className="space-y-2">
              {salesChart.map((row) => {
                const max = Math.max(...salesChart.map((r) => Number(r.revenue)));
                const pct = max > 0 ? (Number(row.revenue) / max) * 100 : 0;
                return (
                  <div key={row.day} className="flex items-center gap-3">
                    <span className="w-14 text-xs text-[#9090b0] text-right shrink-0">{row.day}</span>
                    <div className="flex-1 bg-[#13131f] rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-20 text-xs text-[#e2e2f0] text-right shrink-0">{fmt(row.revenue)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Low stock */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Low Stock Alerts</h2>
            <AlertTriangle size={16} className="text-amber-400" />
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-[#9090b0]">All stock levels are healthy.</p>
          ) : (
            <ul className="space-y-3">
              {lowStock.map((item) => (
                <li key={item.sku} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-[#e2e2f0] truncate">{item.name}</p>
                    <p className="text-xs text-[#9090b0]">{item.sku}</p>
                  </div>
                  <Badge variant={item.quantity_on_hand === 0 ? 'danger' : 'warning'}>
                    {item.quantity_on_hand} left
                  </Badge>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/inventory"
            className="text-xs text-indigo-400 hover:text-indigo-300 mt-4 block"
          >
            View all inventory →
          </Link>
        </Card>
      </div>

      {/* Recent Sales */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Recent Sales</h2>
          <Link to="/sales/new">
            <button className="flex items-center gap-1.5 text-xs bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1.5 rounded-lg transition-colors">
              <Plus size={14} /> New Sale
            </button>
          </Link>
        </div>
        {recentSales.length === 0 ? (
          <p className="text-sm text-[#9090b0]">No sales yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2a2a3d]">
                  {['Customer', 'Cashier', 'Amount', 'Method', 'Date'].map((h) => (
                    <th key={h} className="text-left py-2.5 px-3 text-xs text-[#9090b0] font-medium uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentSales.map((sale) => (
                  <tr key={sale.id} className="border-b border-[#2a2a3d]/50 hover:bg-white/3">
                    <td className="py-2.5 px-3 text-[#e2e2f0]">{sale.customer_name || 'Walk-in'}</td>
                    <td className="py-2.5 px-3 text-[#9090b0]">{sale.cashier_name}</td>
                    <td className="py-2.5 px-3 font-medium text-emerald-400">{fmt(sale.total_amount)}</td>
                    <td className="py-2.5 px-3">
                      <Badge>{sale.payment_method}</Badge>
                    </td>
                    <td className="py-2.5 px-3 text-[#9090b0] text-xs">
                      {new Date(sale.sale_date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Link to="/sales" className="text-xs text-indigo-400 hover:text-indigo-300 mt-4 block">
          View all sales →
        </Link>
      </Card>
    </div>
  );
}
