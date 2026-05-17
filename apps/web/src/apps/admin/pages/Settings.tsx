import { useEffect, useState, useRef } from 'react';
import api from '../../../shared/lib/api';
import { useAuthStore } from '../../../shared/stores/useAuthStore';
import { Save, Upload, Loader2 } from 'lucide-react';

export default function Settings() {
  const { restaurant, setAuth, token, user } = useAuthStore();
  const [settings, setSettings] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await api.get('/manager/settings');
      setSettings(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('type', 'logo');

      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSettings((s: any) => ({ ...s, logoUrl: res.data.url }));
      setMessage('Logo uploaded successfully');
    } catch (err: any) {
      setMessage(err.response?.data?.error?.message || 'Failed to upload logo');
    } finally {
      setUploading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    setMessage('');
    try {
      await api.patch('/manager/settings', settings);
      setMessage('Settings saved successfully');
      setAuth(token!, user!, { ...restaurant, ...settings });
    } catch (err) {
      setMessage('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field: string, value: any) => {
    setSettings((s: any) => ({ ...s, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Restaurant Settings</h1>

      {message && (
        <div className={`p-3 rounded-xl text-sm ${message.includes('success') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {message}
        </div>
      )}

      {/* Logo Upload */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="font-semibold mb-4">Restaurant Logo</h2>
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-xl bg-gray-100 overflow-hidden flex items-center justify-center border border-gray-200">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="w-full h-full object-cover" />
            ) : (
              <span className="text-gray-400 text-xs">No logo</span>
            )}
          </div>
          <div>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {uploading ? 'Uploading...' : 'Upload Logo'}
            </button>
            <p className="text-xs text-gray-500 mt-1">JPEG, PNG, or WebP. Max 5MB.</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold">Basic Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Restaurant Name</label>
            <input value={settings.name || ''} onChange={(e) => updateField('name', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
            <input value={settings.slug || ''} disabled className="w-full p-2.5 border border-gray-200 rounded-lg bg-gray-50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input value={settings.phone || ''} onChange={(e) => updateField('phone', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input value={settings.address || ''} onChange={(e) => updateField('address', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold">Branding</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Primary Color</label>
            <div className="flex gap-2">
              <input type="color" value={settings.primaryColor || '#ff6b35'} onChange={(e) => updateField('primaryColor', e.target.value)} className="w-12 h-10 rounded border border-gray-200" />
              <input value={settings.primaryColor || '#ff6b35'} onChange={(e) => updateField('primaryColor', e.target.value)} className="flex-1 p-2.5 border border-gray-200 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
            <select value={settings.currency || 'USD'} onChange={(e) => updateField('currency', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg">
              <option>USD</option><option>EUR</option><option>GBP</option><option>CAD</option><option>AUD</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold">Financial</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tax Rate (%)</label>
            <input type="number" step="0.01" value={(settings.taxRate || 0) * 100} onChange={(e) => updateField('taxRate', parseFloat(e.target.value) / 100)} className="w-full p-2.5 border border-gray-200 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Service Charge (%)</label>
            <input type="number" step="0.01" value={(settings.serviceChargeRate || 0) * 100} onChange={(e) => updateField('serviceChargeRate', parseFloat(e.target.value) / 100)} className="w-full p-2.5 border border-gray-200 rounded-lg" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold">Features</h2>
        <div className="space-y-3">
          {[
            { key: 'callWaiter', label: 'Call Waiter' },
            { key: 'preOrdering', label: 'Pre-ordering' },
            { key: 'reservations', label: 'Reservations' },
            { key: 'splitBill', label: 'Split Bill' },
          ].map((feature) => (
            <label key={feature.key} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:bg-gray-50 cursor-pointer">
              <span className="text-sm font-medium">{feature.label}</span>
              <input
                type="checkbox"
                checked={settings.settings?.features?.[feature.key] || false}
                onChange={(e) => {
                  const newSettings = { ...settings };
                  if (!newSettings.settings) newSettings.settings = {};
                  if (!newSettings.settings.features) newSettings.settings.features = {};
                  newSettings.settings.features[feature.key] = e.target.checked;
                  setSettings(newSettings);
                }}
                className="w-5 h-5 accent-primary"
              />
            </label>
          ))}
        </div>
      </div>

      <button
        onClick={saveSettings}
        disabled={saving}
        className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white font-semibold rounded-lg disabled:opacity-50"
      >
        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </div>
  );
}
