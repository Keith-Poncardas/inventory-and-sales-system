import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Search } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Card, PageHeader, Button, Select, Badge } from '../components/ui';

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n || 0);
}

export default function NewSalePage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [productSearch, setProductSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/products', { params: { limit: 200 } }).then((r) => setProducts(r.data.products));
    api.get('/customers').then((r) => setCustomers(r.data));
  }, []);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(productSearch.toLowerCase())
  );

  function addToCart(product) {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product_id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        quantity: 1,
        unit_price: Number(product.unit_price),
        max: product.quantity_on_hand,
      }];
    });
  }

  function updateQty(productId, qty) {
    setCartItems((prev) =>
      prev.map((i) => i.product_id === productId ? { ...i, quantity: qty } : i)
    );
  }

  function removeItem(productId) {
    setCartItems((prev) => prev.filter((i) => i.product_id !== productId));
  }

  const total = cartItems.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);

  async function handleSubmit() {
    if (cartItems.length === 0) {
      toast.error('Add at least one item');
      return;
    }
    setLoading(true);
    try {
      await api.post('/sales', {
        customer_id: customerId || undefined,
        payment_method: paymentMethod,
        items: cartItems.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
      });
      toast.success('Sale completed!');
      navigate('/sales');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete sale');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader title="New Sale" subtitle="Create a new sale transaction" />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Product selector */}
        <div className="lg:col-span-3 space-y-4">
          <Card>
            <p className="text-sm font-medium text-[#e2e2f0] mb-3">Select Products</p>
            <div className="relative mb-3">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9090b0]" />
              <input
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products…"
                className="w-full pl-9 pr-4 py-2 bg-[#13131f] border border-[#2a2a3d] focus:border-indigo-500 rounded-lg text-sm text-white placeholder:text-[#9090b0] outline-none"
              />
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredProducts.length === 0 ? (
                <p className="text-sm text-[#9090b0] text-center py-4">No products found</p>
              ) : filteredProducts.map((p) => (
                <div
                  key={p.id}
                  onClick={() => p.quantity_on_hand > 0 && addToCart(p)}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                    p.quantity_on_hand === 0
                      ? 'border-[#2a2a3d] opacity-40 cursor-not-allowed'
                      : 'border-[#2a2a3d] hover:border-indigo-500/50 hover:bg-white/3 cursor-pointer'
                  }`}
                >
                  <div>
                    <p className="text-sm font-medium text-[#e2e2f0]">{p.name}</p>
                    <p className="text-xs text-[#9090b0]">{p.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-white">{fmt(p.unit_price)}</p>
                    <Badge variant={p.quantity_on_hand === 0 ? 'danger' : p.quantity_on_hand <= p.reorder_level ? 'warning' : 'success'}>
                      {p.quantity_on_hand} in stock
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Cart / Order Summary */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <p className="text-sm font-medium text-[#e2e2f0] mb-3">Cart</p>
            {cartItems.length === 0 ? (
              <p className="text-sm text-[#9090b0] text-center py-6">No items added</p>
            ) : (
              <div className="space-y-3 mb-4">
                {cartItems.map((item) => (
                  <div key={item.product_id} className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[#e2e2f0] truncate">{item.name}</p>
                      <p className="text-xs text-[#9090b0]">{fmt(item.unit_price)} each</p>
                    </div>
                    <input
                      type="number"
                      min="1"
                      max={item.max}
                      value={item.quantity}
                      onChange={(e) => updateQty(item.product_id, Number(e.target.value))}
                      className="w-16 bg-[#13131f] border border-[#2a2a3d] rounded-lg px-2 py-1 text-sm text-white text-center outline-none"
                    />
                    <p className="w-16 text-sm font-medium text-right text-white shrink-0">
                      {fmt(item.unit_price * item.quantity)}
                    </p>
                    <button onClick={() => removeItem(item.product_id)} className="text-rose-400 hover:text-rose-300 shrink-0">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[#2a2a3d] pt-4 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-[#9090b0]">Total</span>
                <span className="text-2xl font-bold text-emerald-400">{fmt(total)}</span>
              </div>

              <Select
                label="Customer (optional)"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">Walk-in customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.first_name} {c.last_name}
                  </option>
                ))}
              </Select>

              <Select
                label="Payment Method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {['Cash', 'Card', 'GCash', 'Bank Transfer', 'Other'].map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>

              <Button
                className="w-full justify-center"
                onClick={handleSubmit}
                disabled={loading || cartItems.length === 0}
              >
                {loading ? 'Processing…' : `Complete Sale · ${fmt(total)}`}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
