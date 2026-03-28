import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, StatusBar, ScrollView, Modal, ActivityIndicator, TextInput, Alert, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { useFocusEffect, useScrollToTop } from '@react-navigation/native';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/vi';

dayjs.extend(relativeTime);
dayjs.locale('vi');
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAlert } from '../../contexts/AlertContext';
import { PostItem } from '../../components/PostItem';
import { registerForPushNotificationsAsync, scheduleSmartReminder } from '../../utils/notifications';
import { SaveVocabModal } from '../../components/SaveVocabModal';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { SHOP_ITEMS_MAP } from '../../constants/shopItems';
import { CommonActions } from '@react-navigation/native';

export const HomeScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const [isActionSheetVisible, setActionSheetVisible] = useState(false);
  const [selectedPostOptions, setSelectedPostOptions] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { learningLanguage, setLearningLanguage } = useSettingsStore();
  const [isImportModalVisible, setImportModalVisible] = useState(false);
  const [importTopicCode, setImportTopicCode] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState<'todo' | 'done'>('todo');
  const [locallyAnsweredIds, setLocallyAnsweredIds] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);
  const token = useAuthStore(state => state.token);
  const currentUser = useAuthStore(state => state.user) as any;
  const updateUser = useAuthStore(state => state.updateUser);
  const currentUserId = currentUser?._id;

  const [aiFlashcards, setAiFlashcards] = useState<any[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [selectedAiWord, setSelectedAiWord] = useState<any>(null);
  const [isSaveVocabModalVisible, setSaveVocabModalVisible] = useState(false);

  const listRef = useRef<any>(null);
  useScrollToTop(listRef);

  const [goldenTimeCount, setGoldenTimeCount] = useState(0);
  const [vocabStats, setVocabStats] = useState<any>(null);
  const goldenTimeScale = useRef(new Animated.Value(1)).current;

  const handleGoldenTimePressIn = () => {
    Animated.spring(goldenTimeScale, { toValue: 0.94, useNativeDriver: true }).start();
  };

  const handleGoldenTimePressOut = () => {
    Animated.spring(goldenTimeScale, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  const fetchVocabStats = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setVocabStats(res.data.data);
      }
    } catch (err) {
      console.log('Error fetching stats:', err);
    }
  };

  const fetchUserStats = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/users/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        updateUser({
          total_points: res.data.data.total_points,
          streak_days: res.data.data.streak_days,
        });
      }
    } catch (err) {
      console.log('Error fetching user stats:', err);
    }
  };

  const fetchGoldenTimeCount = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/golden-time`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setGoldenTimeCount(res.data.data.length);
      }
    } catch (err) {
      console.log('Error fetching golden time', err);
    }
  };

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${ENDPOINTS.API_URL}/posts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setPosts(response.data.data);
      }
    } catch (error) {
      console.log('Lỗi fetch posts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAiFlashcards = async () => {
    setIsAiLoading(true);
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/ai-flashcards`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { lang: learningLanguage },
        timeout: 10000
      });
      if (res.data.success && res.data.data && res.data.data.flashcards) {
        setAiFlashcards(res.data.data.flashcards);
      }
    } catch (err) {
      console.log('Error AI Flashcards:', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  React.useEffect(() => {
    if (token) {
      registerForPushNotificationsAsync().then((pushToken) => {
        if (pushToken) {
          axios.patch(`${ENDPOINTS.API_URL}/users/push-token`, { push_token: pushToken }, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(err => console.log('Lỗi lưu push token', err));
        }
      });
      fetchAiFlashcards();
    }
  }, [token]);

  React.useEffect(() => {
    if (vocabStats) {
      scheduleSmartReminder(goldenTimeCount, vocabStats.next_golden_time);
    }
  }, [goldenTimeCount, vocabStats]);

  useFocusEffect(
    useCallback(() => {
      if (token) {
        fetchPosts();
        fetchGoldenTimeCount();
        fetchVocabStats();
        fetchUserStats();
      }
    }, [token])
  );

  const openActionSheet = () => setActionSheetVisible(true);
  const closeActionSheet = () => setActionSheetVisible(false);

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
        showAlert('Thành công', 'Đã xoá bài viết', 'success');
        setPosts(posts.filter(p => p._id !== selectedPostOptions._id));
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể xoá', 'error');
    } finally {
      setIsDeleting(false);
      handleCloseOptions();
    }
  };

  const handleImportTopic = async () => {
    if (!importTopicCode.trim()) {
      return showAlert('Lỗi', 'Vui lòng nhập mã Topic', 'error');
    }
    setIsImporting(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/topics/clone`, {
        topic_id: importTopicCode.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        showAlert('Thành công', 'Đã lưu Topic thành công vào thư viện của bạn!', 'success');
        setImportModalVisible(false);
        setImportTopicCode('');
        onRefresh();
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể nhập Topic', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const handleReportPost = async () => {
    if (!selectedPostOptions) return;
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/reports`, {
        post_id: selectedPostOptions._id,
        reason: 'Nội dung vi phạm, sai sự thật, spam...',
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        showAlert('Thông báo', 'Đã gửi báo cáo cho bài viết này. Quản trị viên sẽ xem xét.', 'success');
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể gửi báo cáo', 'error');
    } finally {
      handleCloseOptions();
    }
  };

  const handleCreatePost = () => {
    closeActionSheet();
    navigation.navigate('CreatePost');
  };

  const handleCreateTopic = () => {
    closeActionSheet();
    navigation.navigate('CreateTopic');
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setLocallyAnsweredIds(new Set());
    fetchAiFlashcards();
    await Promise.all([fetchPosts(), fetchGoldenTimeCount(), fetchVocabStats(), fetchUserStats()]);
    setRefreshing(false);
  };

  const handleSetFilterType = (type: 'todo' | 'done') => {
    setFilterType(type);
    setLocallyAnsweredIds(new Set()); // Clear temporary visibility when switching tabs
  };

  const handleAnswerSuccess = async (postId: string) => {
    setLocallyAnsweredIds(prev => new Set(prev).add(postId));
    await fetchPosts();
  };

  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      if (post.post_type === 'normal') return filterType === 'todo';

      const hasAnswered = post.answers?.some((a: any) => a.user_id === currentUserId || a.user_id?._id === currentUserId);
      if (filterType === 'todo') {
        return !hasAnswered || locallyAnsweredIds.has(post._id);
      }
      if (filterType === 'done') return hasAnswered && !locallyAnsweredIds.has(post._id);
      return true;
    });
  }, [posts, filterType, currentUserId, locallyAnsweredIds]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* HEADER CHUNG */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* <Ionicons name="flower" size={26} color="#FFA000" style={{ marginRight: 6 }} /> */}
            <Text style={styles.appName}>SunFlower</Text>
          </View>
          <Text style={styles.appTagline}>Học & Kết nối</Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity
            style={styles.createPostBtn}
            onPress={openActionSheet}
          >
            <Ionicons name="add" size={32} color="#000" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Search')}
            style={styles.createPostBtn}
            activeOpacity={0.8}
          >
            <Ionicons name="search-outline" size={30} color={Colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.createPostBtn}
            onPress={() => navigation.navigate('Shop')}
            activeOpacity={0.8}
          >
            <Ionicons name="cart-outline" size={30} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          ref={listRef}
          data={filteredPosts}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <PostItem
              item={item}
              token={token}
              currentUserId={currentUserId}
              onAnswerSuccess={handleAnswerSuccess}
              onOpenOptions={handleOpenOptions}
              onPressUser={(userId: string) => {
                if (userId === currentUserId) {
                  navigation.navigate('Profile');
                } else {
                  navigation.navigate('PublicProfile', { userId });
                }
              }}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListHeaderComponent={
            <View>
              {/* TOP HERO BANNER */}
              <View style={styles.heroBanner}>
                <View style={styles.heroBannerContent}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.heroBannerLabel}>Tiến độ học tập</Text>
                    {vocabStats ? (
                      <>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                          <Text style={styles.heroBigNum}>{vocabStats.learnedCount}</Text>
                          <Text style={styles.heroTotalNum}>/{vocabStats.totalVocabs}</Text>
                          <Text style={styles.heroUnitText}> từ</Text>
                        </View>
                        {/* Progress Bar */}
                        <View style={styles.heroProgressTrack}>
                          <View style={[styles.heroProgressFill, {
                            width: vocabStats.totalVocabs > 0
                              ? `${Math.min((vocabStats.learnedCount / vocabStats.totalVocabs) * 100, 100)}%`
                              : '0%'
                          }]} />
                        </View>
                        <Text style={styles.heroProgressLabel}>
                          {vocabStats.totalVocabs > 0
                            ? `${Math.round((vocabStats.learnedCount / vocabStats.totalVocabs) * 100)}% hoàn thành`
                            : 'Bắt đầu học thôi!'}
                        </Text>
                      </>
                    ) : (
                      <Text style={styles.heroProgressLabel}>Đang tải...</Text>
                    )}
                  </View>

                  {/* Golden Time Badge */}
                  <TouchableOpacity
                    style={{ minWidth: 100 }}
                    activeOpacity={1}
                    onPressIn={handleGoldenTimePressIn}
                    onPressOut={handleGoldenTimePressOut}
                    onPress={() => {
                      if (goldenTimeCount > 0) {
                        navigation.navigate('Learn', { screen: 'Quiz', params: { topicId: 'golden', mode: 'golden_time', title: 'Thời Điểm Vàng' } })
                      }
                    }}
                  >
                    <Animated.View style={[
                      styles.goldenTimeBadge,
                      goldenTimeCount === 0 && styles.goldenTimeBadgeEmpty,
                      { transform: [{ scale: goldenTimeScale }] }
                    ]}>
                      {/* 3D Shadow Layer */}
                      <View style={[styles.goldenTimeShadow, goldenTimeCount === 0 && { backgroundColor: 'rgba(0,0,0,0.05)' }]} />
                      
                      <View style={[styles.goldenTimeFront, goldenTimeCount === 0 && { backgroundColor: 'rgba(255,255,255,0.3)' }]}>
                        <View style={[styles.goldenTimeBadgeIcon, goldenTimeCount === 0 && { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                          <Ionicons
                            name={
                              goldenTimeCount > 0 ? 'time' :
                              (vocabStats?.learnedCount > 0 ? 'checkmark-circle' : 'book-outline')
                            }
                            size={22}
                            color={goldenTimeCount > 0 ? '#FFD740' : 'rgba(255,255,255,0.7)'}
                          />
                        </View>
                        <Text style={[styles.goldenTimeBadgeTitle, goldenTimeCount === 0 && { color: 'rgba(0,0,0,0.5)', fontSize: 16 }]}>
                          {goldenTimeCount > 0 ? `${goldenTimeCount} từ` : (vocabStats?.learnedCount > 0 ? 'Đã ôn tập' : 'Chưa có từ')}
                        </Text>
                        <Text style={styles.goldenTimeBadgeSub}>
                          {goldenTimeCount > 0
                            ? 'Bắt đầu ôn ngay!'
                            : (vocabStats?.learnedCount > 0
                                ? (vocabStats?.next_golden_time ? `Lần tới: ${dayjs(vocabStats.next_golden_time).fromNow()}` : 'Hoàn thành rồi!')
                                : 'Hãy học từ vựng trước')
                          }
                        </Text>
                      </View>
                    </Animated.View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* STATS CHART CARD */}
              {vocabStats && (
                <View style={styles.statsCard}>
                  <Text style={styles.chartTitle}>Cấp độ nhớ</Text>
                  <View style={styles.chartWrapper}>
                    <View style={styles.chartGrid}>
                      <View style={styles.chartGridLine} />
                      <View style={styles.chartGridLine} />
                      <View style={styles.chartGridLine} />
                      <View style={styles.chartGridLine} />
                    </View>
                    <View style={styles.chartBars}>
                      {[
                        { label: 'Lv1', key: '1', color: '#BDBDBD' },
                        { label: 'Lv2', key: '2', color: '#FFCA28' },
                        { label: 'Lv3', key: '3', color: '#FF7043' },
                        { label: 'Lv4', key: '4', color: '#66BB6A' },
                        { label: 'Lv5', key: '5', color: '#29B6F6' },
                        { label: 'Nhớ sâu', key: 'Nhớ sâu', color: '#1E88E5' },
                      ].map((bar, i) => {
                        const val = vocabStats.levels[bar.key] || 0;
                        const maxCount = Math.max(...Object.values(vocabStats.levels) as number[], 1);
                        const heightPct = val > 0 ? Math.max((val / maxCount) * 100, 5) : 0;
                        return (
                          <View key={i} style={styles.chartBarCol}>
                            <Text style={styles.chartBarVal}>{val > 0 ? val : '-'}</Text>
                            <View style={styles.chartBarTrack}>
                              <View style={[styles.chartBarFill, { height: `${heightPct}%`, backgroundColor: bar.color }]} />
                            </View>
                            <Text style={[styles.chartBarLabel, bar.key === 'Nhớ sâu' && { width: 44, textAlign: 'center' }]}>{bar.label}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                </View>
              )}
              {/* AI FLASHCARDS BANNER */}
              <View style={styles.aiFlashcardContainer}>
                {isAiLoading ? (
                  <ActivityIndicator style={{ marginVertical: 20 }} color={Colors.primary} />
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.aiFlashcardScroll}>
                    {aiFlashcards.map((fc, idx) => (
                      <View key={idx} style={styles.aiFlashcardItem}>
                        <View>
                          <Text style={styles.fcWordEn}>{fc.target_word}</Text>
                          <Text style={styles.fcPronunciation}>{fc.pronunciation} <Text style={styles.fcType}>({fc.type})</Text></Text>
                          <Text style={styles.fcWordVi} numberOfLines={2}>{fc.native_meaning}</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.fcAddBtn}
                          onPress={() => {
                            setSelectedAiWord({
                              targetWord: fc.target_word,
                              nativeMeaning: fc.native_meaning,
                              type: fc.type,
                              pronunciation: fc.pronunciation,
                              exampleTarget: fc.example_target,
                              exampleNative: fc.example_native
                            });
                            setSaveVocabModalVisible(true);
                          }}
                        >
                          <Ionicons name="add" size={24} color="#000" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>

              <View style={styles.filterTabs}>
                <TouchableOpacity
                  style={[styles.filterTab, filterType === 'todo' && styles.filterTabActive]}
                  onPress={() => handleSetFilterType('todo')}
                >
                  <Text style={[styles.filterTabText, filterType === 'todo' && styles.filterTabTextActive]}>Chưa làm</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.filterTab, filterType === 'done' && styles.filterTabActive]}
                  onPress={() => handleSetFilterType('done')}
                >
                  <Text style={[styles.filterTabText, filterType === 'done' && styles.filterTabTextActive]}>Đã hoàn thành</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="folder-open-outline" size={60} color="#E0E0E0" />
              <Text style={styles.emptyTitle}>Chưa có bài viết nào</Text>
              <Text style={styles.emptySub}>Không còn gì để xem ở mục này cả!</Text>
            </View>
          }
        />
      )}

      <Modal
        visible={isActionSheetVisible}
        transparent
        animationType="fade"
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeActionSheet}
        >
          <View style={styles.actionSheet}>
            <View style={styles.actionSheetHandle} />
            <Text style={styles.actionSheetTitle}>Tạo mới</Text>

            <TouchableOpacity style={styles.actionItem} onPress={handleCreatePost}>
              <View style={[styles.actionIconContainer, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="document-text" size={24} color="#1E88E5" />
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionItemText}>Tạo Post</Text>
                <Text style={styles.actionItemSubtext}>Chia sẻ bài viết, câu hỏi bài tập</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionItem} onPress={handleCreateTopic}>
              <View style={[styles.actionIconContainer, { backgroundColor: '#F3E5F5' }]}>
                <Ionicons name="albums" size={24} color="#8E24AA" />
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionItemText}>Tạo Topic mới</Text>
                <Text style={styles.actionItemSubtext}>Tự tạo chủ đề học tập riêng của bạn</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionItem} onPress={() => { closeActionSheet(); setImportModalVisible(true); }}>
              <View style={[styles.actionIconContainer, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="download" size={24} color="#4CAF50" />
              </View>
              <View style={styles.actionTextContainer}>
                <Text style={styles.actionItemText}>Nhập Topic chia sẻ</Text>
                <Text style={styles.actionItemSubtext}>Dán mã Topic từ cộng đồng/bạn bè</Text>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={!!selectedPostOptions}
        transparent
        animationType="fade"
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={handleCloseOptions}
        >
          <View style={styles.actionSheet}>
            <View style={styles.actionSheetHandle} />
            <Text style={styles.actionSheetTitle}>Tuỳ chọn bài viết</Text>

            {(selectedPostOptions?.user_id?._id === currentUserId || selectedPostOptions?.user_id === currentUserId) ? (
              <TouchableOpacity style={styles.actionItem} onPress={handleDeletePost} disabled={isDeleting}>
                <View style={[styles.actionIconContainer, { backgroundColor: '#FFEBEE' }]}>
                  {isDeleting ? <ActivityIndicator color="#F44336" /> : <Ionicons name="trash" size={24} color="#F44336" />}
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={[styles.actionItemText, { color: '#F44336' }]}>Xoá bài viết</Text>
                  <Text style={styles.actionItemSubtext}>Bài viết sẽ bị xoá vĩnh viễn khỏi hệ thống</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.actionItem} onPress={handleReportPost}>
                <View style={[styles.actionIconContainer, { backgroundColor: '#FFF3E0' }]}>
                  <Ionicons name="warning" size={24} color="#FF9800" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionItemText}>Báo cáo bài viết</Text>
                  <Text style={styles.actionItemSubtext}>Nội dung vi phạm, sai sự thật, spam...</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={isImportModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, minHeight: 250 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: Colors.text }}>Nhập mã Topic</Text>
              <TouchableOpacity onPress={() => setImportModalVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <View>
              <TextInput
                style={{ backgroundColor: '#F5F5F5', borderRadius: 12, padding: 16, height: 55, fontSize: 16, color: Colors.text, marginBottom: 20, borderWidth: 1, borderColor: '#EAEAEA' }}
                placeholder="Dán mã (Topic Code) vào đây..."
                placeholderTextColor="#999"
                value={importTopicCode}
                onChangeText={setImportTopicCode}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={{ backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center', opacity: (!importTopicCode.trim() || isImporting) ? 0.6 : 1 }}
                onPress={handleImportTopic}
                disabled={isImporting || !importTopicCode.trim()}
              >
                {isImporting ? (
                  <ActivityIndicator color={Colors.white} />
                ) : (
                  <Text style={{ color: Colors.white, fontSize: 16, fontWeight: '700' }}>Tải Topic về máy</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <SaveVocabModal
        visible={isSaveVocabModalVisible}
        onClose={() => setSaveVocabModalVisible(false)}
        initialData={selectedAiWord}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.white,
  },
  headerLeft: {
    flexDirection: 'column',
  },
  appName: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  appTagline: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: -1,
  },
  avatarBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, resizeMode: 'cover', borderWidth: 1, borderColor: '#FFDE38' },
  createPostBtn: {
    padding: 4,
  },

  listContent: {
    paddingHorizontal: 0,
    paddingTop: 10,
    paddingBottom: 80,
  },

  // --- HERO BANNER ---
  heroBanner: {
    backgroundColor: Colors.primary,
    paddingTop: 20,
    paddingBottom: 60,
    paddingHorizontal: 20,
    marginBottom: -44,
  },
  heroBannerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroBannerLabel: {
    color: 'rgba(0,0,0,0.6)', // Softer black for label
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  heroBigNum: {
    fontSize: 52,
    fontWeight: '900',
    color: '#000',
    lineHeight: 56,
  },
  heroTotalNum: {
    fontSize: 22,
    color: 'rgba(0,0,0,0.7)',
    marginBottom: 8,
    marginLeft: 2,
    fontWeight: '700',
  },
  heroUnitText: {
    fontSize: 16,
    color: 'rgba(0,0,0,0.5)',
    marginBottom: 8,
    fontWeight: '700',
  },
  heroProgressTrack: {
    height: 10,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 5,
    marginTop: 10,
    marginBottom: 6,
    overflow: 'hidden',
    maxWidth: '85%',
  },
  heroProgressFill: {
    height: '100%',
    backgroundColor: '#FFF',
    borderRadius: 5,
  },
  heroProgressLabel: {
    color: '#000',
    fontSize: 13,
    fontWeight: '800',
  },
  goldenTimeBadge: {
    borderRadius: 22,
    minHeight: 90,
    justifyContent: 'center',
  },
  goldenTimeShadow: {
    position: 'absolute',
    top: 4,
    left: 0,
    right: 0,
    bottom: -4,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 22,
  },
  goldenTimeFront: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  goldenTimeBadgeEmpty: {
    // Handled in JSX
  },
  goldenTimeBadgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,222,56,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  goldenTimeBadgeTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#D97706',
  },
  goldenTimeBadgeSub: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
    marginTop: 2,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  // --- STATS CHART ---
  statsCard: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
    zIndex: 10,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 14,
  },
  chartWrapper: {
    height: 160,
    position: 'relative',
    marginTop: 10,
  },
  chartGrid: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  chartGridLine: {
    height: 1,
    backgroundColor: '#F0F0F0',
  },
  chartBars: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  chartBarCol: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    width: 34,
  },
  chartBarVal: {
    fontSize: 10,
    color: '#666',
    marginBottom: 4,
  },
  chartBarTrack: {
    flex: 1,
    justifyContent: 'flex-end',
    width: 20,
  },
  chartBarFill: {
    width: '100%',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  chartBarLabel: {
    position: 'absolute',
    bottom: -24,
    fontSize: 11,
    color: '#333',
    fontWeight: '500',
  },

  goldenTimeMiniBanner: {
    backgroundColor: '#FFF8E1',
    borderWidth: 1,
    borderColor: '#FFC107',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    width: 155, // Fixed width to keep it neat
    marginTop: -2, // Align elegantly
  },
  goldenTimeMiniTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F57C00',
  },
  goldenTimeMiniDesc: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
    fontWeight: '600',
  },
  filterTabs: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    marginHorizontal: 16,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  filterTabActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterTabTextActive: {
    color: Colors.primary,
  },
  aiFlashcardContainer: {
    marginBottom: 20,
    marginTop: 0,
  },
  aiFlashcardScroll: {
    paddingHorizontal: 16,
    gap: 12,
  },
  aiFlashcardItem: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    width: 240,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginRight: 12, // fallback margin if gap isn't supported perfectly
  },
  fcWordEn: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 2,
  },
  fcPronunciation: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
  },
  fcType: {
    color: '#FF9800',
    fontStyle: 'italic',
  },
  fcWordVi: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
    width: 140,
  },
  fcAddBtn: {
    backgroundColor: Colors.primary,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postCard: {
    backgroundColor: Colors.white,
    borderRadius: 18,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  userInfo: {
    marginLeft: 12,
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  time: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  streakText: {
    marginLeft: 4,
    fontWeight: '700',
    color: '#FF9800',
    fontSize: 14,
  },

  content: {
    fontSize: 16,
    lineHeight: 24,
    color: Colors.text,
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 260,
    borderRadius: 14,
    marginBottom: 14,
  },
  exerciseBlock: {
    backgroundColor: '#F9F9F9',
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  exerciseTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#000',
    marginBottom: 6,
  },
  exerciseQuestion: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
    fontWeight: '400',
  },
  orderWordsPreview: {
    marginBottom: 16,
  },
  chunksWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chunkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingRight: 8,
    overflow: 'hidden',
  },
  chunkNum: {
    backgroundColor: '#E0E0E0',
    color: Colors.textSecondary,
    fontWeight: 'bold',
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: 13,
  },
  chunkText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
    marginLeft: 8,
    paddingVertical: 4,
  },
  optionsContainer: {
    gap: 8,
  },
  optionBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionSelected: {
    backgroundColor: '#E3F2FD',
    borderColor: '#2196F3',
  },
  optionCorrect: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  optionError: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  optionText: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
  },
  optionTextWhite: {
    color: '#fff',
  },
  translateContainer: {
    gap: 10,
  },
  translateInput: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    minHeight: 60,
    textAlignVertical: 'top',
    fontSize: 15,
  },
  translateInputDisabled: {
    backgroundColor: '#F5F5F5',
    color: Colors.textSecondary,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  feedbackText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  textSuccess: {
    color: '#4CAF50',
  },
  textDanger: {
    color: '#F44336',
  },
  feedbackContainer: {
    marginTop: 8,
    padding: 10,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  correctAnswerLabel: {
    fontSize: 14,
    color: '#2E7D32',
    marginTop: 6,
    fontWeight: '600',
  },
  correctAnswerText: {
    fontWeight: 'bold',
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
  },
  actionSheetHandle: {
    width: 40,
    height: 5,
    backgroundColor: '#E0E0E0',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  actionSheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 20,
    textAlign: 'center',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actionIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionItemText: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  actionItemSubtext: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 16,
  },
  emptySub: {
    fontSize: 14,
    color: '#999',
    marginTop: 6,
  },
});