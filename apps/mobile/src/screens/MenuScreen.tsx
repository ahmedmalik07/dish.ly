import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, Image, TextInput, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../services/api';
import { useCartStore } from '../stores/useCartStore';

export default function MenuScreen({ route, navigation }: any) {
  const { slug, tableToken } = route.params;
  const [menu, setMenu] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [qty, setQty] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState('');

  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const setRestaurant = useCartStore((s) => s.setRestaurant);

  useEffect(() => {
    loadMenu();
    setRestaurant(slug, tableToken, '');
  }, [slug]);

  const loadMenu = async () => {
    try {
      const res = await api.get(`/r/${slug}/menu`);
      setMenu(res.data);
      if (res.data.categories.length > 0) {
        setActiveCategory(res.data.categories[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openItem = (item: any) => {
    setSelectedItem(item);
    setQty(1);
    setNotes('');
    const defaults: Record<string, string[]> = {};
    for (const c of item.customizations || []) {
      if (c.isRequired && c.options.length > 0) {
        defaults[c.id] = [c.options[0].id];
      }
    }
    setSelectedOptions(defaults);
  };

  const toggleOption = (custId: string, optId: string, type: string) => {
    setSelectedOptions((prev) => {
      const current = prev[custId] || [];
      if (type === 'single') return { ...prev, [custId]: [optId] };
      if (current.includes(optId)) return { ...prev, [custId]: current.filter((id) => id !== optId) };
      return { ...prev, [custId]: [...current, optId] };
    });
  };

  const getPrice = () => {
    if (!selectedItem) return 0;
    let price = selectedItem.price;
    for (const c of selectedItem.customizations || []) {
      for (const optId of selectedOptions[c.id] || []) {
        const opt = c.options.find((o: any) => o.id === optId);
        if (opt) price += opt.priceAdjustment;
      }
    }
    return price * qty;
  };

  const addToCart = () => {
    if (!selectedItem) return;
    const customizations = [];
    for (const c of selectedItem.customizations || []) {
      for (const optId of selectedOptions[c.id] || []) {
        const opt = c.options.find((o: any) => o.id === optId);
        if (opt) customizations.push({ name: c.name, option: opt.name, price: opt.priceAdjustment });
      }
    }
    addItem({
      id: `${selectedItem.id}-${Date.now()}`,
      menuItemId: selectedItem.id,
      name: selectedItem.name,
      price: selectedItem.price,
      quantity: qty,
      customizations,
      specialNotes: notes,
      imageUrl: selectedItem.imageUrl,
    });
    setSelectedItem(null);
  };

  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#ff6b35" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.restaurantName}>{menu?.restaurant?.name}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Cart')} style={styles.cartBtn}>
          <Text style={styles.cartText}>Cart ({cartCount})</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryBar} contentContainerStyle={styles.categoryContent}>
        {menu?.categories?.map((cat: any) => (
          <TouchableOpacity
            key={cat.id}
            onPress={() => setActiveCategory(cat.id)}
            style={[styles.categoryPill, activeCategory === cat.id && styles.categoryPillActive]}
          >
            <Text style={[styles.categoryText, activeCategory === cat.id && styles.categoryTextActive]}>{cat.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.menuList} contentContainerStyle={{ padding: 16, gap: 12 }}>
        {menu?.categories?.map((cat: any) => (
          <View key={cat.id}>
            <Text style={styles.categoryTitle}>{cat.name}</Text>
            {cat.items.map((item: any) => (
              <TouchableOpacity key={item.id} onPress={() => openItem(item)} style={styles.itemCard}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
                  <Text style={styles.itemPrice}>${item.price.toFixed(2)}</Text>
                </View>
                <TouchableOpacity onPress={() => openItem(item)} style={styles.addBtn}>
                  <Text style={styles.addBtnText}>+</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Item Modal */}
      <Modal visible={!!selectedItem} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              {selectedItem?.imageUrl && (
                <Image source={{ uri: selectedItem.imageUrl }} style={styles.modalImage} />
              )}
              <View style={styles.modalBody}>
                <Text style={styles.modalTitle}>{selectedItem?.name}</Text>
                <Text style={styles.modalDesc}>{selectedItem?.description}</Text>

                {selectedItem?.customizations?.map((cust: any) => (
                  <View key={cust.id} style={{ marginTop: 16 }}>
                    <Text style={styles.custTitle}>{cust.name} {cust.isRequired && <Text style={{ color: 'red' }}>*</Text>}</Text>
                    {cust.options.map((opt: any) => {
                      const isSelected = (selectedOptions[cust.id] || []).includes(opt.id);
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          onPress={() => toggleOption(cust.id, opt.id, cust.type)}
                          style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                        >
                          <Text>{opt.name}</Text>
                          {opt.priceAdjustment > 0 && <Text style={styles.optPrice}>+${opt.priceAdjustment.toFixed(2)}</Text>}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}

                <Text style={{ marginTop: 16, fontWeight: '600' }}>Special Requests</Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Any special requests?"
                  style={styles.notesInput}
                  multiline
                />

                <View style={styles.qtyRow}>
                  <TouchableOpacity onPress={() => setQty(Math.max(1, qty - 1))} style={styles.qtyBtn}>
                    <Text style={{ fontSize: 18 }}>-</Text>
                  </TouchableOpacity>
                  <Text style={{ fontSize: 18, fontWeight: '600' }}>{qty}</Text>
                  <TouchableOpacity onPress={() => setQty(Math.min(20, qty + 1))} style={styles.qtyBtn}>
                    <Text style={{ fontSize: 18 }}>+</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={addToCart} style={styles.addToCartBtn}>
                  <Text style={styles.addToCartText}>Add to Cart — ${getPrice().toFixed(2)}</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setSelectedItem(null)} style={styles.closeModalBtn}>
                  <Text style={{ color: '#666' }}>Close</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  restaurantName: { fontSize: 18, fontWeight: 'bold' },
  cartBtn: { backgroundColor: '#ff6b35', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  cartText: { color: '#fff', fontWeight: '600', fontSize: 12 },
  categoryBar: { maxHeight: 50, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  categoryContent: { paddingHorizontal: 12, gap: 8, alignItems: 'center' },
  categoryPill: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f5f5f5', marginVertical: 8 },
  categoryPillActive: { backgroundColor: '#ff6b35' },
  categoryText: { fontSize: 13, fontWeight: '500', color: '#666' },
  categoryTextActive: { color: '#fff' },
  menuList: { flex: 1 },
  categoryTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12, marginTop: 8 },
  itemCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  itemInfo: { flex: 1, marginRight: 12 },
  itemName: { fontSize: 15, fontWeight: '600' },
  itemDesc: { fontSize: 13, color: '#888', marginTop: 2 },
  itemPrice: { fontSize: 14, fontWeight: '700', color: '#ff6b35', marginTop: 4 },
  addBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#ff6b35', alignItems: 'center', justifyContent: 'center' },
  addBtnText: { color: '#fff', fontSize: 20, fontWeight: 'bold', lineHeight: 22 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '85%' },
  modalImage: { width: '100%', height: 200 },
  modalBody: { padding: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold' },
  modalDesc: { fontSize: 14, color: '#666', marginTop: 4 },
  custTitle: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  optionRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 8, marginBottom: 6 },
  optionRowSelected: { borderColor: '#ff6b35', backgroundColor: '#fff5f0' },
  optPrice: { fontSize: 13, color: '#888' },
  notesInput: { borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 8, padding: 12, marginTop: 8, height: 80, textAlignVertical: 'top' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginTop: 20 },
  qtyBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center' },
  addToCartBtn: { backgroundColor: '#ff6b35', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  addToCartText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  closeModalBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 8 },
});
