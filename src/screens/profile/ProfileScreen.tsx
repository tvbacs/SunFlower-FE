import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { Text, TextInput } from "../../components/common/CustomText";
import { View, StyleSheet, Image, TouchableOpacity, ScrollView, RefreshControl, Platform, Alert, FlatList, Modal, KeyboardAvoidingView, Switch, ActivityIndicator } from 'react-native';

import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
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
import { AnimatedFrame } from '../../components/common/AnimatedFrame';
import { speak } from '../../utils/speech';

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
  const [isVoiceSettingsVisible, setVoiceSettingsVisible] = useState(false);

  const { voice, updateVoice, learningLanguage, quizLimit, setQuizLimit } = useSettingsStore();


  const [selectedPostOptions, setSelectedPostOptions] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);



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

  const handleOpenOptions = (post: any) => setSelectedPostOptions(post);
  const handleCloseOptions = () => setSelectedPostOptions(null);

  const handleDeletePost = async () => {
    if (!selectedPostOptions) return;
    setIsDeleting(true);
    try {
      const res = await axios.delete(`${ENDPOINTS.API_URL}/posts/${selectedPostOptions._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        showAlert('Thành công', 'Đã xoá bài viết của bạn', 'success');
        setPosts(posts.filter(p => p._id !== selectedPostOptions._id));
        handleCloseOptions();
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể xoá bài viết', 'error');
    } finally {
      setIsDeleting(false);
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

  const handleOpenQuizLimitSettings = () => {
    Alert.alert(
      'Số từ học mỗi phiên',
      'Chọn số lượng từ mới bạn muốn học trong mỗi phiên Quiz.',
      [
        { text: '3 từ', onPress: () => setQuizLimit(3) },
        { text: '5 từ (Chuẩn)', onPress: () => setQuizLimit(5) },
        { text: '10 từ (Nhiều)', onPress: () => setQuizLimit(10) },
        { text: 'Hủy', style: 'cancel' }
      ]
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.backBtn}
        activeOpacity={0.7}
      >
        <Ionicons name="chevron-back" size={24} color={Colors.text} />
      </TouchableOpacity>
      <View style={styles.avatarContainer}>
        {user?.avatar_url ? (
          <Image
            source={{ uri: user.avatar_url }}
            style={[styles.avatar, user?.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame]?.color ? { borderColor: SHOP_ITEMS_MAP[user.equipped_avatar_frame].color } : null]}
          />
        ) : (
          <View style={[styles.avatar, { backgroundColor: '#FFCA28', justifyContent: 'center', alignItems: 'center' }, user?.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame]?.color ? { borderColor: SHOP_ITEMS_MAP[user.equipped_avatar_frame].color } : null]}>
            <Text style={{ fontSize: 40, fontWeight: '900', color: '#fff' }}>
              {(user?.username || 'S').charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        {user?.equipped_avatar_frame && SHOP_ITEMS_MAP[user.equipped_avatar_frame] && (
          <AnimatedFrame
            source={SHOP_ITEMS_MAP[user.equipped_avatar_frame].image}
            style={{ width: 40, height: 40, position: 'absolute', bottom: 0, right: 0, zIndex: 10, borderRadius: 20 }}
            frameId={user.equipped_avatar_frame}
          />
        )}
        <TouchableOpacity
          style={styles.editAvatarBtn}
          onPress={handleUpdateAvatar}
          disabled={uploadingAvatar}
        >
          {uploadingAvatar ? (
            <SunFlowerLoading size={20} />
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

        <TouchableOpacity style={[styles.menuItem, { opacity: 0.5 }]} disabled={true}>
          <View style={[styles.iconWrapper, { backgroundColor: '#F3E5F5' }]}>
            <Ionicons name="language" size={20} color="#9C27B0" />
          </View>
          <Text style={styles.menuText}>Chọn ngôn ngữ</Text>
          <Ionicons name="chevron-forward" size={20} color="#EEE" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setFeedbackModalVisible(true)}>
          <View style={[styles.iconWrapper, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="chatbubble-ellipses" size={20} color="#2196F3" />
          </View>
          <Text style={styles.menuText}>Gửi phản hồi</Text>
          <Ionicons name="chevron-forward" size={20} color="#CCC" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={handleOpenQuizLimitSettings}>
          <View style={[styles.iconWrapper, { backgroundColor: '#E0F2F1' }]}>
            <Ionicons name="list-outline" size={20} color="#009688" />
          </View>
          <Text style={styles.menuText}>Số từ học mỗi phiên</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ marginRight: 4, fontWeight: '700', color: Colors.primary }}>{quizLimit} từ</Text>
            <Ionicons name="chevron-forward" size={20} color="#CCC" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setVoiceSettingsVisible(true)}>
          <View style={[styles.iconWrapper, { backgroundColor: '#FFF8E1' }]}>
            <Ionicons name="mic" size={20} color="#FFA000" />
          </View>
          <Text style={styles.menuText}>Chọn giọng đọc</Text>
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
      
      {/* Spacer to prevent nav bar overlap */}
      <View style={{ height: 40 }} />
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
            onOpenOptions={handleOpenOptions}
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
        contentContainerStyle={{ paddingBottom: 60 }}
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
                  <SunFlowerLoading size={24} />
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
                  <SunFlowerLoading size={24} />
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
              <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 6, textAlign: 'center' }}>Ngày khởi tạo: 25/03/2026</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* VOICE SETTINGS MODAL */}
      <Modal visible={isVoiceSettingsVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.feedbackContainer, { padding: 0, flex: 0, minHeight: 480 }]}>
            <View style={[styles.feedbackHeader, { padding: 24, paddingBottom: 16 }]}>
              <Text style={styles.feedbackTitle}>Chọn giọng đọc 🎤</Text>

              <TouchableOpacity onPress={() => setVoiceSettingsVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ paddingHorizontal: 24, maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.voiceSettingLabel}>Giới tính giọng nói:</Text>
              <View style={[styles.voiceRateRow, { marginBottom: 10 }]}>
                {[
                  { id: 'female', name: 'Giọng Nữ', icon: 'woman' },
                  { id: 'male', name: 'Giọng Nam', icon: 'man' }
                ].map(g => (
                  <TouchableOpacity
                    key={g.id}
                    style={[styles.voiceRateBtn, voice.gender === g.id && styles.voiceRateBtnActive, { flex: 1, flexDirection: 'row', gap: 8, justifyContent: 'center' }]}
                    onPress={() => updateVoice({ gender: g.id as any })}
                  >
                    <Ionicons name={g.icon as any} size={18} color={voice.gender === g.id ? Colors.primary : '#6B7280'} />
                    <Text style={[styles.voiceRateBtnText, voice.gender === g.id && styles.voiceRateBtnTextActive]}>{g.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.voiceSettingLabel}>Tốc độ đọc: {voice.rate}</Text>

              <View style={styles.voiceRateRow}>
                {[0.7, 0.8, 0.9, 1.0, 1.1].map(r => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.voiceRateBtn, voice.rate === r && styles.voiceRateBtnActive]}
                    onPress={() => updateVoice({ rate: r })}
                  >
                    <Text style={[styles.voiceRateBtnText, voice.rate === r && styles.voiceRateBtnTextActive]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.voiceSettingLabel}>Chất lượng giọng ({learningLanguage.toUpperCase()}):</Text>
              {[
                { id: 'en-US', name: 'Tiếng Anh (Mỹ)' },
                { id: 'en-GB', name: 'Tiếng Anh (Anh)' },
                { id: 'en-AU', name: 'Tiếng Anh (Úc)' },
                { id: 'en-IN', name: 'Tiếng Anh (Ấn Độ)' }
              ].map((v) => (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.voiceItem, voice.voiceIdentifier === v.id && styles.voiceItemActive]}
                  onPress={() => updateVoice({ voiceIdentifier: v.id, language: v.id })}
                >
                  <View style={styles.voiceIconBg}>
                    <Ionicons name="mic-outline" size={20} color={voice.voiceIdentifier === v.id ? Colors.primary : '#9CA3AF'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.voiceName, voice.voiceIdentifier === v.id && { color: Colors.primary }]}>{v.name}</Text>
                    <Text style={styles.voiceLangSub}>Chất lượng cao</Text>
                  </View>
                  {voice.voiceIdentifier === v.id && (
                    <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={{ padding: 24, paddingTop: 12 }}>
              <TouchableOpacity
                style={styles.voiceTestBtn}
                onPress={() => speak('Hello, welcome to Sun Flower. This is your AI voice.')}
              >
                <Ionicons name="volume-high" size={22} color="#FFF" style={{ marginRight: 8 }} />
                <Text style={styles.voiceTestBtnText}>Nghe thử giọng này</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* POST OPTIONS MODAL */}
      <Modal
        visible={!!selectedPostOptions}
        transparent
        animationType="fade"
      >
        <TouchableOpacity
          style={styles.actionSheetOverlay}
          activeOpacity={1}
          onPress={handleCloseOptions}
        >

          <View style={styles.actionSheet}>
            <View style={styles.actionSheetHandle} />
            <Text style={styles.actionSheetTitle}>Tuỳ chọn bài viết</Text>

            <TouchableOpacity style={styles.actionItem} onPress={handleDeletePost} disabled={isDeleting}>
              <View style={[styles.actionIconContainer, { backgroundColor: '#FFEBEE' }]}>
                {isDeleting ? <ActivityIndicator color="#F44336" /> : <Ionicons name="trash" size={24} color="#F44336" />}
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={[styles.actionItemText, { color: '#F44336' }]}>Xoá bài viết</Text>
                <Text style={styles.actionItemSubtext}>Bài viết sẽ bị xoá vĩnh viễn khỏi hệ thống</Text>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>

  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  backBtn: {
    position: 'absolute',
    top: 16,
    left: 16,
    zIndex: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: Colors.white,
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
    left: 0,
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
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 24,
    padding: 4,
    marginTop: 24,
    marginBottom: 4,
    width: '85%',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 20,
  },
  tabActive: {
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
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
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  // Voice Settings
  voiceSettingLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 14,
    marginBottom: 10,
  },
  voiceRateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  voiceRateBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  voiceRateBtnActive: {
    backgroundColor: Colors.primary + '10',

    borderColor: Colors.primary,
  },
  voiceRateBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  voiceRateBtnTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  voiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderRadius: 16,
    marginBottom: 10,
  },
  voiceItemActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',

  },
  voiceIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  voiceName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  voiceLangSub: {
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  voiceTestBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  voiceTestBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },

  // Action Sheet Styles
  actionSheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },

  actionSheet: {
    backgroundColor: Colors.white ?? '#FFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  actionSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  actionSheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text ?? '#000',
    marginBottom: 20,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionItemText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text ?? '#000',
  },
  actionItemSubtext: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 2,
  },
});

