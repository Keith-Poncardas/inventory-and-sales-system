import { useEffect, useState, useCallback } from 'react';
import { Eye } from 'lucide-react';
import api from '../services/api';
import { Card, PageHeader, Badge, Spinner, EmptyState, Table, Pagination, Modal } from '../components/ui';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);
}

function SaleDetailModal({ saleId, onClose }) {
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!saleId) return;
    setLoading(true);
    api.get(`/sales/${saleId}`).then((r) => setSale(r.data)).finally(() => setLoading(false));
  }, [saleId]);

  return (
    <Modal isOpen={!!saleId} onClose={onClose} title="Sale Details">
      {loading ? (
        <Spinner />
      ) : sale ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-[#9090b0]">Customer</p>
              <p className="text-white">{sale.customer_name || 'Walk-in'}</p>
            </div>
            <div>
              <p className="text-[#9090b0]">Cashier</p>
              <p className="text-white">{sale.cashier_name}</p>
            </div>
            <div>
              <p className="text-[#9090b0]">Payment</p>
              <Badge>{sale.payment_method}</Badge>
            </div>
            <div>
              <p className="text-[#9090b0]">Date</p>
              <p className="text-white">{new Date(sale.sale_date).toLocaleString()}</p>
            </div>
          </div>

          <div className="border-t border-[#2a2a3d] pt-4">
            <p className="text-sm font-medium text-[#e2e2f0] mb-3">Items</p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2a2a3d]">
                  {['Product', 'SKU', 'Qty', 'Unit Price', 'Subtotal'].map((h) => (
                    <th key={h} className="text-left py-2 px-2 text-xs text-[#9090b0] font-medium uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sale.items?.map((item) => (
                  <tr key={item.id} className="border-b border-[#2a2a3d]/50">
                    <td className="py-2 px-2 text-[#e2e2f0]">{item.product_name}</td>
                    <td className="py-2 px-2 text-xs font-mono text-[#9090b0]">{item.sku}</td>
                    <td className="py-2 px-2">{item.quantity}</td>
                    <td className="py-2 px-2">{fmt(item.unit_price)}</td>
                    <td className="py-2 px-2 font-medium">{fmt(item.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-2">
            <div className="text-right">
              <p className="text-sm text-[#9090b0]">Total</p>
              <p className="text-2xl font-bold text-emerald-400">{fmt(sale.total_amount)}</p>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-[#9090b0]">Failed to load sale.</p>
      )}
    </Modal>
  );
}

export default function SalesListPage() {
  const [sales, setSales] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  const fetchSales = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/sales', { params: { page, limit: 10 } });
      setSales(data.sales);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchSales(); }, [fetchSales]);

  const columns = [
    {
      key: 'customer_name',
      label: 'Customer',
      render: (v) => v || <span className="text-[#9090b0]">Walk-in</span>,
    },
    { key: 'cashier_name', label: 'Cashier', render: (v) => <span className="text-[#9090b0]">{v}</span> },
    {
      key: 'total_amount',
      label: 'Total',
      render: (v) => <span className="font-semibold text-emerald-400">{fmt(v)}</span>,
    },
    { key: 'payment_method', label: 'Payment', render: (v) => <Badge>{v}</Badge> },
    {
      key: 'sale_date',
      label: 'Date',
      render: (v) => <span className="text-[#9090b0] text-xs">{new Date(v).toLocaleString()}</span>,
    },
    {
      key: 'id',
      label: '',
      render: (id) => (
        <button onClick={() => setSelectedId(id)} className="text-indigo-400 hover:text-indigo-300 p-1">
          <Eye size={16} />
        </button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Sales"
        subtitle="Complete transaction history"
      />

      <Card>
        {loading ? (
          <Spinner />
        ) : sales.length === 0 ? (
          <EmptyState title="No sales yet" description="Create your first sale" />
        ) : (
          <>
            <Table columns={columns} data={sales} />
            <Pagination page={page} total={total} limit={10} onPage={setPage} />
          </>
        )}
      </Card>

      <SaleDetailModal saleId={selectedId} onClose={() => setSelectedId(null)} />
    </>
  );
}
