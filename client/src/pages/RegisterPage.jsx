import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Package } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function set(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created!');
      navigate('/dashboard');
    } catch (err) {
      if (err.response?.data?.errors) {
        const errs = {};
        err.response.data.errors.forEach((e) => { errs[e.path] = e.msg; });
        setErrors(errs);
      } else {
        setErrors({ general: err.response?.data?.message || 'Registration failed' });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#13131f] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-500 rounded-2xl mb-4">
            <Package size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create Account</h1>
          <p className="text-[#9090b0] text-sm mt-1">Get started with Inventra</p>
        </div>

        <div className="bg-[#1e1e2e] border border-[#2a2a3d] rounded-2xl p-8">
          {errors.general && (
            <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-sm">
              {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[['first_name', 'First Name'], ['last_name', 'Last Name']].map(([field, label]) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-[#e2e2f0] mb-1.5">{label}</label>
                  <input
                    required
                    value={form[field]}
                    onChange={set(field)}
                    placeholder={label}
                    className={`w-full bg-[#13131f] border rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-[#9090b0] outline-none transition-colors ${errors[field] ? 'border-rose-500' : 'border-[#2a2a3d] focus:border-indigo-500'}`}
                  />
                  {errors[field] && <p className="text-xs text-rose-400 mt-1">{errors[field]}</p>}
                </div>
              ))}
            </div>

            {[['email', 'Email', 'email', 'you@example.com'], ['password', 'Password', 'password', '6+ characters']].map(([field, label, type, ph]) => (
              <div key={field}>
                <label className="block text-sm font-medium text-[#e2e2f0] mb-1.5">{label}</label>
                <input
                  type={type}
                  required
                  value={form[field]}
                  onChange={set(field)}
                  placeholder={ph}
                  className={`w-full bg-[#13131f] border rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-[#9090b0] outline-none transition-colors ${errors[field] ? 'border-rose-500' : 'border-[#2a2a3d] focus:border-indigo-500'}`}
                />
                {errors[field] && <p className="text-xs text-rose-400 mt-1">{errors[field]}</p>}
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg transition-colors mt-2"
            >
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-[#9090b0] mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-400 hover:text-indigo-300">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
