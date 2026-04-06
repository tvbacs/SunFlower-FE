import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, FlatList, ActivityIndicator, Image, RefreshControl, TouchableOpacity } from 'react-native';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ENDPOINTS } from '../../constants/endpoints';
import { SHOP_ITEMS_MAP } from '../../constants/shopItems';
import { useTheme } from '../../contexts/ThemeContext';
import { AnimatedFrame } from '../../components/common/AnimatedFrame';
import { Skeleton } from '../../components/common/Skeleton';

export const LeaderboardScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { user, token } = useAuthStore() as any;
  const currentUserId = user?._id;

  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/users/leaderboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setUsers(res.data.data);
      }
    } catch (error) {
      console.log('Error fetching leaderboard', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLeaderboard();
    setRefreshing(false);
  };

  const handlePressUser = (userId: string) => {
    if (userId === currentUserId) {
      navigation.navigate('Profile');
    } else {
      navigation.navigate('PublicProfile', { userId });
    }
  };

  const renderPodiumItem = (user: any, rank: number) => {
    if (!user) return <View style={[styles.podiumItemEmpty, { height: rank === 1 ? 80 : rank === 2 ? 60 : 45 }]} />;
    
    // Config based on rank
    const isFirst = rank === 1;
    const height = isFirst ? 80 : rank === 2 ? 60 : 45;
    const color = isFirst ? '#FFD700' : rank === 2 ? '#C0C0C0' : '#CD7F32';
    
    return (
      <View style={[styles.podiumItem, { zIndex: isFirst ? 10 : 1 }]}>
        <TouchableOpacity 
          style={styles.podiumAvatarContainer}
          onPress={() => handlePressUser(user._id)}
          activeOpacity={0.8}
        >
          <Image 
            source={{ uri: user.avatar_url || 'https://i.pravatar.cc/150?u=' + user._id }} 
            style={[
              styles.podiumAvatar, 
              isFirst && styles.podiumAvatarFirst,
              user.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame]?.color ? { borderColor: SHOP_ITEMS_MAP[user.equipped_avatar_frame].color } : null
            ]} 
          />
          <View style={[styles.rankBadge, { backgroundColor: color, zIndex: 20 }]}>
            <Text style={styles.rankBadgeText}>{rank}</Text>
          </View>
          {user.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame] && (
            <AnimatedFrame 
              source={SHOP_ITEMS_MAP[user.equipped_avatar_frame].image} 
              style={[
                { position: 'absolute', zIndex: 10, borderRadius: 14 },
                isFirst ? { width: 28, height: 28, bottom: 0, right: 0 } : { width: 20, height: 20, bottom: 0, right: 0 }
              ]} 
              frameId={user.equipped_avatar_frame}
            />
          )}
        </TouchableOpacity>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          {user.equipped_badge && SHOP_ITEMS_MAP[user.equipped_badge] && (
            <Image 
              source={SHOP_ITEMS_MAP[user.equipped_badge].image} 
              style={{ width: 14, height: 14, marginRight: 4, marginBottom: 4 }} 
              resizeMode="contain" 
            />
          )}
          <Text style={[styles.podiumName, isFirst && styles.podiumNameFirst]} numberOfLines={1}>
            {user.username}
          </Text>
        </View>
        <Text style={styles.podiumPoints}>{user.total_points} Điểm</Text>
        
        <View style={[styles.podiumBase, { height, backgroundColor: color }]}>
          <Ionicons name="trophy" size={isFirst ? 32 : 24} color="#FFF" style={{ opacity: 0.5, marginTop: 10 }} />
        </View>
      </View>
    );
  };

  const renderHeader = () => {
    if (users.length === 0) return null;
    
    // Mảng top 3: [Rank 2, Rank 1, Rank 3]
    const top3 = [users[1], users[0], users[2]];
    
    return (
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Xếp Hạng Điểm Số</Text>
        <Text style={styles.headerSubtitle}>Top 10 người dùng xuất sắc nhất</Text>
        
        <View style={styles.podiumContainer}>
          {renderPodiumItem(top3[0], 2)}
          {renderPodiumItem(top3[1], 1)}
          {renderPodiumItem(top3[2], 3)}
        </View>
      </View>
    );
  };

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    // Chỉ render những người xếp từ vị trí 4 (index 3) trở đi
    const rank = index + 1;
    
    return (
      <View style={styles.listItem}>
        <Text style={styles.listRank}>{rank}</Text>
        <TouchableOpacity 
          style={{ position: 'relative', marginLeft: 10, marginRight: 16 }}
          onPress={() => handlePressUser(item._id)}
          activeOpacity={0.8}
        >
          <Image 
            source={{ uri: item.avatar_url || 'https://i.pravatar.cc/150?u=' + item._id }} 
            style={[
              styles.listAvatar, 
              { marginLeft: 0, marginRight: 0 },
              item.equipped_avatar_frame && SHOP_ITEMS_MAP[item.equipped_avatar_frame]?.color ? { borderWidth: 2, borderColor: SHOP_ITEMS_MAP[item.equipped_avatar_frame].color } : null
            ]} 
          />
          {item.equipped_avatar_frame && SHOP_ITEMS_MAP[item.equipped_avatar_frame] && (
            <AnimatedFrame 
              source={SHOP_ITEMS_MAP[item.equipped_avatar_frame].image} 
              style={{ width: 18, height: 18, position: 'absolute', bottom: 0, right: 0, zIndex: 10, borderRadius: 9 }} 
              frameId={item.equipped_avatar_frame}
            />
          )}
        </TouchableOpacity>
        <View style={styles.listInfo}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {item.equipped_badge && SHOP_ITEMS_MAP[item.equipped_badge] && (
              <Image 
                source={SHOP_ITEMS_MAP[item.equipped_badge].image} 
                style={{ width: 16, height: 16, marginRight: 4 }} 
                resizeMode="contain" 
              />
            )}
            <Text style={styles.listName}>{item.username}</Text>
          </View>
        </View>
        <Text style={styles.listPoints}>{item.total_points} Điểm</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.headerContainer}>
          <Skeleton width={180} height={24} borderRadius={4} style={{ marginBottom: 8, marginTop: 30 }} />
          <Skeleton width={220} height={14} borderRadius={4} style={{ marginBottom: 20 }} />
          <View style={[styles.podiumContainer, { height: 200, alignItems: 'flex-end', paddingBottom: 20 }]}>
             <View style={{ width: '30%', alignItems: 'center' }}>
                <Skeleton width={60} height={60} borderRadius={30} style={{ marginBottom: 10 }} />
                <Skeleton width="100%" height={60} borderRadius={10} />
             </View>
             <View style={{ width: '30%', alignItems: 'center' }}>
                <Skeleton width={80} height={80} borderRadius={40} style={{ marginBottom: 10 }} />
                <Skeleton width="100%" height={80} borderRadius={10} />
             </View>
             <View style={{ width: '30%', alignItems: 'center' }}>
                <Skeleton width={60} height={60} borderRadius={30} style={{ marginBottom: 10 }} />
                <Skeleton width="100%" height={45} borderRadius={10} />
             </View>
          </View>
        </View>
        <View style={{ padding: 16 }}>
          {[1, 2, 3, 4].map((_, i) => (
            <View key={i} style={[styles.listItem, { backgroundColor: '#F3F4F6' }]}>
               <Skeleton width={30} height={20} borderRadius={4} />
               <Skeleton width={46} height={46} borderRadius={23} style={{ marginLeft: 10, marginRight: 16 }} />
               <View style={{ flex: 1 }}>
                 <Skeleton width="60%" height={16} borderRadius={4} />
               </View>
               <Skeleton width={60} height={16} borderRadius={4} />
            </View>
          ))}
        </View>
      </SafeAreaView>
    );
  }

  // Lấy những người từ hạng 4 (index 3) trở đi
  const remainingUsers = users.length > 3 ? users.slice(3) : [];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={remainingUsers}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={renderHeader}
        renderItem={({ item, index }) => renderItem({ item, index: index + 3 })} // Adjust index for display rank
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} />}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  headerContainer: {
    paddingTop: 30,
    backgroundColor: '#FFF',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 5,
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 20,
  },
  podiumContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginTop: 10,
    gap: 8,
  },
  podiumItem: {
    alignItems: 'center',
    width: '30%',
  },
  podiumItemEmpty: {
    width: '30%',
  },
  podiumAvatarContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  podiumAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: '#FFF',
  },
  podiumAvatarFirst: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#FFD700',
  },
  rankBadge: {
    position: 'absolute',
    bottom: -5,
    alignSelf: 'center',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  rankBadgeText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  podiumName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  podiumNameFirst: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFD700',
  },
  podiumPoints: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  podiumBase: {
    width: '100%',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  listContainer: {
    paddingBottom: 20,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
  },
  listRank: {
    width: 30,
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  listAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    marginLeft: 10,
    marginRight: 16,
  },
  listInfo: {
    flex: 1,
  },
  listName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  listPoints: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
});
