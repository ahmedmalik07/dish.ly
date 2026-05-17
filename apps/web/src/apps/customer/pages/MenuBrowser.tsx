import { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../../../shared/lib/api';
import { useCartStore } from '../../../shared/stores/useCartStore';
import { ShoppingCart, Plus, Minus, X, ChevronRight, UtensilsCrossed } from 'lucide-react';

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  allergens: string[];
  dietaryTags: string[];
  preparationTime: number;
  customizations: Customization[];
}

interface Customization {
  id: string;
  name: string;
  type: 'single' | 'multiple';
  isRequired: boolean;
  options: { id: string; name: string; priceAdjustment: number }[];
}

interface Category {
  id: string;
  name: string;
  sortOrder: number;
  items: MenuItem[];
}

export default function MenuBrowser() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurant, setRestaurant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [itemQty, setItemQty] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string[]>>({});
  const [specialNotes, setSpecialNotes] = useState('');
  const [showCart, setShowCart] = useState(false);
  const cartItems = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const categoryRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    async function loadMenu() {
      try {
        const res = await api.get(`/r/${slug}/menu`);
        setRestaurant(res.data.restaurant);
        setCategories(res.data.categories);
        if (res.data.categories.length > 0) {
          setActiveCategory(res.data.categories[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadMenu();
  }, [slug]);

  const handleCategoryClick = (catId: string) => {
    setActiveCategory(catId);
    categoryRefs.current[catId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openItem = (item: MenuItem) => {
    setSelectedItem(item);
    setItemQty(1);
    setSpecialNotes('');
    const defaults: Record<string, string[]> = {};
    for (const c of item.customizations) {
      if (c.isRequired && c.options.length > 0) {
        defaults[c.id] = [c.options[0].id];
      }
    }
    setSelectedOptions(defaults);
  };

  const toggleOption = (custId: string, optId: string, type: string) => {
    setSelectedOptions((prev) => {
      const current = prev[custId] || [];
      if (type === 'single') {
        return { ...prev, [custId]: [optId] };
      }
      if (current.includes(optId)) {
        return { ...prev, [custId]: current.filter((id) => id !== optId) };
      }
      return { ...prev, [custId]: [...current, optId] };
    });
  };

  const getItemPrice = () => {
    if (!selectedItem) return 0;
    let price = selectedItem.price;
    for (const c of selectedItem.customizations) {
      const opts = selectedOptions[c.id] || [];
      for (const optId of opts) {
        const opt = c.options.find((o) => o.id === optId);
        if (opt) price += opt.priceAdjustment;
      }
    }
    return price * itemQty;
  };

  const addToCart = () => {
    if (!selectedItem) return;
    const customizations = [];
    for (const c of selectedItem.customizations) {
      const opts = selectedOptions[c.id] || [];
      for (const optId of opts) {
        const opt = c.options.find((o) => o.id === optId);
        if (opt) {
          customizations.push({
            customizationId: c.id,
            optionId: opt.id,
            name: c.name,
            option: opt.name,
            price: opt.priceAdjustment,
          });
        }
      }
    }
    addItem({
      id: `${selectedItem.id}-${Date.now()}`,
      menuItemId: selectedItem.id,
      name: selectedItem.name,
      price: selectedItem.price,
      quantity: itemQty,
      customizations,
      specialNotes,
      imageUrl: selectedItem.imageUrl,
    });
    setSelectedItem(null);
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="h-20 bg-gray-200 animate-pulse" />
        <div className="flex gap-2 px-4 py-4 overflow-x-auto">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 w-24 bg-gray-200 rounded-full animate-pulse flex-shrink-0" />
          ))}
        </div>
        <div className="px-4 space-y-4 mt-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex gap-4 bg-white rounded-xl p-4 animate-pulse">
              <div className="w-24 h-24 bg-gray-200 rounded-lg flex-shrink-0" />
              <div className="flex-1 space-y-3">
                <div className="h-5 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-full" />
                <div className="h-5 bg-gray-200 rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      {/* Header with restaurant branding */}
      <div className="sticky top-0 z-30 bg-white shadow-sm">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-3">
            {restaurant?.logoUrl ? (
              <img src={restaurant.logoUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: restaurant?.primaryColor || '#ff6b35' }}>
                <UtensilsCrossed className="w-4 h-4 text-white" />
              </div>
            )}
            <div>
              <h1 className="font-bold text-lg leading-tight">{restaurant?.name}</h1>
              <p className="text-xs text-gray-500">Table {useCartStore.getState().tableNumber || searchParams.get('table')}</p>
            </div>
          </div>
          <button onClick={() => setShowCart(true)} className="relative p-2 bg-gray-100 rounded-full">
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 px-4 py-3 overflow-x-auto no-scrollbar border-t border-gray-100">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryClick(cat.id)}
              className={`px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
                activeCategory === cat.id
                  ? 'text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              style={activeCategory === cat.id ? { backgroundColor: restaurant?.primaryColor || '#ff6b35' } : {}}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Items */}
      <div className="px-4 py-6 space-y-10">
        {categories.map((cat) => (
          <div key={cat.id} ref={(el) => (categoryRefs.current[cat.id] = el)}>
            <h2 className="text-xl font-bold mb-4 text-gray-800">{cat.name}</h2>
            <div className="grid grid-cols-1 gap-4">
              {cat.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => openItem(item)}
                  className="flex gap-4 bg-white rounded-xl p-4 shadow-sm text-left hover:shadow-md transition-shadow active:scale-[0.99]"
                >
                  <div className="w-24 h-24 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <UtensilsCrossed className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-gray-900">{item.name}</h3>
                      <p className="text-sm text-gray-500 line-clamp-2 mt-1">{item.description}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {item.dietaryTags.map((tag) => (
                          <span key={tag} className="text-[10px] px-2 py-0.5 bg-green-50 text-green-700 rounded-full font-medium">
                            {tag}
                          </span>
                        ))}
                        {item.allergens.map((a) => (
                          <span key={a} className="text-[10px] px-2 py-0.5 bg-red-50 text-red-600 rounded-full font-medium">
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-bold text-lg" style={{ color: restaurant?.primaryColor || '#ff6b35' }}>
                        ${item.price.toFixed(2)}
                      </span>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: restaurant?.primaryColor || '#ff6b35' }}>
                        <Plus className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Item Detail Bottom Sheet */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedItem(null)} />
          <div className="relative bg-white rounded-t-3xl max-h-[85vh] overflow-y-auto" style={{ animation: 'slideUp 0.25s ease-out' }}>
            {selectedItem.imageUrl && (
              <div className="relative h-56">
                <img src={selectedItem.imageUrl} alt={selectedItem.name} className="w-full h-full object-cover rounded-t-3xl" />
                <button onClick={() => setSelectedItem(null)} className="absolute top-4 right-4 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}
            {!selectedItem.imageUrl && (
              <div className="flex items-center justify-between px-4 pt-4">
                <h2 className="font-bold text-xl">{selectedItem.name}</h2>
                <button onClick={() => setSelectedItem(null)} className="p-2 bg-gray-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            <div className="p-5 space-y-5">
              <div>
                <p className="text-gray-600">{selectedItem.description}</p>
                {selectedItem.allergens.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {selectedItem.allergens.map((a) => (
                      <span key={a} className="text-xs px-3 py-1 bg-red-50 text-red-600 rounded-full font-medium">
                        Contains {a}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {selectedItem.customizations.map((cust) => (
                <div key={cust.id}>
                  <h3 className="font-bold text-gray-900 mb-3">
                    {cust.name} {cust.isRequired && <span className="text-red-500">*</span>}
                  </h3>
                  <div className="space-y-2">
                    {cust.options.map((opt) => {
                      const isSelected = (selectedOptions[cust.id] || []).includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center justify-between p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                            isSelected 
                              ? 'border-primary bg-orange-50' 
                              : 'border-gray-100 hover:border-gray-200'
                          }`}
                          style={isSelected ? { borderColor: restaurant?.primaryColor || '#ff6b35' } : {}}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type={cust.type === 'single' ? 'radio' : 'checkbox'}
                              name={cust.id}
                              checked={isSelected}
                              onChange={() => toggleOption(cust.id, opt.id, cust.type)}
                              className="w-5 h-5 accent-primary"
                            />
                            <span className="font-medium">{opt.name}</span>
                          </div>
                          {opt.priceAdjustment > 0 && (
                            <span className="text-sm text-gray-500 font-medium">+${opt.priceAdjustment.toFixed(2)}</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div>
                <h3 className="font-bold text-gray-900 mb-2">Special Requests</h3>
                <textarea
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder="Any special requests?"
                  className="w-full p-3.5 border-2 border-gray-100 rounded-xl text-sm focus:outline-none focus:border-primary transition-colors"
                  style={{ '--tw-border-opacity': 1 } as any}
                  rows={2}
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-4 bg-gray-100 rounded-full px-2 py-1">
                  <button onClick={() => setItemQty(Math.max(1, itemQty - 1))} className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center">
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-bold text-lg w-6 text-center">{itemQty}</span>
                  <button onClick={() => setItemQty(Math.min(20, itemQty + 1))} className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button
                  onClick={addToCart}
                  className="flex-1 ml-4 text-white font-bold py-3.5 rounded-xl shadow-lg active:scale-[0.98] transition-transform"
                  style={{ backgroundColor: restaurant?.primaryColor || '#ff6b35' }}
                >
                  Add — ${getItemPrice().toFixed(2)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Slide-out */}
      {showCart && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCart(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl flex flex-col" style={{ animation: 'slideInRight 0.25s ease-out' }}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-bold text-xl">Your Order <span className="text-gray-400 font-normal">(Table {useCartStore.getState().tableNumber})</span></h2>
              <button onClick={() => setShowCart(false)} className="p-2 bg-gray-100 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {cartItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <ShoppingCart className="w-16 h-16 mb-3 opacity-30" />
                  <p className="text-lg">Your cart is empty</p>
                  <button onClick={() => setShowCart(false)} className="mt-4 text-primary font-semibold">Browse Menu</button>
                </div>
              ) : (
                <div className="space-y-5">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-3 border-b border-gray-100 pb-4">
                      <div className="w-16 h-16 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                            <UtensilsCrossed className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900">{item.name}</h3>
                        {item.customizations.length > 0 && (
                          <p className="text-xs text-gray-500 mt-0.5">{item.customizations.map((c) => c.option).join(', ')}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => useCartStore.getState().updateQuantity(item.id, item.quantity - 1)}
                            className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-sm font-semibold w-4 text-center">{item.quantity}</span>
                          <button
                            onClick={() => useCartStore.getState().updateQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">${((item.price + item.customizations.reduce((s, c) => s + c.price, 0)) * item.quantity).toFixed(2)}</p>
                        <button onClick={() => useCartStore.getState().removeItem(item.id)} className="text-red-500 text-xs mt-1 hover:underline">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="border-t border-gray-100 p-5 space-y-3 bg-gray-50">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal</span>
                  <span>${useCartStore.getState().getSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Tax</span>
                  <span>${useCartStore.getState().getTax(restaurant?.taxRate || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg pt-2 border-t border-gray-200">
                  <span>Total</span>
                  <span>${useCartStore.getState().getTotal(restaurant?.taxRate || 0).toFixed(2)}</span>
                </div>
                <button
                  onClick={() => { setShowCart(false); navigate('/checkout'); }}
                  className="w-full text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                  style={{ backgroundColor: restaurant?.primaryColor || '#ff6b35' }}
                >
                  Checkout <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
