import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, Alert } from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../contexts/ThemeContext';
import { SHOP_ITEMS_MAP } from '../../constants/shopItems';

export const ShopScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [items, setItems] = useState<any[]>([]);
  const [inventory, setInventory] = useState<string[]>([]);
  const [equippedFrame, setEquippedFrame] = useState<string | null>(null);
  const [equippedBadge, setEquippedBadge] = useState<string | null>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const token = useAuthStore(state => state.token);

  const fetchShopData = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/shop/items`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setItems(res.data.data.items);
        setInventory(res.data.data.inventory);
        setEquippedFrame(res.data.data.equipped_avatar_frame);
        setEquippedBadge(res.data.data.equipped_badge);
        setTotalPoints(res.data.data.total_points);
      }
    } catch (error) {
      console.log('Error fetching shop', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchShopData();
    }, [])
  );

  const handleBuy = async (item: any) => {
    if (processing) return;
    Alert.alert('Xác nhận mua', `Bạn có chắc muốn mua ${item.name} với giá ${item.price} XP?`, [
      { text: 'Hủy', style: 'cancel' },
      { 
        text: 'Mua ngay', 
        onPress: async () => {
          setProcessing(true);
          try {
            const res = await axios.post(`${ENDPOINTS.API_URL}/shop/buy`, { itemId: item.id }, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
              Alert.alert('Thành công', 'Mua vật phẩm thành công!', [{ text: 'OK' }]);
              fetchShopData();
            }
          } catch (err: any) {
            Alert.alert('Lỗi', err.response?.data?.message || 'Không thể mua vật phẩm', [{ text: 'OK' }]);
          } finally {
            setProcessing(false);
          }
        }
      }
    ]);
  };

  const handleEquip = async (item: any) => {
    if (processing) return;
    setProcessing(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/shop/equip`, { itemId: item.id }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        fetchShopData();
      }
    } catch (err: any) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Không thể trang bị', [{ text: 'OK' }]);
    } finally {
      setProcessing(false);
    }
  };

  const handleUnequip = async (type: string) => {
    if (processing) return;
    setProcessing(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/shop/equip`, { itemId: null, type }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        fetchShopData();
      }
    } catch (err: any) {
      Alert.alert('Lỗi', 'Không thể gỡ trang bị', [{ text: 'OK' }]);
    } finally {
      setProcessing(false);
    }
  };

  const renderItem = ({ item }: any) => {
    const isOwned = inventory.includes(item.id);
    const isEquipped = equippedFrame === item.id || equippedBadge === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.imageContainer}>
          {SHOP_ITEMS_MAP[item.id] ? (
            <Image source={SHOP_ITEMS_MAP[item.id].image} style={styles.itemImage} resizeMode="contain" />
          ) : null}
        </View>
        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.itemType}>{item.type === 'avatar_frame' ? 'Khung Avatar' : item.type === 'badge' ? 'Huy hiệu' : item.type}</Text>
        
        {isOwned ? (
          isEquipped ? (
            <TouchableOpacity style={styles.unequipBtn} onPress={() => handleUnequip(item.type)}>
              <Text style={styles.unequipText}>Đang dùng (Gỡ)</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.equipBtn} onPress={() => handleEquip(item)}>
              <Text style={styles.equipText}>Trang bị</Text>
            </TouchableOpacity>
          )
        ) : (
          <TouchableOpacity 
            style={[styles.buyBtn, totalPoints < item.price && styles.buyBtnDisabled]} 
            onPress={() => handleBuy(item)}
            disabled={totalPoints < item.price}
          >
            <Ionicons name="star" size={16} color="#FFF" style={{ marginRight: 4 }} />
            <Text style={styles.buyText}>{item.price}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top']}>
        <SunFlowerLoading size={80} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={Colors.text} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Cửa Hàng Thẻ</Text>
          <Text style={styles.headerSubtitle}>Mua viền, huy hiệu bằng XP</Text>
        </View>
        <View style={styles.pointsBadge}>
          <Ionicons name="star" size={20} color="#FFD700" />
          <Text style={styles.pointsText}>{totalPoints}</Text>
        </View>
      </View>

      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.row}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: Colors.text },
  backBtn: {
    marginRight: 16,
    marginLeft: -4,
    padding: 4,
  },
  headerSubtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  pointsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBE6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFD700'
  },
  pointsText: { fontSize: 16, fontWeight: '700', color: '#FBC02D', marginLeft: 6 },
  listContent: { padding: 16 },
  row: { justifyContent: 'space-between', marginBottom: 16 },
  card: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0'
  },
  imageContainer: {
    width: 80,
    height: 80,
    backgroundColor: '#FAFAFA',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12
  },
  itemImage: { width: 60, height: 60 },
  itemName: { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 4, textAlign: 'center' },
  itemType: { fontSize: 12, color: Colors.textSecondary, marginBottom: 12, textAlign: 'center', backgroundColor: '#F0F0F0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  buyBtn: {
    flexDirection: 'row',
    backgroundColor: '#FBC02D',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center'
  },
  buyBtnDisabled: { backgroundColor: '#E0E0E0' },
  buyText: { color: '#000', fontWeight: 'bold', fontSize: 14 },
  equipBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center'
  },
  equipText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  unequipBtn: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4CAF50'
  },
  unequipText: { color: '#2E7D32', fontWeight: 'bold', fontSize: 13 }
});
