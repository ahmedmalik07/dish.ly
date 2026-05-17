import { useEffect, useState, useRef } from 'react';
import api from '../../../shared/lib/api';
import { useAuthStore } from '../../../shared/stores/useAuthStore';
import { Plus, Pencil, Loader2, Upload, UtensilsCrossed } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  items: any[];
}

export default function MenuManagement() {
  const { restaurant } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [newCategory, setNewCategory] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newItem, setNewItem] = useState({
    name: '', description: '', price: '', categoryId: '',
    preparationTime: '15', allergens: '', dietaryTags: '', imageUrl: '',
  });

  useEffect(() => {
    loadMenu();
  }, [restaurant?.slug]);

  const loadMenu = async () => {
    if (!restaurant?.slug) return;
    try {
      const res = await api.get(`/r/${restaurant.slug}/menu`);
      setCategories(res.data.categories);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addCategory = async () => {
    try {
      await api.post('/menu/categories', { name: newCategory });
      setNewCategory('');
      setShowCategoryForm(false);
      loadMenu();
    } catch (err) {
      console.error(err);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('type', 'menu');
      const res = await api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setNewItem((prev) => ({ ...prev, imageUrl: res.data.url }));
    } catch (err) {
      console.error(err);
    } finally {
      setUploadingImage(false);
    }
  };

  const addItem = async () => {
    try {
      const payload: any = {
        name: newItem.name,
        description: newItem.description,
        price: parseFloat(newItem.price),
        categoryId: newItem.categoryId,
        preparationTime: parseInt(newItem.preparationTime),
        allergens: newItem.allergens.split(',').map((s) => s.trim()).filter(Boolean),
        dietaryTags: newItem.dietaryTags.split(',').map((s) => s.trim()).filter(Boolean),
        imageUrl: newItem.imageUrl,
      };

      if (editingItem) {
        await api.patch(`/menu/items/${editingItem.id}`, payload);
        setEditingItem(null);
      } else {
        await api.post('/menu/items', payload);
      }

      setNewItem({ name: '', description: '', price: '', categoryId: '', preparationTime: '15', allergens: '', dietaryTags: '', imageUrl: '' });
      setShowItemForm(false);
      loadMenu();
    } catch (err) {
      console.error(err);
    }
  };

  const startEdit = (item: any) => {
    setEditingItem(item);
    setNewItem({
      name: item.name,
      description: item.description || '',
      price: item.price.toString(),
      categoryId: item.categoryId,
      preparationTime: item.preparationTime?.toString() || '15',
      allergens: (item.allergens || []).join(', '),
      dietaryTags: (item.dietaryTags || []).join(', '),
      imageUrl: item.imageUrl || '',
    });
    setShowItemForm(true);
  };

  const toggleAvailability = async (itemId: string, current: boolean) => {
    try {
      await api.patch(`/menu/items/${itemId}`, { isAvailable: !current });
      loadMenu();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Menu Management</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowCategoryForm(true)} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50">
            <Plus className="w-4 h-4" /> Category
          </button>
          <button onClick={() => { setEditingItem(null); setNewItem({ name: '', description: '', price: '', categoryId: '', preparationTime: '15', allergens: '', dietaryTags: '', imageUrl: '' }); setShowItemForm(true); }} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-orange-600">
            <Plus className="w-4 h-4" /> Item
          </button>
        </div>
      </div>

      {showCategoryForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold mb-3">New Category</h3>
          <div className="flex gap-2">
            <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Category name" className="flex-1 p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-primary" />
            <button onClick={addCategory} className="px-4 py-2 bg-primary text-white rounded-lg font-medium">Add</button>
            <button onClick={() => setShowCategoryForm(false)} className="px-4 py-2 border border-gray-200 rounded-lg">Cancel</button>
          </div>
        </div>
      )}

      {showItemForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold">{editingItem ? 'Edit Item' : 'New Menu Item'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} placeholder="Item name" className="p-2.5 border border-gray-200 rounded-lg" />
            <input value={newItem.price} onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} placeholder="Price" type="number" step="0.01" className="p-2.5 border border-gray-200 rounded-lg" />
            <select value={newItem.categoryId} onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })} className="p-2.5 border border-gray-200 rounded-lg">
              <option value="">Select category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={newItem.preparationTime} onChange={(e) => setNewItem({ ...newItem, preparationTime: e.target.value })} placeholder="Prep time (min)" type="number" className="p-2.5 border border-gray-200 rounded-lg" />
            <input value={newItem.allergens} onChange={(e) => setNewItem({ ...newItem, allergens: e.target.value })} placeholder="Allergens (comma separated)" className="p-2.5 border border-gray-200 rounded-lg" />
            <input value={newItem.dietaryTags} onChange={(e) => setNewItem({ ...newItem, dietaryTags: e.target.value })} placeholder="Dietary tags (comma separated)" className="p-2.5 border border-gray-200 rounded-lg" />
          </div>

          {/* Image Upload */}
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200">
              {newItem.imageUrl ? (
                <img src={newItem.imageUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <UtensilsCrossed className="w-6 h-6 text-gray-300" />
              )}
            </div>
            <div>
              <input type="file" ref={fileInputRef} accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} disabled={uploadingImage} className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium disabled:opacity-50">
                {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploadingImage ? 'Uploading...' : 'Upload Photo'}
              </button>
            </div>
          </div>

          <textarea value={newItem.description} onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} placeholder="Description" className="w-full p-2.5 border border-gray-200 rounded-lg" rows={2} />
          <div className="flex gap-2">
            <button onClick={addItem} className="px-4 py-2 bg-primary text-white rounded-lg font-medium">{editingItem ? 'Save Changes' : 'Add Item'}</button>
            <button onClick={() => setShowItemForm(false)} className="px-4 py-2 border border-gray-200 rounded-lg">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold">{cat.name}</h2>
              <span className="text-xs text-gray-500">{cat.items.length} items</span>
            </div>
            <div className="divide-y divide-gray-100">
              {cat.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <UtensilsCrossed className="w-5 h-5 text-gray-300" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-500">${item.price.toFixed(2)} • {item.preparationTime} min</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleAvailability(item.id, item.isAvailable)}
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        item.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.isAvailable ? 'Available' : 'Unavailable'}
                    </button>
                    <button onClick={() => startEdit(item)} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded">
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {cat.items.length === 0 && (
                <p className="p-4 text-gray-400 text-sm text-center">No items in this category</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
