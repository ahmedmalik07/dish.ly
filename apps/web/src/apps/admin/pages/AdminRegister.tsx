import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../../shared/lib/api';
import { useAuthStore } from '../../../shared/stores/useAuthStore';

export default function AdminRegister() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [form, setForm] = useState({
    name: '',
    slug: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    address: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/auth/restaurant/register', form);
      const { access_token, staff, restaurant } = res.data;
      setAuth(access_token, staff, restaurant);
      navigate('/admin/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">dishly</h1>
          <p className="text-gray-500">Register your restaurant</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Restaurant Name</label>
              <input name="name" required value={form.name} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="The Burger Joint" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">URL Slug</label>
              <input name="slug" required value={form.slug} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="the-burger-joint" pattern="[a-z0-9-]+" />
              <p className="text-xs text-gray-400 mt-1">Lowercase letters, numbers, and hyphens only</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input name="firstName" required value={form.firstName} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="John" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input name="lastName" value={form.lastName} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="Doe" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input name="email" type="email" required value={form.email} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="you@restaurant.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input name="password" type="password" required minLength={8} value={form.password} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="••••••••" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input name="address" value={form.address} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="123 Main St" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input name="phone" value={form.phone} onChange={handleChange} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" placeholder="+1-555-0123" />
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button type="submit" disabled={loading} className="w-full bg-primary text-white font-semibold py-2.5 rounded-lg disabled:opacity-50">
              {loading ? 'Creating...' : 'Create Restaurant'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-4">
            Already have an account?{' '}
            <Link to="/admin" className="text-primary font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
