import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarCodeScanner } from 'expo-barcode-scanner';

export default function ScanScreen({ navigation }: any) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    (async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    setScanned(true);
    parseQRData(data);
  };

  const parseQRData = (data: string) => {
    // Expected: dishly.app/t/{slug}/{token} or similar
    try {
      const url = new URL(data);
      const parts = url.pathname.split('/');
      const slugIdx = parts.indexOf('t');
      if (slugIdx >= 0 && parts.length > slugIdx + 2) {
        const slug = parts[slugIdx + 1];
        const token = parts[slugIdx + 2];
        navigation.replace('Menu', { slug, tableToken: token });
        return;
      }
    } catch {
      // Try simple path parsing
      const parts = data.split('/');
      const tIndex = parts.indexOf('t');
      if (tIndex >= 0 && parts.length > tIndex + 2) {
        navigation.replace('Menu', { slug: parts[tIndex + 1], tableToken: parts[tIndex + 2] });
        return;
      }
    }
    Alert.alert('Invalid QR Code', 'This QR code is not recognized by dishly.');
    setScanned(false);
  };

  if (hasPermission === null) {
    return <View style={styles.container}><Text>Requesting camera permission...</Text></View>;
  }
  if (hasPermission === false) {
    return <View style={styles.container}><Text>No access to camera</Text></View>;
  }

  return (
    <SafeAreaView style={styles.container}>
      <BarCodeScanner
        onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.overlay}>
        <View style={styles.scanArea} />
      </View>
      <View style={styles.bottomSheet}>
        <Text style={styles.title}>Scan QR Code</Text>
        <Text style={styles.subtitle}>Point your camera at the QR code on your table</Text>
        {scanned && (
          <TouchableOpacity style={styles.button} onPress={() => setScanned(false)}>
            <Text style={styles.buttonText}>Scan Again</Text>
          </TouchableOpacity>
        )}
        <View style={styles.manualEntry}>
          <TextInput
            style={styles.input}
            placeholder="Or enter table code manually"
            value={manualCode}
            onChangeText={setManualCode}
            autoCapitalize="none"
          />
          <TouchableOpacity style={styles.button} onPress={() => manualCode && parseQRData(manualCode)}>
            <Text style={styles.buttonText}>Go</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#ff6b35',
    backgroundColor: 'transparent',
    borderRadius: 16,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center' },
  button: {
    backgroundColor: '#ff6b35',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  manualEntry: { flexDirection: 'row', gap: 8, marginTop: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
  },
});
