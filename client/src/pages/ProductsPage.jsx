import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  Card, PageHeader, Button, Input, Select, Badge,
  Modal, Spinner, EmptyState, Table, Pagination
} from '../components/ui';

const EMPTY_FORM = { sku: '', name: '', description: '', unit_price: '', cost_price: '', reorder_level: 10 };

function ProductModal({ isOpen, onClose, product, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const editing = !!product;

  useEffect(() => {
    if (product) {
      setForm({
        sku: product.sku,
        name: product.name,
        description: product.description || '',
        unit_price: product.unit_price,
        cost_price: product.cost_price || '',
        reorder_level: product.reorder_level ?? 10,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [product, isOpen]);

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      if (editing) {
        await api.put(`/products/${product.id}`, form);
        toast.success('Product updated');
      } else {
        await api.post('/products', form);
        toast.success('Product created');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving product');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Product' : 'Add Product'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="SKU" required value={form.sku} onChange={set('sku')} placeholder="PRD-001" />
          <Input label="Name" required value={form.name} onChange={set('name')} placeholder="Product name" />
        </div>
        <Input label="Description" value={form.description} onChange={set('description')} placeholder="Optional description" />
        <div className="grid grid-cols-3 gap-3">
          <Input label="Unit Price ($)" type="number" step="0.01" min="0" required value={form.unit_price} onChange={set('unit_price')} placeholder="0.00" />
          <Input label="Cost Price ($)" type="number" step="0.01" min="0" value={form.cost_price} onChange={set('cost_price')} placeholder="0.00" />
          <Input label="Reorder Level" type="number" min="0" value={form.reorder_level} onChange={set('reorder_level')} placeholder="10" />
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" className="flex-1" disabled={loading}>
            {loading ? 'Saving…' : editing ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', { params: { search, page, limit: 10 } });
      setProducts(data.products);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  async function handleDelete(id) {
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete product');
    }
  }

  const columns = [
    { key: 'sku',  label: 'SKU', render: (v) => <span className="text-[#9090b0] font-mono text-xs">{v}</span> },
    { key: 'name', label: 'Name' },
    { key: 'unit_price', label: 'Unit Price', render: (v) => `$${Number(v).toFixed(2)}` },
    { key: 'cost_price',  label: 'Cost',       render: (v) => v ? `$${Number(v).toFixed(2)}` : '—' },
    {
      key: 'quantity_on_hand',
      label: 'Stock',
      render: (v, row) => (
        <Badge variant={v === 0 ? 'danger' : v <= row.reorder_level ? 'warning' : 'success'}>
          {v}
        </Badge>
      ),
    },
    {
      key: 'id',
      label: '',
      render: (_, row) => (
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="ghost" onClick={() => { setEditing(row); setModalOpen(true); }}>
            <Pencil size={14} />
          </Button>
          <Button size="sm" variant="danger" onClick={() => handleDelete(row.id)}>
            <Trash2 size={14} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Manage your product catalog"
        action={
          <Button onClick={() => { setEditing(null); setModalOpen(true); }}>
            <Plus size={16} /> Add Product
          </Button>
        }
      />

      <Card>
        <div className="mb-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9090b0]" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name or SKU…"
              className="w-full pl-9 pr-4 py-2 bg-[#13131f] border border-[#2a2a3d] focus:border-indigo-500 rounded-lg text-sm text-white placeholder:text-[#9090b0] outline-none"
            />
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : products.length === 0 ? (
          <EmptyState
            title="No products found"
            description="Add your first product to get started"
            action={<Button onClick={() => setModalOpen(true)}><Plus size={16} />Add Product</Button>}
          />
        ) : (
          <>
            <Table columns={columns} data={products} />
            <Pagination page={page} total={total} limit={10} onPage={setPage} />
          </>
        )}
      </Card>

      <ProductModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        product={editing}
        onSaved={fetchProducts}
      />
    </>
  );
}
