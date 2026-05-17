import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCartStore } from '../stores/useCartStore';
import api from '../services/api';

export default function CheckoutScreen({ navigation }: any) {
  const items = useCartStore((s) => s.items);
  const tableToken = useCartStore((s) => s.tableToken);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTax = useCartStore((s) => s.getTax);
  const getTotal = useCartStore((s) => s.getTotal);
  const tipAmount = useCartStore((s) => s.tipAmount);
  const clearCart = useCartStore((s) => s.clearCart);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash'>('cash');
  const [loading, setLoading] = useState(false);

  const taxRate = 0.0825;
  const subtotal = getSubtotal();
  const tax = getTax(taxRate);
  const total = getTotal(taxRate);

  const placeOrder = async () => {
    setLoading(true);
    try {
      const orderItems = items.map((item) => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        selectedCustomizations: item.customizations.map((c) => ({
          customizationId: 'custom-' + c.name,
          optionId: 'opt-' + c.option,
        })),
        specialNotes: item.specialNotes || '',
      }));

      const res = await api.post('/orders', {
        tableToken,
        customerName: name,
        customerPhone: phone,
        items: orderItems,
        tipAmount,
        specialInstructions: instructions,
        paymentMethod,
      });

      clearCart();
      navigation.replace('OrderTracking', { orderId: res.data.order.id, sessionId: res.data.order.sessionId });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ fontSize: 16, color: '#ff6b35' }}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.summaryBox}>
            {items.map((item) => (
              <View key={item.id} style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{item.quantity}x {item.name}</Text>
                <Text style={styles.summaryValue}>${((item.price + item.customizations.reduce((s, c) => s + c.price, 0)) * item.quantity).toFixed(2)}</Text>
              </View>
            ))}
            <View style={[styles.summaryRow, { marginTop: 8, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 8 }]}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>${subtotal.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tax</Text>
              <Text style={styles.summaryValue}>${tax.toFixed(2)}</Text>
            </View>
            {tipAmount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tip</Text>
                <Text style={styles.summaryValue}>${tipAmount.toFixed(2)}</Text>
              </View>
            )}
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { fontWeight: 'bold' }]}>Total</Text>
              <Text style={[styles.summaryValue, { fontWeight: 'bold' }]}>${total.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Details</Text>
          <TextInput style={styles.input} placeholder="Name (optional)" value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Special Instructions</Text>
          <TextInput style={[styles.input, { height: 80 }]} placeholder="Any special requests?" value={instructions} onChangeText={setInstructions} multiline />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <View style={styles.paymentRow}>
            <TouchableOpacity onPress={() => setPaymentMethod('card')} style={[styles.paymentBtn, paymentMethod === 'card' && styles.paymentBtnActive]}>
              <Text style={[styles.paymentText, paymentMethod === 'card' && styles.paymentTextActive]}>Pay with Card</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setPaymentMethod('cash')} style={[styles.paymentBtn, paymentMethod === 'cash' && styles.paymentBtnActive]}>
              <Text style={[styles.paymentText, paymentMethod === 'cash' && styles.paymentTextActive]}>Pay at Counter</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity onPress={placeOrder} disabled={loading} style={styles.placeOrderBtn}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.placeOrderText}>Place Order — ${total.toFixed(2)}</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 18, fontWeight: 'bold' },
  content: { flex: 1 },
  section: { paddingHorizontal: 16, paddingVertical: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12 },
  summaryBox: { backgroundColor: '#f9f9f9', borderRadius: 12, padding: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  summaryLabel: { fontSize: 14, color: '#666' },
  summaryValue: { fontSize: 14, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: '#e5e5e5', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 10, fontSize: 15 },
  paymentRow: { flexDirection: 'row', gap: 10 },
  paymentBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, borderWidth: 1, borderColor: '#e5e5e5', alignItems: 'center' },
  paymentBtnActive: { backgroundColor: '#fff5f0', borderColor: '#ff6b35' },
  paymentText: { fontSize: 14, fontWeight: '500', color: '#666' },
  paymentTextActive: { color: '#ff6b35' },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  placeOrderBtn: { backgroundColor: '#ff6b35', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  placeOrderText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
