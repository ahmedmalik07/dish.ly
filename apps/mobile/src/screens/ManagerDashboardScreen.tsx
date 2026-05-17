import { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';

export default function ManagerDashboardScreen({ navigation }: any) {
  const { restaurant, logout } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [tables, setTables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [analyticsRes, tablesRes] = await Promise.all([
        api.get('/analytics/dashboard?period=today'),
        api.get('/t'),
      ]);
      setStats(analyticsRes.data);
      setTables(tablesRes.data);
    } catch (err: any) {
      if (err.response?.status === 401) {
        Alert.alert('Session Expired', 'Please log in again');
        logout();
        navigation.replace('ManagerLogin');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [logout, navigation]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleLogout = async () => {
    await logout();
    navigation.replace('Home');
  };

  const regenerateQR = async (tableId: string) => {
    try {
      await api.post(`/t/${tableId}/regenerate`);
      Alert.alert('Success', 'QR code regenerated');
      loadData();
    } catch (err) {
      Alert.alert('Error', 'Failed to regenerate QR code');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Loading...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{restaurant?.name || 'Dashboard'}</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={{ color: '#ff6b35' }}>Logout</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats?.summary?.totalOrders || 0}</Text>
            <Text style={styles.statLabel}>Orders Today</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>${(stats?.summary?.totalRevenue || 0).toFixed(0)}</Text>
            <Text style={styles.statLabel}>Revenue</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats?.summary?.activeTables || 0}</Text>
            <Text style={styles.statLabel}>Active Tables</Text>
          </View>
        </View>

        {/* Tables */}
        <Text style={styles.sectionTitle}>Tables & QR Codes</Text>
        <View style={styles.tableGrid}>
          {tables.map((table) => (
            <View key={table.id} style={styles.tableCard}>
              <Text style={styles.tableNumber}>{table.number}</Text>
              <Text style={styles.tableSection}>{table.section}</Text>
              <TouchableOpacity onPress={() => regenerateQR(table.id)} style={styles.qrBtn}>
                <Text style={styles.qrBtnText}>Regenerate QR</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  content: { padding: 16, gap: 16 },
  statsGrid: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold', color: '#ff6b35' },
  statLabel: { fontSize: 12, color: '#666', marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginTop: 8 },
  tableGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tableCard: { width: '30%', backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center' },
  tableNumber: { fontSize: 20, fontWeight: 'bold' },
  tableSection: { fontSize: 11, color: '#666', marginTop: 2 },
  qrBtn: { marginTop: 8, backgroundColor: '#fff5f0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  qrBtnText: { fontSize: 10, color: '#ff6b35', fontWeight: '500' },
});
