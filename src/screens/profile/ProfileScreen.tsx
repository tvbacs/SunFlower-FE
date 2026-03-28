import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, RefreshControl, Platform, ActivityIndicator, Alert, FlatList, Modal, TextInput, KeyboardAvoidingView, Switch } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { PostItem } from '../../components/PostItem';
import { useNavigation } from '@react-navigation/native';
import { ENDPOINTS } from '../../constants/endpoints';
import { SHOP_ITEMS_MAP } from '../../constants/shopItems';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';

export const ProfileScreen = () => {
  const { Colors, isDarkMode, toggleTheme } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const navigation = useNavigation<any>();
  const { showAlert } = useAlert();
  const { user, token, setUser, logout } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [activeTab, setActiveTab] = useState<'menu' | 'posts'>('menu');
  const [posts, setPosts] = useState<any[]>([]);
  const [isFeedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [feedbackContent, setFeedbackContent] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const [isRenameModalVisible, setRenameModalVisible] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [isSubmittingRename, setIsSubmittingRename] = useState(false);

  const [isAboutModalVisible, setAboutModalVisible] = useState(false);

  React.useEffect(() => {
    if (activeTab === 'posts') {
      fetchPosts();
    }
  }, [activeTab]);

  const fetchPosts = async () => {
    if (!token || !user?._id) return;
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/posts?user_id=${user._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setPosts(data.data);
      }
    } catch (err) {
      console.error('Error fetching user posts:', err);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackContent.trim()) {
      showAlert('Lỗi', 'Vui lòng nhập nội dung phản hồi', 'error');
      return;
    }
    setIsSubmittingFeedback(true);
    try {
      const { data } = await axios.post(`${ENDPOINTS.API_URL}/feedback`, { content: feedbackContent }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        showAlert('Thành công', 'Cảm ơn bạn đã gửi phản hồi!', 'success');
        setFeedbackModalVisible(false);
        setFeedbackContent('');
      }
    } catch (error) {
      showAlert('Lỗi', 'Không thể gửi phản hồi', 'error');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleRenameSubmit = async () => {
    if (!newUsername.trim()) {
      showAlert('Lỗi', 'Vui lòng nhập tên mới', 'error');
      return;
    }
    setIsSubmittingRename(true);
    try {
      const { data } = await axios.patch(`${ENDPOINTS.API_URL}/users/me`, { username: newUsername.trim() }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setUser(data.data, token || undefined, true);
        showAlert('Thành công', 'Đổi tên thành công!', 'success');
        setRenameModalVisible(false);
      }
    } catch (error: any) {
      showAlert('Lỗi', error.response?.data?.message || 'Không thể đổi tên', 'error');
    } finally {
      setIsSubmittingRename(false);
    }
  };

  const handleUpdateAvatar = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setUploadingAvatar(true);
      try {
        const formData = new FormData();
        const uri = result.assets[0].uri;
        const fileName = uri.split('/').pop() || 'avatar.jpg';
        const fileType = fileName.split('.').pop() || 'jpeg';

        formData.append('avatar', {
          uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
          name: fileName,
          type: `image/${fileType}`,
        } as any);

        const { data } = await axios.patch(`${ENDPOINTS.API_URL}/users/me`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });

        if (data.success) {
          setUser(data.data, token || undefined, true);
        }
      } catch (error: any) {
        console.error('Error uploading avatar:', error);
        showAlert('Lỗi', error.response?.data?.message || 'Không thể cập nhật ảnh đại diện', 'error');
      } finally {
        setUploadingAvatar(false);
      }
    }
  };

  const onRefresh = async () => {
    if (!token) return;
    setRefreshing(true);
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setUser(data.data, token, true);
      }
      if (activeTab === 'posts') {
        await fetchPosts();
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleChangeLanguage = () => {
    Alert.alert(
      'Xác nhận thay đổi',
      'Bạn cần đăng xuất để thay đổi ngôn ngữ. Bạn có muốn tiếp tục?',
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Đăng xuất', 
          style: 'destructive',
          onPress: async () => {
            useSettingsStore.getState().setHasSelectedLanguage(false);
            await logout();
          }
        }
      ]
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.avatarContainer}>
        {user?.avatar_url ? (
          <Image
            source={{ uri: user.avatar_url }}
            style={styles.avatar}
          />
        ) : (
          <View style={[styles.avatar, { backgroundColor: '#FFCA28', justifyContent: 'center', alignItems: 'center' }]}>
            <Text style={{ fontSize: 40, fontWeight: '900', color: '#fff' }}>
              {(user?.username || 'S').charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        {user?.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame] && (
          <Image
            source={SHOP_ITEMS_MAP[user.equipped_avatar_frame].image}
            style={{ width: 140, height: 140, position: 'absolute', top: -15, left: -15, zIndex: 10 }}
            resizeMode="contain"
          />
        )}
        <TouchableOpacity
          style={styles.editAvatarBtn}
          onPress={handleUpdateAvatar}
          disabled={uploadingAvatar}
        >
          {uploadingAvatar ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <Ionicons name="camera" size={20} color={Colors.white} />
          )}
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        {user?.equipped_badge && SHOP_ITEMS_MAP[user.equipped_badge] && (
          <Image
            source={SHOP_ITEMS_MAP[user.equipped_badge].image}
            style={{ width: 24, height: 24, marginRight: 6 }}
            resizeMode="contain"
          />
        )}
        <Text style={[styles.username, { marginBottom: 0, marginRight: 8 }]}>{user?.username || 'Người dùng SunFlower'}</Text>
        <TouchableOpacity onPress={() => { setNewUsername(user?.username || ''); setRenameModalVisible(true); }}>
          <Ionicons name="pencil" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>
      <Text style={styles.email}>{user?.email}</Text>

      {/* Streak & Points */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Ionicons name="flame" size={28} color="#FF9800" />
          <Text style={styles.statNumber}>{user?.streak_days || 0}</Text>
          <Text style={styles.statLabel}>Ngày streak</Text>
        </View>

        <View style={styles.statItem}>
          <Ionicons name="trophy" size={28} color="#FFDE38" />
          <Text style={styles.statNumber}>{user?.total_points || 0}</Text>
          <Text style={styles.statLabel}>Tổng điểm</Text>
        </View>
      </View>

      {/* TABS */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'menu' && styles.tabActive]}
          onPress={() => setActiveTab('menu')}
        >
          <Text style={[styles.tabText, activeTab === 'menu' && styles.tabTextActive]}>Tuỳ chọn</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, activeTab === 'posts' && styles.tabActive]}
          onPress={() => setActiveTab('posts')}
        >
          <Text style={[styles.tabText, activeTab === 'posts' && styles.tabTextActive]}>Bài viết</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderMenu = () => (
    <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
      <Text style={styles.sectionTitle}>Cài đặt hệ thống</Text>
      <View style={styles.menuContainer}>
        {user?.role === 'admin' && (
          <TouchableOpacity style={styles.menuItem} onPress={() => navigation.navigate('AdminStack')}>
            <View style={[styles.iconWrapper, { backgroundColor: '#FFF3E0' }]}>
              <Ionicons name="shield-checkmark" size={20} color="#FF9800" />
            </View>
            <Text style={[styles.menuText, { color: '#FF9800', fontWeight: 'bold' }]}>Admin Panel</Text>
            <Ionicons name="chevron-forward" size={20} color="#CCC" />
          </TouchableOpacity>
        )}

        <View style={[styles.menuItem, { paddingVertical: 10 }]}>
          <View style={[styles.iconWrapper, { backgroundColor: isDarkMode ? '#424242' : '#FFF3E0' }]}>
            <Ionicons name={isDarkMode ? "moon" : "sunny"} size={20} color={isDarkMode ? "#FFDE38" : "#FF9800"} />
          </View>
          <Text style={styles.menuText}>Giao diện Tối</Text>
          <Switch
            value={isDarkMode}
            onValueChange={toggleTheme}
            trackColor={{ false: '#767577', true: Colors.primary }}
            thumbColor={'#fff'}
          />
        </View>

        <TouchableOpacity style={styles.menuItem} onPress={handleChangeLanguage}>
          <View style={[styles.iconWrapper, { backgroundColor: '#F3E5F5' }]}>
            <Ionicons name="language" size={20} color="#9C27B0" />
          </View>
          <Text style={styles.menuText}>Chọn ngôn ngữ</Text>
          <Ionicons name="chevron-forward" size={20} color="#CCC" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setFeedbackModalVisible(true)}>
          <View style={[styles.iconWrapper, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="chatbubble-ellipses" size={20} color="#2196F3" />
          </View>
          <Text style={styles.menuText}>Gửi phản hồi</Text>
          <Ionicons name="chevron-forward" size={20} color="#CCC" />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.menuItem, { borderBottomWidth: 0 }]} onPress={() => setAboutModalVisible(true)}>
          <View style={[styles.iconWrapper, { backgroundColor: '#E8F5E9' }]}>
            <Ionicons name="flower" size={20} color="#4CAF50" />
          </View>
          <Text style={styles.menuText}>Về SunFlower</Text>
          <Ionicons name="chevron-forward" size={20} color="#CCC" />
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={logout} activeOpacity={0.8}>
        <Ionicons name="log-out" size={22} color="#FF4D4F" />
        <Text style={styles.logoutText}>Đăng xuất tài khoản</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={activeTab === 'posts' ? posts : []}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => (
          <PostItem
            item={item}
            token={token}
            currentUserId={user?._id}
            onAnswerSuccess={fetchPosts}
            onOpenOptions={(post: any) => showAlert('Thông báo', 'Hành động trên bài viết chưa hỗ trợ.', 'success')}
          />
        )}
        ListEmptyComponent={
          activeTab === 'menu' ? (
            renderMenu()
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="folder-open-outline" size={60} color="#E0E0E0" />
              <Text style={styles.emptyTitle}>Chưa có bài viết nào</Text>
              <Text style={styles.emptySub}>Bạn chưa chia sẻ bài tập nào lên cộng đồng.</Text>
            </View>
          )
        }
        contentContainerStyle={{ paddingBottom: 40 }}
      />

      {/* FEEDBACK MODAL */}
      <Modal visible={isFeedbackModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.feedbackContainer}>
            <View style={styles.feedbackHeader}>
              <Text style={styles.feedbackTitle}>Gửi phản hồi</Text>
              <TouchableOpacity onPress={() => setFeedbackModalVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.feedbackBody}>
              <TextInput
                style={styles.feedbackInput}
                placeholder="Nhập góp ý, báo lỗi hoặc mong muốn của bạn về ứng dụng..."
                placeholderTextColor="#999"
                multiline
                textAlignVertical="top"
                value={feedbackContent}
                onChangeText={setFeedbackContent}
              />
              <TouchableOpacity
                style={[styles.submitFeedbackBtn, !feedbackContent.trim() && { opacity: 0.6 }]}
                onPress={handleFeedbackSubmit}
                disabled={isSubmittingFeedback || !feedbackContent.trim()}
              >
                {isSubmittingFeedback ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.submitFeedbackBtnText}>Gửi phản hồi</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* RENAME MODAL */}
      <Modal visible={isRenameModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.feedbackContainer, { minHeight: 250 }]}>
            <View style={styles.feedbackHeader}>
              <Text style={styles.feedbackTitle}>Đổi tên</Text>
              <TouchableOpacity onPress={() => setRenameModalVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.feedbackBody}>
              <TextInput
                style={[styles.feedbackInput, { height: 50, marginBottom: 20 }]}
                placeholder="Nhập tên mới..."
                placeholderTextColor="#999"
                value={newUsername}
                onChangeText={setNewUsername}
              />
              <TouchableOpacity
                style={[styles.submitFeedbackBtn, !newUsername.trim() && { opacity: 0.6 }]}
                onPress={handleRenameSubmit}
                disabled={isSubmittingRename || !newUsername.trim()}
              >
                {isSubmittingRename ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={styles.submitFeedbackBtnText}>Lưu thay đổi</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* ABOUT MODAL */}
      <Modal visible={isAboutModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.feedbackContainer, { minHeight: 400 }]}>
            <View style={styles.feedbackHeader}>
              <Text style={styles.feedbackTitle}>Về SunFlower</Text>
              <TouchableOpacity onPress={() => setAboutModalVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.feedbackBody} showsVerticalScrollIndicator={false}>
              <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <Ionicons name="flower" size={60} color="#FFA000" />
                <Text style={{ fontSize: 20, color: Colors.text, fontWeight: '800', marginTop: 10 }}>SunFlower</Text>
                <Text style={{ fontSize: 13, color: Colors.textSecondary }}>Học & Kết nối</Text>
              </View>
              <Text style={{ fontSize: 15, color: Colors.text, lineHeight: 24, textAlign: 'justify', marginBottom: 12 }}>
                Ứng dụng SunFlower được phát triển với mục tiêu giúp bạn cải thiện kỹ năng ngoại ngữ một cách tự nhiên. Dựa trên phương pháp lặp lại ngắt quãng (Spaced Repetition), SunFlower sẽ tự động nhắc nhở bạn ôn tập từ vựng đúng vào Thời Điểm Vàng.
              </Text>
              <Text style={{ fontSize: 15, color: Colors.text, lineHeight: 24, textAlign: 'justify' }}>
                Bên cạnh đó, cộng đồng SunFlower là nơi bạn có thể chia sẻ kiến thức, mẹo học và giúp đỡ những người học khác. Chúc bạn có những phút giây học tập thật thú vị!
              </Text>
              <Text style={{ fontSize: 14, color: Colors.primary, marginTop: 30, textAlign: 'center', fontWeight: 'bold' }}>Phiên bản 1.0.0</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 4,
    borderColor: Colors.primary,
  },
  editAvatarBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.text,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  username: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  email: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 50,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 8,
  },
  statLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 10,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  menuContainer: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text,
    marginLeft: 14,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF1F0',
    borderRadius: 16,
    paddingVertical: 16,
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF4D4F',
  },
  tabsContainer: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: Colors.primary,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.primary,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  feedbackContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    padding: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  feedbackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  feedbackTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  feedbackBody: {
    flex: 1,
  },
  feedbackInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    height: 150,
    fontSize: 16,
    color: Colors.text,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  submitFeedbackBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitFeedbackBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});