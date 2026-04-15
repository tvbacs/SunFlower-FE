import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, StatusBar, ScrollView, Modal, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Animated, AppState } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import AsyncStorage from '@react-native-async-storage/async-storage';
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
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Feather from 'react-native-vector-icons/Feather';
import { useAlert } from '../../contexts/AlertContext';
import { PostItem } from '../../components/PostItem';
import { registerForPushNotificationsAsync, scheduleSmartReminder } from '../../utils/notifications';
import { SaveVocabModal } from '../../components/SaveVocabModal';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { SHOP_ITEMS_MAP } from '../../constants/shopItems';
import { CommonActions } from '@react-navigation/native';
import { Skeleton } from '../../components/common/Skeleton';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { AnimatedFrame } from '../../components/common/AnimatedFrame';

const AXIOS_TIMEOUT = 25000; // 25s timeout for safer network handling (Handles cold starts)

export const HomeScreen = ({ navigation, route }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  // Animated Decor Blobs Logic
  const blob1Anim = useRef(new Animated.Value(0)).current;
  const blob2Anim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const startFloatingAnim = (anim: Animated.Value, duration: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration, useNativeDriver: true }),
        ])
      ).start();
    };
    startFloatingAnim(blob1Anim, 6000);
    startFloatingAnim(blob2Anim, 8000);
  }, []);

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
  const [communityTopics, setCommunityTopics] = useState<any[]>([]);
  const [isLoadingCommunity, setIsLoadingCommunity] = useState(false);
  const hasFetchedAi = useRef(false);
  const hasFetchedCommunity = useRef(false);
  const hasFetchedInitial = useRef(false);
  const lastFetchMetadataTime = useRef(0); // Cooldown for auto-refresh

  const handleGoldenTimePressIn = () => {
    Animated.spring(goldenTimeScale, { toValue: 0.94, useNativeDriver: true }).start();
  };

  const handleGoldenTimePressOut = () => {
    Animated.spring(goldenTimeScale, { toValue: 1, friction: 3, useNativeDriver: true }).start();
  };

  const fetchHomeMetadata = async (silent = false) => {
    // Throttle: don't fetch if just did it recently (< 10s) unless forced
    const now = Date.now();
    lastFetchMetadataTime.current = now;

    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/users/home-metadata`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { lang: learningLanguage },
        timeout: AXIOS_TIMEOUT
      });
      if (res.data.success) {
        const { total_points, streak_days, vocabStats: vStats, goldenTimeCount: gtCount } = res.data.data;

        setVocabStats(vStats);
        setGoldenTimeCount(gtCount);
        updateUser({ total_points, streak_days });
        AsyncStorage.setItem(`cached_home_metadata_${learningLanguage}`, JSON.stringify(res.data.data));
      }
    } catch (err) {
      console.log('Error fetching home metadata:', err);
    }
  };

  const fetchPosts = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const response = await axios.get(`${ENDPOINTS.API_URL}/posts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setPosts(response.data.data);
        AsyncStorage.setItem('cached_posts', JSON.stringify(response.data.data));
      }
    } catch (error) {
      console.log('Lỗi fetch posts:', error);
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  const fetchAiFlashcards = async (refresh = false) => {
    setIsAiLoading(true);
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/ai-flashcards`, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          lang: learningLanguage,
          refresh: refresh ? 'true' : 'false'
        },
        timeout: AXIOS_TIMEOUT
      });
      if (res.data.success && res.data.data && res.data.data.flashcards) {
        setAiFlashcards(res.data.data.flashcards);
        AsyncStorage.setItem(`cached_ai_flashcards_${learningLanguage}`, JSON.stringify(res.data.data.flashcards));
      }
    } catch (err) {
      console.log('Error AI Flashcards:', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const fetchCommunityTopics = async () => {
    setIsLoadingCommunity(true);
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/topics/community`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { lang: learningLanguage },
        timeout: AXIOS_TIMEOUT
      });
      if (res.data.success) {
        setCommunityTopics(res.data.data);
        AsyncStorage.setItem(`cached_community_topics_${learningLanguage}`, JSON.stringify(res.data.data));
      }
    } catch (err) {
      console.log('Error fetching community topics:', err);
    } finally {
      setIsLoadingCommunity(false);
    }
  };

  React.useEffect(() => {
    // Load cached data
    const loadCache = async () => {
      try {
        const cachedPosts = await AsyncStorage.getItem('cached_posts');
        if (cachedPosts) {
          setPosts(JSON.parse(cachedPosts));
          setIsLoading(false);
        }

        const [cachedAi, cachedCommunity, cachedHomeMeta] = await Promise.all([
          AsyncStorage.getItem(`cached_ai_flashcards_${learningLanguage}`),
          AsyncStorage.getItem(`cached_community_topics_${learningLanguage}`),
          AsyncStorage.getItem(`cached_home_metadata_${learningLanguage}`)
        ]);
        if (cachedAi) setAiFlashcards(JSON.parse(cachedAi));
        if (cachedCommunity) setCommunityTopics(JSON.parse(cachedCommunity));
        if (cachedHomeMeta) {
          const meta = JSON.parse(cachedHomeMeta);
          if (meta.vocabStats) setVocabStats(meta.vocabStats);
          if (meta.goldenTimeCount !== undefined) setGoldenTimeCount(meta.goldenTimeCount);
        }

      } catch (e) {
        console.log('Error loading cache:', e);
      }
    };
    loadCache();
  }, [learningLanguage]);

  React.useEffect(() => {
    if (token) {
      registerForPushNotificationsAsync().then((pushToken) => {
        if (pushToken) {
          axios.patch(`${ENDPOINTS.API_URL}/users/push-token`, { push_token: pushToken }, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(err => console.log('Lỗi lưu push token', err));
        }
      });

      // Reset flags to trigger lazy load for new language
      hasFetchedAi.current = false;
      hasFetchedCommunity.current = false;
      hasFetchedInitial.current = false;
      // Note: fetchHomeMetadata and fetchAiQuote will be handled by useFocusEffect below
    }
  }, [token, learningLanguage]);


  React.useEffect(() => {
    if (vocabStats) {
      scheduleSmartReminder(goldenTimeCount, vocabStats.next_golden_time);
    }
  }, [goldenTimeCount, vocabStats]);

  // Auto-refresh golden time khi next_golden_time đã tới hạn
  React.useEffect(() => {
    if (!token || !vocabStats?.next_golden_time || goldenTimeCount > 0) return;

    const nextTime = new Date(vocabStats.next_golden_time).getTime();
    const now = Date.now();
    const msUntilDue = nextTime - now;

    if (msUntilDue <= 0) {
      // Đã quá hạn nhưng data cũ — fetch lại nhưng có giới hạn tần suất
      fetchHomeMetadata(true); // silent
      return;
    }

    // Đặt timer refresh đúng khi golden time tới
    const timer = setTimeout(() => {
      fetchHomeMetadata();
    }, Math.min(msUntilDue + 1000, 60 * 60 * 1000)); // max 1h

    return () => clearTimeout(timer);
  }, [vocabStats?.next_golden_time, goldenTimeCount, token]);

  const lastRefreshTime = useRef<number>(0);

  useFocusEffect(
    useCallback(() => {
      if (token) {
        // Luôn cập nhật các thông số học tập khi màn hình được focus
        fetchHomeMetadata();

        // Kiểm tra xem có yêu cầu làm mới từ màn hình khác (vd: CreatePost) không
        const refreshTime = (route.params as any)?.refresh;
        if (refreshTime && refreshTime > lastRefreshTime.current) {
          lastRefreshTime.current = refreshTime;
          fetchPosts(true);
        }

        if (!hasFetchedInitial.current) {
          // If we already have cached posts, fetch silently in background
          const silent = posts.length > 0;
          fetchPosts(silent);
          hasFetchedInitial.current = true;
        }

        // Lazy load heavy items if not fetched yet
        if (!hasFetchedAi.current) {
          setTimeout(fetchAiFlashcards, 500); // Slight delay for smoothness
          hasFetchedAi.current = true;
        }
        if (!hasFetchedCommunity.current) {
          setTimeout(fetchCommunityTopics, 800);
          hasFetchedCommunity.current = true;
        }
      }

      // Listen for app coming back to foreground
      const sub = AppState.addEventListener('change', (nextState) => {
        if (nextState === 'active' && token) {
          fetchPosts(true); // silent
          fetchHomeMetadata();
        }
      });

      return () => sub.remove();
    }, [token, learningLanguage])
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
        headers: { Authorization: `Bearer ${token}` },
        timeout: AXIOS_TIMEOUT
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
        headers: { Authorization: `Bearer ${token}` },
        timeout: AXIOS_TIMEOUT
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
        headers: { Authorization: `Bearer ${token}` },
        timeout: AXIOS_TIMEOUT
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
    // Refresh basic meta, posts, community
    await Promise.all([fetchPosts(), fetchHomeMetadata(), fetchCommunityTopics()]);
    fetchAiFlashcards(true); // force refresh AI suggestions on pull-to-refresh
    setRefreshing(false);
  };

  const handleSetFilterType = (type: 'todo' | 'done') => {
    setFilterType(type);
    setLocallyAnsweredIds(new Set()); // Clear temporary visibility when switching tabs
  };

  const handleAnswerSuccess = async (postId: string) => {
    setLocallyAnsweredIds(prev => new Set(prev).add(postId));
    await fetchPosts(true); // silent refresh, no full-screen spinner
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
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity 
            style={styles.avatarBtn} 
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.8}
          >
            <View style={{ width: 42, height: 42, position: 'relative' }}>
              {currentUser?.avatar_url ? (
                <Image 
                  source={{ uri: currentUser.avatar_url }} 
                  style={[
                    styles.headerAvatar, 
                    currentUser?.equipped_avatar_frame && SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame]?.color 
                      ? { borderColor: SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame].color, borderWidth: 2 } 
                      : null
                  ]} 
                />
              ) : (
                <View style={[
                  styles.headerAvatar, 
                  { backgroundColor: Colors.primary + '15', justifyContent: 'center', alignItems: 'center' },
                  currentUser?.equipped_avatar_frame && SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame]?.color 
                    ? { borderColor: SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame].color, borderWidth: 2 } 
                    : { borderWidth: 2, borderColor: Colors.primary }
                ]}>
                  <Ionicons name="person" size={20} color={Colors.primary} />
                </View>
              )}
              {currentUser?.equipped_avatar_frame && SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame] && (
                <AnimatedFrame
                  source={SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame].image}
                  style={{ width: 18, height: 18, position: 'absolute', bottom: -2, right: -2, zIndex: 10, borderRadius: 9 }}
                  frameId={currentUser.equipped_avatar_frame}
                />
              )}
            </View>
          </TouchableOpacity>
          <View style={{ marginLeft: 10 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text }}>
              Hello, {currentUser?.username?.split(' ')[0] || 'bạn'}
            </Text>
            <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 1 }}>
              {dayjs().format('dddd, DD MMM')}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity
            style={styles.createPostBtn}
            onPress={openActionSheet}
          >
            <Ionicons name="add" size={32} color={Colors.text} />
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
        ListFooterComponent={
          isLoading ? (
            <View style={{ paddingVertical: 20 }}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          ) : null
        }
        ListHeaderComponent={
          <View>
            <View style={styles.yellowHeader}>
              {/* Animated Decor Blobs */}
              <Animated.View style={[
                styles.bgGlow, 
                { 
                  backgroundColor: '#3B82F6', top: -40, left: -60, width: 220, height: 220, borderRadius: 110,
                  transform: [
                    { translateX: blob1Anim.interpolate({ inputRange: [0, 1], outputRange: [-15, 15] }) },
                    { translateY: blob1Anim.interpolate({ inputRange: [0, 1], outputRange: [-10, 20] }) },
                  ]
                }
              ]} />
              <Animated.View style={[
                styles.bgGlow, 
                { 
                  backgroundColor: '#FFD700', bottom: -20, right: -50, width: 180, height: 180, borderRadius: 90, opacity: 0.1,
                  transform: [
                    { translateX: blob2Anim.interpolate({ inputRange: [0, 1], outputRange: [15, -15] }) },
                    { translateY: blob2Anim.interpolate({ inputRange: [0, 1], outputRange: [10, -10] }) },
                  ]
                }
              ]} />
              
              <View style={styles.heroBanner}>
                <View style={styles.heroBannerContent}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.heroBannerLabel}>Tiến độ học tập</Text>
                    {vocabStats ? (
                      <>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
                          <Text style={styles.heroBigNum}>{vocabStats.learnedCount}</Text>
                          <Text style={styles.heroTotalNum}>/{vocabStats.totalVocabs}</Text>
                        </View>
                        <Text style={styles.heroUnitText}>từ vựng</Text>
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
                      <View style={{ marginTop: 8 }}>
                        <Skeleton width={120} height={28} borderRadius={4} style={{ marginBottom: 4 }} />
                        <Skeleton width="100%" height={12} borderRadius={6} style={{ marginBottom: 8 }} />
                        <Skeleton width={80} height={14} borderRadius={4} />
                      </View>
                    )}
                  </View>

                  {/* Golden Time Badge */}
                  <TouchableOpacity
                    style={{ minWidth: 90, flexShrink: 0 }}
                    activeOpacity={1}
                    onPressIn={handleGoldenTimePressIn}
                    onPressOut={handleGoldenTimePressOut}
                    onPress={() => {
                      if (goldenTimeCount > 0) {
                        navigation.navigate('Learn', { screen: 'Quiz', params: { topicId: 'golden', mode: 'golden_time', title: 'Thời Điểm Vàng' } })
                      } else {
                        // Correct route name is 'Learn' (label is 'Học tập')
                        navigation.navigate('Learn');
                      }
                    }}
                  >
                    <Animated.View style={[
                      styles.goldenTimeBadge,
                      { transform: [{ scale: goldenTimeScale }] }
                    ]}>
                      {/* 3D Shadow Layer */}
                      <View style={[styles.goldenTimeShadow, { backgroundColor: 'rgba(0,0,0,0.12)' }]} />

                      <View style={styles.goldenTimeFront}>
                        <View style={[styles.goldenTimeBadgeIcon, {
                          backgroundColor: goldenTimeCount > 0 ? 'rgba(255,215,64,0.3)' : 'rgba(255,255,255,0.1)'
                        }]}>
                          <Ionicons
                            name={
                              goldenTimeCount > 0 ? 'time' :
                                (vocabStats?.learnedCount > 0 ? 'checkmark-circle' : 'book-outline')
                            }
                            size={22}
                            color={goldenTimeCount > 0 ? '#FFD54F' : '#FFFFFF'}
                          />
                        </View>
                        <Text style={[styles.goldenTimeBadgeTitle, (goldenTimeCount === 0) && { color: '#FFFFFF', fontSize: 14 }]} numberOfLines={1} ellipsizeMode="tail">
                          {goldenTimeCount > 0 ? `${goldenTimeCount} từ` : (vocabStats?.learnedCount > 0 ? 'Hẹn gặp lại!' : 'Bắt đầu học')}
                        </Text>
                        <Text style={styles.goldenTimeBadgeSub} numberOfLines={1}>
                          {vocabStats?.learnedCount > 0
                            ? (() => {
                              if (!vocabStats?.next_golden_time) return 'Hoàn thành rồi!';
                              const next = dayjs(vocabStats.next_golden_time);
                              const now = dayjs();
                              const isOverdue = goldenTimeCount > 0;

                              const timeStr = next.isSame(now, 'day')
                                ? next.format('HH:mm')
                                : next.format('DD/MM HH:mm');

                              return isOverdue ? `Trễ từ: ${timeStr} ⚡` : `Lần tới: ${timeStr}`;
                            })()
                            : 'Chọn chủ đề để học từ mới'
                          }
                        </Text>
                      </View>
                    </Animated.View>
                  </TouchableOpacity>
                </View>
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
                      { label: 'Lv6', key: '6', color: '#AB47BC' },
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
                          <View style={styles.chartBarLabelContainer}>
                            <Text style={[styles.chartBarLabel, bar.key === 'Nhớ sâu' && { fontSize: 9, textAlign: 'center' }]}>{bar.label}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>


              </View>
            )}
            {/* COMMUNITY TOPICS — luôn hiển thị */}
            <View style={styles.communitySection}>
              <View style={styles.communitySectionHeader}>
                <View style={styles.communitySectionTitleRow}>
                  <Text style={styles.communitySectionTitle}>Cộng đồng chia sẻ</Text>
                  <Text style={styles.communitySectionSub}>Topic từ mọi người</Text>
                </View>
              </View>

              {isLoadingCommunity && communityTopics.length === 0 ? (
                <View>
                  <View style={{ flexDirection: 'row', paddingLeft: 20, gap: 12 }}>
                    {[1, 2, 3].map((_, i) => (
                      <View key={i} style={[styles.communityCard, { backgroundColor: '#F3F4F6' }]}>
                        <Skeleton width="100%" height={100} borderRadius={16} />
                        <View style={{ padding: 12 }}>
                          <Skeleton width="80%" height={16} borderRadius={4} style={{ marginBottom: 8 }} />
                          <Skeleton width="40%" height={12} borderRadius={4} />
                        </View>
                      </View>
                    ))}
                  </View>
                  <Text style={{ textAlign: 'center', fontSize: 12, color: Colors.textSecondary, marginTop: 10, fontStyle: 'italic' }}>
                    Hệ thống đang khởi động, vui lòng đợi giây lát...
                  </Text>
                </View>
              ) : communityTopics.length === 0 ? (
                /* Empty state */
                <View style={styles.communityEmpty}>
                  <View style={styles.communityEmptyIcon}>
                    <Ionicons name="globe-outline" size={28} color={Colors.primary} />
                  </View>
                  <Text style={styles.communityEmptyTitle}>Chưa có topic nào</Text>
                  <Text style={styles.communityEmptySub}>
                    Vào Topic, nhấn nút chia sẻ 🌐 để chia sẻ Topic của bạn với cộng đồng!
                  </Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.communityScroll}>
                  {communityTopics.map((topic, idx) => {
                    const isMine = (topic.creator_id?._id || topic.creator_id) === currentUserId;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.communityCard, (topic.is_cloned || isMine) && { opacity: 0.85 }]}
                        activeOpacity={(topic.is_cloned || isMine) ? 1 : 0.85}
                        onPress={() => {
                          if (topic.is_cloned) return;
                          if (isMine) {
                            Alert.alert('Chào bạn!', 'Đây là Topic cá nhân của bạn đang được chia sẻ công khai cho mọi người.');
                            return;
                          }
                          Alert.alert(
                            'Lưu Topic về máy?',
                            `"${topic.name}" có ${topic.vocab_count || 0} từ. Bạn muốn lưu Topic này vào thư viện của mình không?`,
                            [
                              { text: 'Huỷ', style: 'cancel' },
                              {
                                text: 'Lưu về máy',
                                onPress: async () => {
                                  try {
                                    const res = await axios.post(`${ENDPOINTS.API_URL}/topics/clone`, { topic_id: topic._id }, {
                                      headers: { Authorization: `Bearer ${token}` },
                                      timeout: AXIOS_TIMEOUT
                                    });
                                    if (res.data.success) {
                                      showAlert('Thành công', 'Đã lưu Topic vào thư viện của bạn!', 'success');
                                      fetchCommunityTopics();
                                    }
                                  } catch (err: any) {
                                    showAlert('Lỗi', err.response?.data?.message || 'Không thể lưu Topic', 'error');
                                  }
                                }
                              }
                            ]
                          );
                        }}
                      >
                        {topic.image_url ? (
                          <Image source={{ uri: topic.image_url }} style={styles.communityCardImg} />
                        ) : (
                          <View style={[styles.communityCardImg, styles.communityCardImgPlaceholder]}>
                            <Text style={styles.communityCardImgLetter}>{topic.name?.charAt(0)?.toUpperCase()}</Text>
                          </View>
                        )}
                        {topic.is_cloned ? (
                          <View style={styles.communityCardSavedBadge}>
                            <Text style={styles.communityCardSavedText}>Đã lưu</Text>
                          </View>
                        ) : isMine ? (
                          <View style={styles.communityCardSavedBadge}>
                            <Text style={styles.communityCardSavedText}>Của tôi</Text>
                          </View>
                        ) : null}
                        <View style={styles.communityCardBody}>
                          <Text style={styles.communityCardName} numberOfLines={2}>{topic.name}</Text>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                            <Text style={styles.communityCardCount}>{topic.vocab_count || 0} từ</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 10 }}>
                              <Ionicons name="download-outline" size={12} color={Colors.textSecondary} />
                              <Text style={[styles.communityCardCount, { fontSize: 11, marginLeft: 2 }]}>{topic.clone_count || 0}</Text>
                            </View>
                          </View>
                        </View>
                        <View style={styles.communityCardFooter}>
                          {topic.creator_id?.avatar ? (
                            <Image source={{ uri: topic.creator_id.avatar }} style={styles.communityCardAvatar} />
                          ) : (
                            <View style={styles.communityCardAvatarPlaceholder}>
                              <Ionicons name="person" size={12} color="#999" />
                            </View>
                          )}
                          <Text style={styles.communityCardAuthor} numberOfLines={1}>
                            {topic.creator_id?.username || 'Ẩn danh'}
                          </Text>
                        </View>

                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {/* AI FLASHCARDS BANNER */}
            <View style={styles.aiFlashcardContainer}>
              <View style={styles.aiHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.aiTitle}>Gợi ý từ vựng</Text>
                </View>
                <TouchableOpacity
                  onPress={() => fetchAiFlashcards(true)}
                  disabled={isAiLoading}
                  style={styles.aiReloadBtn}
                >
                  <Ionicons
                    name="refresh"
                    size={16}
                    color={isAiLoading ? '#ccc' : Colors.black}
                    style={isAiLoading ? { opacity: 0.5 } : {}}
                  />
                  <Text style={[styles.aiReloadText, isAiLoading && { color: '#ccc' }]}>Làm mới</Text>
                </TouchableOpacity>
              </View>

              {isAiLoading && aiFlashcards.length === 0 ? (
                <View style={{ marginVertical: 35, alignItems: 'center' }}>
                  <SunFlowerLoading size={40} />
                  <Text style={{ fontSize: 12, color: Colors.textSecondary, marginTop: 8 }}>Đang khởi động hệ thống AI...</Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.aiFlashcardScroll}>
                  {aiFlashcards.map((fc, idx) => (
                    <View key={idx} style={styles.aiFlashcardItem}>
                      <View style={{ width: 160, marginRight: 10 }}>
                        <Text style={styles.fcWordEn} numberOfLines={1} ellipsizeMode="tail">{fc.target_word}</Text>
                        <Text style={styles.fcPronunciation} numberOfLines={1} ellipsizeMode="tail">{fc.pronunciation} <Text style={styles.fcType}>({fc.type})</Text></Text>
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
                        <Feather name="bookmark" size={26} color={Colors.textSecondary} />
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: Colors.white,
  },
  avatarBtn: { width: 46, height: 46, justifyContent: 'center', alignItems: 'center' },
  headerAvatar: { width: 42, height: 42, borderRadius: 21, resizeMode: 'cover', borderWidth: 2, borderColor: Colors.primary },
  createPostBtn: {
    padding: 4,
  },
  bgGlow: {
    position: 'absolute',
    opacity: 0.15,
    zIndex: 0,
  },

  listContent: {
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 80,
  },

  yellowHeader: {
    backgroundColor: Colors.primary,
    paddingTop: 20,
    paddingBottom: 50,
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.white,
  },
  headerSub: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '600',
  },
  // --- HERO BANNER ---
  heroBanner: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 40, // Tăng thêm độ bo cho mượt mà
    padding: 24,
    paddingBottom: 100,
    marginBottom: -80,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  heroBannerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroBannerLabel: {
    color: '#FFD700', // Màu vàng như TOP 1 Rank
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  heroBigNum: {
    fontSize: 52,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 56,
  },
  heroTotalNum: {
    fontSize: 22,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 10,
    marginLeft: 4,
    fontWeight: '700',
  },
  heroUnitText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '700',
    marginTop: -2,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroProgressTrack: {
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 6,
    marginTop: 12,
    marginBottom: 8,
    overflow: 'hidden',
    maxWidth: '90%',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  heroProgressFill: {
    height: '100%',
    backgroundColor: '#38BDF8', // Sky Blue for energy
    borderRadius: 6,
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  heroProgressLabel: {
    color: '#FFFFFF',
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
    borderRadius: 35,
  },
  goldenTimeFront: {
    backgroundColor: 'rgba(255,255,255,0.15)', // True Glassmorphism
    borderRadius: 35, // Tăng thêm độ bo cho đồng bộ
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    width: 155,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  goldenTimeBadgeEmpty: {
    // Handled in JSX
  },
  goldenTimeBadgeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,222,56,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  goldenTimeBadgeTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  goldenTimeBadgeSub: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  // --- STATS CHART ---
  statsCard: {
    backgroundColor: Colors.white,
    borderRadius: 32,
    padding: 20,
    paddingBottom: 40, // Giảm nhẹ padding theo yêu cầu
    marginHorizontal: 16,
    marginTop: -55,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
    zIndex: 100,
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
    backgroundColor: Colors.border,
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
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  chartBarTrack: {
    flex: 1,
    justifyContent: 'flex-end',
    width: 20,
  },
  chartBarFill: {
    width: '100%',
    borderRadius: 10, // Pill shape
  },
  chartBarLabelContainer: {
    position: 'absolute',
    bottom: -38,
    alignItems: 'center',
    width: 44,
  },
  chartBarLabel: {
    fontSize: 11,
    color: Colors.text,
    fontWeight: '700',
  },
  chartBarSubLabel: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '700',
    marginTop: -2,
  },

  goldenTimeMiniBanner: {
    backgroundColor: Colors.primary + '08',
    borderWidth: 1,
    borderColor: Colors.primary + '20',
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
    color: Colors.primary,
  },
  goldenTimeMiniDesc: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
    fontWeight: '600',
  },
  filterTabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 30,
    padding: 4,
    marginBottom: 20,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterTab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 30,
  },
  filterTabActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterTabTextActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  aiFlashcardContainer: {
    marginBottom: 20,
    marginTop: 0,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  aiReloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary + '15',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  aiReloadText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.black,
  },
  aiFlashcardScroll: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    paddingBottom: 12,
    gap: 12,
  },
  aiFlashcardItem: {
    backgroundColor: Colors.white,
    width: 240,
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  fcWordEn: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFB800', // Chuyển sang màu Vàng SunFlower
    marginBottom: 2,
  },
  fcPronunciation: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  fcType: {
    color: '#FFB800', // Chuyển sang màu Vàng SunFlower
    fontStyle: 'italic',
  },
  fcWordVi: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
    width: 140,
  },
  fcAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  fcAddBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  postCard: {
    backgroundColor: Colors.white,
    borderRadius: 28,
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
    backgroundColor: Colors.primary + '10',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  streakText: {
    marginLeft: 4,
    fontWeight: '700',
    color: Colors.primary,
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

  // ─── Community Topics ────────────────────────────────
  communitySection: {
    marginTop: 16,
    marginBottom: 16,
    paddingTop: 16,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  communitySectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  communitySectionTitleRow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  communitySectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  communitySectionSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  communityScroll: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 12,
  },
  communityCard: {
    width: 150,
    backgroundColor: Colors.white,
    borderRadius: 24, // Tăng từ 16 lên 24
    padding: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  communityCardImg: {
    width: '100%',
    height: 80,
    borderRadius: 16, // Tăng từ 10 lên 16 cho khớp với Card 24
    marginBottom: 10,
    resizeMode: 'cover',
  },
  communityCardImgPlaceholder: {
    backgroundColor: Colors.primary + '22',
    justifyContent: 'center',
    alignItems: 'center',
  },
  communityCardImgLetter: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.primary,
  },
  communityCardBody: {
    flex: 1,
    marginBottom: 8,
  },
  communityCardName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
    lineHeight: 20,
    marginBottom: 3,
  },
  communityCardCount: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  communityCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  communityCardAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  communityCardAvatarPlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  communityCardAuthor: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
  },
  communityCardSaveBtn: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary + '20',
    borderRadius: 8,
    padding: 6,
  },
  communityCardSavedBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0, 132, 255, 0.8)', // Màu xanh sáng đậm hơn theo yêu cầu (0.8)
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  communityCardSavedText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFF', // Đổi về trắng để nổi bật trên nền đậm
  },
  communityEmpty: {
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 20,
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    borderStyle: 'dashed',
    alignItems: 'center',
    gap: 8,
  },
  communityEmptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  communityEmptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  communityEmptySub: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },

});