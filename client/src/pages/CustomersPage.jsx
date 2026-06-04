import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { Card, PageHeader, Button, Input, Modal, Spinner, EmptyState, Table } from '../components/ui';

const EMPTY_FORM = { first_name: '', last_name: '', email: '', phone: '' };

function CustomerModal({ isOpen, onClose, customer, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const editing = !!customer;

  useEffect(() => {
    setForm(customer ? {
      first_name: customer.first_name || '',
      last_name: customer.last_name || '',
      email: customer.email || '',
      phone: customer.phone || '',
    } : EMPTY_FORM);
  }, [customer, isOpen]);

  function set(field) { return (e) => setForm((f) => ({ ...f, [field]: e.target.value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      if (editing) {
        await api.put(`/customers/${customer.id}`, form);
        toast.success('Customer updated');
      } else {
        await api.post('/customers', form);
        toast.success('Customer created');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving customer');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Customer' : 'Add Customer'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="First Name" value={form.first_name} onChange={set('first_name')} placeholder="John" />
          <Input label="Last Name" value={form.last_name} onChange={set('last_name')} placeholder="Doe" />
        </div>
        <Input label="Email" type="email" value={form.email} onChange={set('email')} placeholder="john@example.com" />
        <Input label="Phone" value={form.phone} onChange={set('phone')} placeholder="+1 555 0000" />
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

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/customers', { params: { search } });
      setCustomers(data);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  async function handleDelete(id) {
    if (!confirm('Delete this customer?')) return;
    try {
      await api.delete(`/customers/${id}`);
      toast.success('Customer deleted');
      fetchCustomers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete customer');
    }
  }

  const columns = [
    { key: 'first_name', label: 'First Name' },
    { key: 'last_name',  label: 'Last Name' },
    { key: 'email',  label: 'Email',  render: (v) => v || '—' },
    { key: 'phone',  label: 'Phone',  render: (v) => v || '—' },
    {
      key: 'created_at',
      label: 'Added',
      render: (v) => new Date(v).toLocaleDateString(),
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
        title="Customers"
        subtitle="Manage your customer base"
        action={
          <Button onClick={() => { setEditing(null); setModalOpen(true); }}>
            <Plus size={16} /> Add Customer
          </Button>
        }
      />

      <Card>
        <div className="mb-4">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9090b0]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or phone…"
              className="w-full pl-9 pr-4 py-2 bg-[#13131f] border border-[#2a2a3d] focus:border-indigo-500 rounded-lg text-sm text-white placeholder:text-[#9090b0] outline-none"
            />
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : customers.length === 0 ? (
          <EmptyState
            title="No customers yet"
            description="Add your first customer"
            action={<Button onClick={() => setModalOpen(true)}><Plus size={16} />Add Customer</Button>}
          />
        ) : (
          <Table columns={columns} data={customers} />
        )}
      </Card>

      <CustomerModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        customer={editing}
        onSaved={fetchCustomers}
      />
    </>
  );
}
