import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, Alert, RefreshControl } from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { HeaderButton } from '../../components/common/HeaderButton';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../contexts/ThemeContext';
import { SHOP_ITEMS_MAP } from '../../constants/shopItems';
import { Radius, Shadows } from '../../constants/designTokens';
import { FadeInView } from '../../components/common/FadeInView';

export const ShopScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [items, setItems] = useState<any[]>([]);
  const [inventory, setInventory] = useState<string[]>([]);
  const [equippedFrame, setEquippedFrame] = useState<string | null>(null);
  const [equippedBadge, setEquippedBadge] = useState<string | null>(null);
  const [totalPoints, setTotalPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchShopData();
    setRefreshing(false);
  };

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

  const renderItem = ({ item, index }: any) => {
    const isOwned = inventory.includes(item.id);
    const isEquipped = equippedFrame === item.id || equippedBadge === item.id;

    return (
      <FadeInView delay={index * 100} duration={600} style={styles.cardWrapper}>
        <View style={styles.card}>
          <View style={styles.imageContainer}>
            {SHOP_ITEMS_MAP[item.item_id || item.id] ? (
              <Image source={SHOP_ITEMS_MAP[item.item_id || item.id].image} style={styles.itemImage} resizeMode="contain" />
            ) : null}
          </View>
          <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.itemType}>{item.type === 'avatar_frame' ? 'Khung Avatar' : item.type === 'badge' ? 'Huy hiệu' : item.type}</Text>
          
          <View style={styles.priceContainer}>
            <Ionicons name="star" size={16} color="#FBC02D" />
            <Text style={styles.priceText}>{item.price} XP</Text>
          </View>

          {isOwned ? (
            <TouchableOpacity 
              style={[styles.equipBtn, isEquipped && styles.equippedBtn]} 
              onPress={() => isEquipped ? handleUnequip(item.type) : handleEquip(item)}
              activeOpacity={0.8}
            >
              <Text style={[styles.equipText, isEquipped && { color: '#FFF' }]}>
                {isEquipped ? 'Đang dùng' : 'Trang bị'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[styles.buyBtn, totalPoints < item.price && styles.buyBtnDisabled]} 
              onPress={() => totalPoints >= item.price && handleBuy(item)}
              activeOpacity={0.8}
              disabled={totalPoints < item.price}
            >
              <Text style={styles.buyText}>Mua ngay</Text>
            </TouchableOpacity>
          )}
        </View>
      </FadeInView>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]} edges={['top']}>
        <SunFlowerLoading size={110} message="Đang tải cửa hàng..." />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <HeaderButton 
          type="back" 
          onPress={() => navigation.goBack()} 
        />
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FFD600"
            colors={['#FFD600']}
          />
        }
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: Colors.text },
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
  listContent: { padding: 12 },
  row: { justifyContent: 'space-between' },
  cardWrapper: {
    width: '48%',
    marginBottom: 16,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: Radius.card,
    padding: 16,
    alignItems: 'center',
    ...Shadows.standard,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  imageContainer: {
    width: 80,
    height: 80,
    backgroundColor: '#F8FAFC',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  itemImage: { width: 50, height: 50 },
  itemName: { fontSize: 15, fontWeight: '800', color: Colors.text, marginBottom: 4, textAlign: 'center' },
  itemType: { 
    fontSize: 11, 
    color: '#64748B', 
    marginBottom: 12, 
    textAlign: 'center', 
    backgroundColor: '#F1F5F9', 
    paddingHorizontal: 8, 
    paddingVertical: 3, 
    borderRadius: 8, 
    overflow: 'hidden',
    fontWeight: '700'
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FBC02D',
    marginLeft: 4,
  },
  buyBtn: {
    width: '100%',
    backgroundColor: '#FBC02D',
    paddingVertical: 10,
    borderRadius: Radius.button,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.standard,
  },
  buyBtnDisabled: { backgroundColor: '#E2E8F0' },
  buyText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  equipBtn: {
    width: '100%',
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: Radius.button,
    justifyContent: 'center',
    alignItems: 'center',
  },
  equipText: { color: Colors.primary, fontWeight: '800', fontSize: 14 },
  equippedBtn: {
    backgroundColor: Colors.primary,
  },
});
