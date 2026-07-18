import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';
import { Text } from "../../components/common/CustomText";
import {  View, StyleSheet, FlatList, ActivityIndicator, Image, RefreshControl, TouchableOpacity , Platform } from 'react-native';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ENDPOINTS } from '../../constants/endpoints';
import { SHOP_ITEMS_MAP } from '../../constants/shopItems';
import { useTheme } from '../../contexts/ThemeContext';
import { AnimatedFrame } from '../../components/common/AnimatedFrame';
import { Skeleton } from '../../components/common/Skeleton';
import { HeaderButton } from '../../components/common/HeaderButton';
import { FadeInView } from '../../components/common/FadeInView';

export const LeaderboardScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { user, token } = useAuthStore() as any;
  const currentUserId = user?._id;

  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'score' | 'streak'>('score');

  useEffect(() => {
    setLoading(true);
    fetchLeaderboard();
  }, [activeTab]);

  const fetchLeaderboard = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/users/leaderboard`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { type: activeTab }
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
    if (!user) return <View style={[styles.podiumItemEmpty, { height: rank === 1 ? 120 : rank === 2 ? 80 : 60 }]} />;
    
    // Config based on rank
    const isFirst = rank === 1;
    const height = isFirst ? 110 : rank === 2 ? 80 : 60;
    const color = isFirst ? '#FFD700' : rank === 2 ? '#E2E8F0' : '#F59E0B'; // Gold, Silver, Bronze
    const medalIcon = isFirst ? 'trophy' : 'medal';

    return (
      <View style={[styles.podiumItem, { zIndex: isFirst ? 10 : 1 }]}>
        <View style={{ alignItems: 'center', marginBottom: 10 }}>
          {isFirst && (
            <Ionicons name="recording-outline" size={40} color="#FFD700" style={{ position: 'absolute', top: -14, zIndex: 0, opacity: 0.8 }} />
          )}
          <TouchableOpacity 
            style={styles.podiumAvatarContainer}
            onPress={() => handlePressUser(user._id)}
            activeOpacity={0.8}
          >
            {user.avatar_url ? (
              <Image 
                source={{ uri: user.avatar_url }} 
                style={[
                  styles.podiumAvatar, 
                  isFirst && styles.podiumAvatarFirst,
                  user.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame]?.color 
                    ? { borderColor: SHOP_ITEMS_MAP[user.equipped_avatar_frame].color } 
                    : { borderColor: color }
                ]} 
              />
            ) : (
              <View style={[
                styles.podiumAvatar, 
                isFirst && styles.podiumAvatarFirst,
                { 
                  justifyContent: 'center', 
                  alignItems: 'center', 
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  borderColor: user.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame]?.color 
                    ? SHOP_ITEMS_MAP[user.equipped_avatar_frame].color 
                    : color
                }
              ]}>
                <Text style={{ fontSize: isFirst ? 28 : 20, fontWeight: 'bold', color: '#FFFFFF' }}>
                  {user.username?.charAt(0)?.toUpperCase()}
                </Text>
              </View>
            )}
            <View style={[styles.rankBadge, { backgroundColor: color, zIndex: 20 }]}>
              <Ionicons name={medalIcon} size={isFirst ? 14 : 12} color={isFirst ? '#B45309' : '#475569'} />
            </View>
            {user.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame] && (
              <AnimatedFrame 
                source={SHOP_ITEMS_MAP[user.equipped_avatar_frame].image} 
                style={[
                  { position: 'absolute', zIndex: 10, borderRadius: 14 },
                  isFirst ? { width: 32, height: 32, bottom: -4, right: -4 } : { width: 24, height: 24, bottom: -2, right: -2 }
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
          <View style={styles.pointsPill}>
            <Text style={styles.podiumPoints}>
              {activeTab === 'score' ? user.total_points : `${user.streak_days} Ngày`}
            </Text>
          </View>
        </View>

        <View style={[styles.podiumBase, { height, backgroundColor: 'rgba(255,255,255,0.15)' }]}>
          <View style={{ height: 4, width: '100%', backgroundColor: color, opacity: 0.8, borderTopLeftRadius: 10, borderTopRightRadius: 10 }} />
          <Text style={{ fontSize: isFirst ? 40 : 30, color: 'rgba(255,255,255,0.2)', fontWeight: '900', marginTop: 10 }}>{rank}</Text>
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
        <HeaderButton 
          type="back" 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        />

        {/* Decor */}
        <View style={[styles.bgGlow, { backgroundColor: '#FFD700', top: -50, right: -50 }]} />
        <View style={[styles.bgGlow, { backgroundColor: '#3B82F6', bottom: 50, left: -50 }]} />

        <Ionicons name={activeTab === 'score' ? "podium" : "calendar"} size={40} color="#FFD700" style={{ marginBottom: 10 }} />
        <Text style={styles.headerTitle}>Bảng Xếp Hạng</Text>
        <Text style={styles.headerSubtitle}>Tôn vinh xuất sắc nhất</Text>

        <View style={styles.tabContainer}>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'score' && styles.tabButtonActive]}
            onPress={() => setActiveTab('score')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, activeTab === 'score' && styles.tabTextActive]}>Điểm Mốc</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'streak' && styles.tabButtonActive]}
            onPress={() => setActiveTab('streak')}
            activeOpacity={0.8}
          >
            <Text style={[styles.tabText, activeTab === 'streak' && styles.tabTextActive]}>Chuỗi Học</Text>
          </TouchableOpacity>
        </View>
        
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
      <FadeInView delay={index * 80} duration={400} translateY={15}>
        <View style={styles.listItem}>
          <View style={styles.listRankBadge}>
            <Text style={styles.listRankText}>{rank}</Text>
          </View>

          <TouchableOpacity 
            style={{ position: 'relative', marginLeft: 12, marginRight: 16 }}
            onPress={() => handlePressUser(item._id)}
            activeOpacity={0.8}
          >
            {item.avatar_url ? (
              <Image 
                source={{ uri: item.avatar_url }} 
                style={[
                  styles.listAvatar, 
                  item.equipped_avatar_frame && SHOP_ITEMS_MAP[item.equipped_avatar_frame]?.color ? { borderWidth: 2, borderColor: SHOP_ITEMS_MAP[item.equipped_avatar_frame].color } : null
                ]} 
              />
            ) : (
              <View style={[
                styles.listAvatar, 
                { 
                  justifyContent: 'center', 
                  alignItems: 'center', 
                  backgroundColor: '#E2E8F0',
                  borderWidth: item.equipped_avatar_frame && SHOP_ITEMS_MAP[item.equipped_avatar_frame]?.color ? 2 : 0,
                  borderColor: item.equipped_avatar_frame && SHOP_ITEMS_MAP[item.equipped_avatar_frame]?.color ? SHOP_ITEMS_MAP[item.equipped_avatar_frame].color : 'transparent'
                }
              ]}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#64748B' }}>
                  {item.username?.charAt(0)?.toUpperCase()}
                </Text>
              </View>
            )}
            {item.equipped_avatar_frame && SHOP_ITEMS_MAP[item.equipped_avatar_frame] && (
              <AnimatedFrame 
                source={SHOP_ITEMS_MAP[item.equipped_avatar_frame].image} 
                style={{ width: 18, height: 18, position: 'absolute', bottom: -2, right: -2, zIndex: 10, borderRadius: 9 }} 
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

          <View style={styles.listPointsPill}>
            <Text style={styles.listPointsText}>
              {activeTab === 'score' ? item.total_points : `${item.streak_days} Ngày`}
            </Text>
            <Ionicons name={activeTab === 'score' ? "star" : "flame"} size={14} color="#FFD700" style={{ marginLeft: 4 }} />
          </View>
        </View>
      </FadeInView>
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
            <View key={i} style={[styles.listItem, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#FFF']} tintColor="#FFF" />}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary,
  },
  headerContainer: {
    paddingTop: 45,
    backgroundColor: 'transparent',
    alignItems: 'center',
    marginBottom: 30,
    overflow: 'hidden',
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    top: 40,
    left: 16,
    zIndex: 100,
  },
  bgGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    opacity: 0.15,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFF',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 16,
    fontWeight: '500',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 24,
    padding: 4,
    marginBottom: 20,
    width: '80%',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 20,
  },
  tabButtonActive: {
    backgroundColor: '#FFF',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 }, default: { elevation: 2, shadowColor: '#000' } }),
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
  },
  tabTextActive: {
    color: Colors.primary,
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
    alignItems: 'center',
  },
  podiumAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
  },
  podiumAvatarFirst: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 4,
  },
  rankBadge: {
    position: 'absolute',
    bottom: -8,
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 3 }, default: { elevation: 4, shadowColor: '#000' } }),
  },
  rankBadgeText: { 
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  podiumName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 4,
    textAlign: 'center',
  },
  podiumNameFirst: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFD700',
  },
  pointsPill: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  podiumPoints: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF',
  },
  podiumBase: {
    width: '100%',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  listContainer: {
    paddingBottom: 100,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  listRankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listRankText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFF',
  },
  listAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  listInfo: {
    flex: 1,
  },
  listName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  listPointsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  listPointsText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFD700',
  },
});
