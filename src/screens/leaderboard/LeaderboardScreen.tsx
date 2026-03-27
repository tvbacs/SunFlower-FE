import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Image, RefreshControl } from 'react-native';
import axios from 'axios';
import { Colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ENDPOINTS } from '../../constants/endpoints';

export const LeaderboardScreen = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const token = useAuthStore(state => state.token);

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

  const renderPodiumItem = (user: any, rank: number) => {
    if (!user) return <View style={[styles.podiumItemEmpty, { height: rank === 1 ? 80 : rank === 2 ? 60 : 45 }]} />;
    
    // Config based on rank
    const isFirst = rank === 1;
    const height = isFirst ? 80 : rank === 2 ? 60 : 45;
    const color = isFirst ? '#FFD700' : rank === 2 ? '#C0C0C0' : '#CD7F32';
    
    return (
      <View style={[styles.podiumItem, { zIndex: isFirst ? 10 : 1 }]}>
        <View style={styles.podiumAvatarContainer}>
          <Image 
            source={{ uri: user.avatar_url || 'https://i.pravatar.cc/150?u=' + user._id }} 
            style={[styles.podiumAvatar, isFirst && styles.podiumAvatarFirst]} 
          />
          <View style={[styles.rankBadge, { backgroundColor: color }]}>
            <Text style={styles.rankBadgeText}>{rank}</Text>
          </View>
        </View>
        
        <Text style={[styles.podiumName, isFirst && styles.podiumNameFirst]} numberOfLines={1}>
          {user.username}
        </Text>
        <Text style={styles.podiumPoints}>{user.total_points} XP</Text>
        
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
        <Image 
          source={{ uri: item.avatar_url || 'https://i.pravatar.cc/150?u=' + item._id }} 
          style={styles.listAvatar} 
        />
        <View style={styles.listInfo}>
          <Text style={styles.listName}>{item.username}</Text>
        </View>
        <Text style={styles.listPoints}>{item.total_points} XP</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // Lấy những người từ hạng 4 (index 3) trở đi
  const remainingUsers = users.length > 3 ? users.slice(3) : [];

  return (
    <SafeAreaView style={styles.container}>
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

const styles = StyleSheet.create({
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
