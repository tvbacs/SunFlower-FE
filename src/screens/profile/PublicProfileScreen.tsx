import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, Image, TouchableOpacity, FlatList, StatusBar } from 'react-native';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { PostItem } from '../../components/PostItem';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const PublicProfileScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { userId } = route.params;
  const { token } = useAuthStore();
  const currentUserId = (useAuthStore.getState().user as any)?._id;
  const { showAlert } = useAlert();

  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    fetchProfileAndPosts();
  }, [userId]);

  const fetchProfileAndPosts = async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const [profileRes, postsRes] = await Promise.all([
        axios.get(`${ENDPOINTS.API_URL}/users/profile/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${ENDPOINTS.API_URL}/posts?user_id=${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      if (profileRes.data.success) {
        setProfile(profileRes.data.data);
      }
      if (postsRes.data.success) {
        setPosts(postsRes.data.data);
      }
    } catch (error) {
      console.log('Error fetching user profile:', error);
      showAlert('Lỗi', 'Không thể tải thông tin người dùng này', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSuccess = async () => {
    fetchProfileAndPosts(); // reload posts to update answers
  };

  const handleOpenOptions = (post: any) => {
    // Tạm thời nếu view profile public thì không xoá được post unless it's yourself
    // But then you'd be in your own Profile screen. So maybe just report.
    if (post.user_id?._id !== currentUserId && post.user_id !== currentUserId) {
      showAlert('Thông báo', 'Đã gửi báo cáo cho bài viết này.', 'success');
    } else {
      showAlert('Thông báo', 'Bài viết của bạn', 'success');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
         <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
        </View>
        <View style={{ marginTop: 60, alignItems: 'center' }}>
          <SunFlowerLoading size={80} />
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container}>
         <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
        </View>
        <Text style={{ textAlign: 'center', marginTop: 40 }}>Người dùng không tồn tại</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
        <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Hồ sơ người dùng</Text>
            <View style={{ width: 24 }} />
        </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <View style={styles.profileHeader}>
              <View style={styles.avatarContainer}>
                <Image
                  source={{ uri: profile.avatar_url || 'https://i.pravatar.cc/150?img=68' }}
                  style={styles.avatar}
                />
              </View>

              <Text style={styles.username}>{profile.username || 'Người dùng ẩn danh'}</Text>
              
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Ionicons name="flame" size={24} color="#FF9800" />
                  <Text style={styles.statNumber}>{profile.streak_days || 0}</Text>
                  <Text style={styles.statLabel}>Ngày streak</Text>
                </View>

                <View style={styles.statItem}>
                  <Ionicons name="trophy" size={24} color="#FFDE38" />
                  <Text style={styles.statNumber}>{profile.total_points || 0}</Text>
                  <Text style={styles.statLabel}>Tổng điểm</Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Bài viết đã đăng ({posts.length})</Text>
            </View>
          </>
        }
        renderItem={({ item }) => (
          <PostItem 
            item={item} 
            token={token} 
            currentUserId={currentUserId} 
            onAnswerSuccess={handleAnswerSuccess} 
            onOpenOptions={handleOpenOptions}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open-outline" size={60} color="#E0E0E0" />
            <Text style={styles.emptyTitle}>Chưa có bài viết nào</Text>
            <Text style={styles.emptySub}>Người dùng này chưa chia sẻ bài tập nào.</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 40 }}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  backBtn: {
    padding: 4,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: Colors.white,
    marginBottom: 8,
  },
  avatarContainer: {
    marginBottom: 12,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.primary,
  },
  username: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 40,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 16,
  },
  emptySub: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
  },
});
