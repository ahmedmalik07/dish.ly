import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../services/api';

const statusSteps = [
  { key: 'confirmed', label: 'Order Received' },
  { key: 'accepted', label: 'Kitchen Confirmed' },
  { key: 'preparing', label: 'Being Prepared' },
  { key: 'ready_for_pickup', label: 'Ready!' },
  { key: 'served', label: 'Enjoy Your Meal' },
];

export default function OrderTrackingScreen({ route }: any) {
  const { orderId, sessionId } = route.params;
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
    const interval = setInterval(loadOrder, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadOrder = async () => {
    try {
      const res = await api.get(`/orders/${orderId}?session=${sessionId}`);
      setOrder(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Loading order...</Text>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Order not found</Text>
      </SafeAreaView>
    );
  }

  const activeIndex = statusSteps.findIndex((s) => s.key === order.status);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.orderTitle}>Order #{order.id.slice(0, 6).toUpperCase()}</Text>
          <Text style={styles.orderSubtitle}>Table {order.tableId?.slice(0, 4)}</Text>
        </View>

        <View style={styles.stepper}>
          {statusSteps.map((step, idx) => {
            const isCompleted = idx <= activeIndex;
            const isCurrent = idx === activeIndex;
            return (
              <View key={step.key} style={styles.step}>
                <View style={[styles.stepDot, isCompleted && styles.stepDotCompleted, isCurrent && styles.stepDotCurrent]}>
                  <Text style={[styles.stepDotText, isCompleted && styles.stepDotTextCompleted]}>
                    {isCompleted ? '✓' : idx + 1}
                  </Text>
                </View>
                <View style={styles.stepContent}>
                  <Text style={[styles.stepLabel, isCurrent && styles.stepLabelCurrent]}>{step.label}</Text>
                </View>
                {idx < statusSteps.length - 1 && (
                  <View style={[styles.stepLine, idx < activeIndex && styles.stepLineCompleted]} />
                )}
              </View>
            );
          })}
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>Order Details</Text>
          {order.items?.map((item: any, idx: number) => (
            <View key={idx} style={styles.detailRow}>
              <Text style={styles.detailLabel}>{item.quantity}x {item.itemName}</Text>
              <Text style={styles.detailValue}>${item.subtotal.toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.detailDivider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Subtotal</Text>
            <Text style={styles.detailValue}>${order.subtotal.toFixed(2)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Tax</Text>
            <Text style={styles.detailValue}>${order.taxAmount.toFixed(2)}</Text>
          </View>
          {order.tipAmount > 0 && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tip</Text>
              <Text style={styles.detailValue}>${order.tipAmount.toFixed(2)}</Text>
            </View>
          )}
          <View style={[styles.detailRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${order.total.toFixed(2)}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20 },
  header: { backgroundColor: '#ff6b35', padding: 20, borderRadius: 16, marginBottom: 24 },
  orderTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  orderSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  stepper: { marginBottom: 24 },
  step: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 0 },
  stepDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center', marginRight: 16, zIndex: 1 },
  stepDotCompleted: { backgroundColor: '#22c55e' },
  stepDotCurrent: { backgroundColor: '#ff6b35' },
  stepDotText: { fontSize: 14, fontWeight: '600', color: '#999' },
  stepDotTextCompleted: { color: '#fff' },
  stepContent: { flex: 1, paddingTop: 8, paddingBottom: 24 },
  stepLabel: { fontSize: 15, fontWeight: '500', color: '#666' },
  stepLabelCurrent: { color: '#ff6b35', fontWeight: '700' },
  stepLine: { position: 'absolute', left: 17, top: 36, width: 2, height: 40, backgroundColor: '#f0f0f0' },
  stepLineCompleted: { backgroundColor: '#22c55e' },
  detailsCard: { backgroundColor: '#f9f9f9', borderRadius: 16, padding: 20 },
  detailsTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  detailLabel: { fontSize: 14, color: '#666' },
  detailValue: { fontSize: 14, fontWeight: '500' },
  detailDivider: { height: 1, backgroundColor: '#eee', marginVertical: 8 },
  totalRow: { marginTop: 8, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 12 },
  totalLabel: { fontSize: 16, fontWeight: 'bold' },
  totalValue: { fontSize: 16, fontWeight: 'bold' },
});
