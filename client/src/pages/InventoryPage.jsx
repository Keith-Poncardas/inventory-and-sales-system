import { useEffect, useState, useCallback } from 'react';
import { Search, ArrowUp, ArrowDown, SlidersHorizontal, History } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  Card, PageHeader, Button, Badge, Modal, Spinner,
  EmptyState, Table, Select, Input, Pagination
} from '../components/ui';

function AdjustModal({ isOpen, onClose, onSaved }) {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ product_id: '', type: 'IN', quantity: '', reference: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      api.get('/products', { params: { limit: 200 } }).then((r) => setProducts(r.data.products));
    }
  }, [isOpen]);

  function set(field) { return (e) => setForm((f) => ({ ...f, [field]: e.target.value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/inventory/adjust', { ...form, quantity: Number(form.quantity) });
      toast.success('Stock adjusted successfully');
      onSaved();
      onClose();
      setForm({ product_id: '', type: 'IN', quantity: '', reference: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Adjustment failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Stock Adjustment">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Product"
          required
          value={form.product_id}
          onChange={set('product_id')}
        >
          <option value="">Select product…</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
          ))}
        </Select>

        <div className="grid grid-cols-2 gap-3">
          <Select label="Movement Type" value={form.type} onChange={set('type')}>
            <option value="IN">IN – Add stock</option>
            <option value="OUT">OUT – Remove stock</option>
            <option value="ADJUSTMENT">ADJUSTMENT – Set quantity</option>
          </Select>
          <Input label="Quantity" type="number" min="1" required value={form.quantity} onChange={set('quantity')} placeholder="0" />
        </div>

        <Input label="Reference (optional)" value={form.reference} onChange={set('reference')} placeholder="e.g. PO-1234 or Return" />

        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={loading || !form.product_id || !form.quantity}>
            {loading ? 'Saving…' : 'Confirm'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function MovementsModal({ isOpen, onClose }) {
  const [movements, setMovements] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    api.get('/inventory/movements', { params: { page, limit: 10 } })
      .then((r) => { setMovements(r.data.movements); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [isOpen, page]);

  const typeVariant = { IN: 'success', OUT: 'danger', ADJUSTMENT: 'warning' };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Stock Movement Log">
      {loading ? <Spinner /> : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2a2a3d]">
                  {['Product', 'Type', 'Qty', 'Reference', 'By', 'Date'].map((h) => (
                    <th key={h} className="text-left py-2 px-3 text-xs text-[#9090b0] font-medium uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id} className="border-b border-[#2a2a3d]/50">
                    <td className="py-2 px-3 text-[#e2e2f0]">{m.product_name}</td>
                    <td className="py-2 px-3"><Badge variant={typeVariant[m.type]}>{m.type}</Badge></td>
                    <td className="py-2 px-3">{m.quantity}</td>
                    <td className="py-2 px-3 text-[#9090b0] text-xs">{m.reference || '—'}</td>
                    <td className="py-2 px-3 text-[#9090b0] text-xs">{m.user_name}</td>
                    <td className="py-2 px-3 text-[#9090b0] text-xs">{new Date(m.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} limit={10} onPage={setPage} />
        </>
      )}
    </Modal>
  );
}

export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [movementsOpen, setMovementsOpen] = useState(false);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/inventory', { params: { search, low_stock: lowOnly } });
      setInventory(data);
    } finally {
      setLoading(false);
    }
  }, [search, lowOnly]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const columns = [
    { key: 'sku',  label: 'SKU', render: (v) => <span className="font-mono text-xs text-[#9090b0]">{v}</span> },
    { key: 'name', label: 'Product' },
    { key: 'unit_price', label: 'Price', render: (v) => `$${Number(v).toFixed(2)}` },
    {
      key: 'quantity_on_hand',
      label: 'On Hand',
      render: (v, row) => (
        <Badge variant={v === 0 ? 'danger' : v <= row.reorder_level ? 'warning' : 'success'}>
          {v}
        </Badge>
      ),
    },
    { key: 'reorder_level', label: 'Reorder At' },
    {
      key: 'status',
      label: 'Status',
      render: (_, row) =>
        row.quantity_on_hand === 0 ? <Badge variant="danger">Out of Stock</Badge>
        : row.quantity_on_hand <= row.reorder_level ? <Badge variant="warning">Low Stock</Badge>
        : <Badge variant="success">In Stock</Badge>,
    },
  ];

  return (
    <>
      <PageHeader
        title="Inventory"
        subtitle="Track stock levels across all products"
        action={
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setMovementsOpen(true)}>
              <History size={16} /> Movements
            </Button>
            <Button onClick={() => setAdjustOpen(true)}>
              <SlidersHorizontal size={16} /> Adjust Stock
            </Button>
          </div>
        }
      />

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9090b0]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
              className="w-full pl-9 pr-4 py-2 bg-[#13131f] border border-[#2a2a3d] focus:border-indigo-500 rounded-lg text-sm text-white placeholder:text-[#9090b0] outline-none"
            />
          </div>
          <button
            onClick={() => setLowOnly(!lowOnly)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              lowOnly ? 'bg-amber-500/20 text-amber-400' : 'bg-[#2a2a3d] text-[#9090b0] hover:text-white'
            }`}
          >
            Low Stock Only
          </button>
        </div>

        {loading ? (
          <Spinner />
        ) : inventory.length === 0 ? (
          <EmptyState title="No inventory found" description="Adjust your search or add products first" />
        ) : (
          <Table columns={columns} data={inventory} />
        )}
      </Card>

      <AdjustModal isOpen={adjustOpen} onClose={() => setAdjustOpen(false)} onSaved={fetchInventory} />
      <MovementsModal isOpen={movementsOpen} onClose={() => setMovementsOpen(false)} />
    </>
  );
}
