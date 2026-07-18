import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useCallback, useMemo, useRef } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, StatusBar, ScrollView, Modal, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Animated, AppState, RefreshControl } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useScrollToTop, useNavigation } from '@react-navigation/native';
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
import { useVocabEditStore } from '../../store/vocabEditStore';
import * as DocumentPicker from 'expo-document-picker';
import { speak } from '../../utils/speech';
import { Shadows } from '../../constants/designTokens';

const AXIOS_TIMEOUT = 10000;

const PLACEHOLDER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
  '#F06292', '#AED581', '#FFD54F', '#4DB6AC', '#7986CB'
];


const LOADING_STEPS = [
  "Đang tải tài liệu lên và phân đoạn văn bản...",
  "AI đang phân tích ngữ nghĩa sâu các phân đoạn...",
  "Đang trích xuất collocations và từ vựng B2-C1...",
  "Đang tự động dịch nghĩa sang Tiếng Việt chuẩn xác...",
  "Đang tạo câu ví dụ thực tế cực ngắn cho từng từ...",
  "Đang loại bỏ các từ trùng lặp để tối ưu chủ đề...",
  "Sắp hoàn thành rồi, chuẩn bị học thôi! 🌻"
];

const getPlaceholderColor = (name: string) => {
  if (!name) return PLACEHOLDER_COLORS[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PLACEHOLDER_COLORS[Math.abs(hash) % PLACEHOLDER_COLORS.length];
};

export const HomeScreen = ({ navigation, route }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const rootNavigation = useNavigation<any>();

  // Animated Decor Blobs Logic
  const blob1Anim = useRef(new Animated.Value(0)).current;
  const blob2Anim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  React.useEffect(() => {
    const startFloatingAnim = (anim: Animated.Value, duration: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration, useNativeDriver: true }),
        ])
      ).start();
    };

    const startPulseAnim = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        ])
      ).start();
    };

    startFloatingAnim(blob1Anim, 6000);
    startFloatingAnim(blob2Anim, 8000);
    startPulseAnim();
  }, []);

  const { showAlert } = useAlert();
  const [isActionSheetVisible, setActionSheetVisible] = useState(false);
  const [selectedPostOptions, setSelectedPostOptions] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { learningLanguage, setLearningLanguage } = useSettingsStore();
  const [isImportModalVisible, setImportModalVisible] = useState(false);
  const [importTopicCode, setImportTopicCode] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = React.useState(0);
  React.useEffect(() => {
    if (isProcessingFile) {
      setLoadingStepIdx(0);
      const interval = setInterval(() => {
        setLoadingStepIdx(prev => (prev + 1) % LOADING_STEPS.length);
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [isProcessingFile]);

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
  const [isCloningFolder, setIsCloningFolder] = useState<string | null>(null);
  const [isCloningTopic, setIsCloningTopic] = useState<string | null>(null);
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

  const isContentValid = (content: any) => {
    if (!content) return false;
    const text = (Array.isArray(content) ? content.join(', ') : String(content)).toLowerCase().trim();
    if (!text || text === '[]' || text === 'none' || text === 'không có') return false;

    // Check for garbage keywords like 'noun', 'verb'
    const garbageTypes = ['noun', 'verb', 'adj', 'adv', 'pronoun', 'preposition', 'conjunction', 'phr'];
    const parts = text.split(/[,/]+/).map(p => p.trim());
    if (parts.length > 0 && parts.every(p => garbageTypes.includes(p))) return false;

    return true;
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

  const handleCloneFolder = async (folderId: string) => {
    setIsCloningFolder(folderId);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/folders/clone`, { folder_id: folderId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        showAlert('Thành công', res.data.message, 'success');
        fetchCommunityTopics();
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể lưu thư mục', 'error');
    } finally {
      setIsCloningFolder(null);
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

  const handlePickAndProcessFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true
      });

      if (result.canceled) return;
      const file = result.assets[0];
      if (file.size && file.size > 10 * 1024 * 1024) return showAlert('Lỗi', 'Dung lượng file quá lớn (tối đa 10MB)', 'error');

      setShowOptionsModal(false);
      setIsProcessingFile(true);

      const formData = new FormData();
      formData.append('file', {
        uri: Platform.OS === 'ios' ? file.uri.replace('file://', '') : file.uri,
        name: file.name,
        type: file.mimeType || 'application/octet-stream'
      } as any);
      formData.append('lang', learningLanguage);

      const res = await axios.post(`${ENDPOINTS.API_URL}/topics/extract-document`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
        timeout: 60000
      });

      if (res.data.success) {
        const newTopic = res.data.data;
        showAlert('Thành công', res.data.message, 'success');
        navigation.navigate('Learn', {
          screen: 'TopicDetail',
          params: { topicId: newTopic._id, title: newTopic.name, desc: newTopic.description, isPublic: newTopic.is_public ?? false, imageUrl: newTopic.image_url }
        });
      }
    } catch (err: any) {
      console.error(err);
      showAlert('Lỗi', err.response?.data?.message || 'Không thể xử lý tài liệu. Vui lòng thử lại sau.', 'error');
    } finally {
      setIsProcessingFile(false);
    }
  };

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

  const spinInterpolation = blob1Anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg']
  });

  const scaleInterpolation = blob2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.15]
  });

  const moveInterpolation = blob2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 20]
  });
  const flaggedVocabs = useVocabEditStore(state => state.flaggedVocabs);

  return (
    <View style={styles.mainWrapper}>
      {/* Decorative Background Elements */}
      <Animated.View style={[styles.bgCircle, {
        backgroundColor: Colors.primary,
        opacity: 0.1,
        top: -50,
        left: -50,
        transform: [
          { scale: scaleInterpolation },
          { translateY: moveInterpolation }
        ]
      }]} />
      <Animated.View style={[styles.bgCircle2, { transform: [{ rotate: spinInterpolation }] }]} />

      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        {/* HEADER CHUNG */}
        {/* NEW HEADER */}
        <View style={styles.newHeader}>
          <View style={styles.headerLeft}>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.newHeaderHello}>Hello</Text>

                <TouchableOpacity
                  style={styles.headerAvatarContainer}
                  onPress={() => navigation.navigate('Profile')}
                  activeOpacity={0.8}
                >
                  {currentUser?.avatar_url ? (
                    <Image
                      source={{ uri: currentUser.avatar_url }}
                      style={[
                        styles.headerAvatar,
                        currentUser?.equipped_avatar_frame && SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame]?.color
                          ? { borderColor: SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame].color }
                          : { borderColor: Colors.primary }
                      ]}
                    />
                  ) : (
                    <View style={[
                      styles.headerAvatar,
                      {
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: '#FFCA28',
                        borderColor: currentUser?.equipped_avatar_frame && SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame]?.color
                          ? SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame].color
                          : Colors.primary
                      }
                    ]}>
                      <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#fff' }}>
                        {(currentUser?.username?.charAt(0) || 'U').toUpperCase()}
                      </Text>
                    </View>
                  )}
                  {currentUser?.equipped_avatar_frame && SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame] && (
                    <AnimatedFrame
                      source={SHOP_ITEMS_MAP[currentUser.equipped_avatar_frame].image}
                      style={{ width: 22, height: 22, position: 'absolute', bottom: -2, right: -2, zIndex: 10, borderRadius: 11 }}
                      frameId={currentUser.equipped_avatar_frame}
                    />
                  )}
                </TouchableOpacity>

                <Text style={styles.newHeaderHello}>,</Text>
              </View>

              <Text style={styles.newHeaderName}>
                {(currentUser?.username?.split(' ')[0] || 'Member').length > 6
                  ? (currentUser?.username?.split(' ')[0] || 'Member').substring(0, 6) + '...'
                  : (currentUser?.username?.split(' ')[0] || 'Member')}
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.createPostBtn}
              onPress={openActionSheet}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={32} color="#000" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.notifyBtn}
              onPress={() => rootNavigation.navigate('FlaggedVocabList')}
              activeOpacity={0.7}
            >
              <Ionicons name="notifications-outline" size={28} color="#000" />
              {flaggedVocabs.filter(v => v.user_id === currentUserId).length > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {flaggedVocabs.filter(v => v.user_id === currentUserId).length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>


        {/* SEARCH BAR */}
        <View style={styles.searchBarContainer}>
          <TouchableOpacity
            style={styles.searchBar}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('Search')}
          >
            <Ionicons name="search" size={20} color={Colors.textSecondary} />
            <Text style={[styles.searchText, { color: Colors.textSecondary }]}>Tra cứu từ vựng...</Text>
          </TouchableOpacity>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
        ListFooterComponent={
          isLoading ? (
            <View style={{ paddingVertical: 20, alignItems: 'center' }}>
              <SunFlowerLoading size={60} />
            </View>
          ) : null
        }
        ListHeaderComponent={
          <View>
            {/* ACTION BUTTONS SECTION */}
            <View style={styles.actionNewContainer}>
              {/* GOLD BUTTON (TOP) */}
              <Animated.View
                style={[
                  styles.goldButtonSection,
                  {
                    transform: [
                      { scale: goldenTimeScale },
                      { scale: goldenTimeCount > 0 ? pulseAnim : 1 }
                    ]
                  }
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.goldButtonBubble,
                    goldenTimeCount > 0 && styles.goldButtonActive
                  ]}
                  activeOpacity={0.8}
                  onPressIn={handleGoldenTimePressIn}
                  onPressOut={handleGoldenTimePressOut}
                  onPress={() => {
                    if (goldenTimeCount > 0) {
                      navigation.navigate('Learn', { screen: 'Quiz', params: { topicId: 'golden', mode: 'golden_time', title: 'Thời Điểm Vàng' } })
                    } else {
                      navigation.navigate('Learn');
                    }
                  }}
                >
                  <View style={styles.goldMascotWrapper}>
                    <Image 
                      source={require('../../../assets/pointbottomright.png')}
                      style={styles.goldMascot}
                      resizeMode="contain"
                    />
                  </View>
                  
                  <View style={styles.goldTextWrapper}>
                    <Text style={styles.goldButtonText}>
                      {goldenTimeCount > 0
                        ? `${goldenTimeCount} từ`
                        : (vocabStats?.learnedCount > 0 ? 'Học thêm !' : 'Chưa có từ')}
                    </Text>
                    <Text style={styles.goldButtonSub}>
                      {goldenTimeCount > 0
                        ? 'Đến lúc ôn tập!'
                        : (vocabStats?.learnedCount > 0
                          ? (vocabStats?.next_golden_time
                            ? `Lần ôn tới: ${dayjs(vocabStats.next_golden_time).format('HH:mm')}`
                            : 'Hoàn thành rồi!')
                          : 'Hãy học từ vựng trước')
                      }
                    </Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>

              {/* ACTION BUTTONS ROW (BOTTOM) */}
              <View style={styles.actionButtonsRow}>
                <TouchableOpacity
                  style={styles.quickActionItem}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('Stats')}
                >
                  <View style={[styles.quickActionItemIcon, { backgroundColor: '#F0F9FF' }]}>
                    <Ionicons name="stats-chart" size={20} color="#0EA5E9" />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickActionItem}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('Shop')}
                >
                  <View style={[styles.quickActionItemIcon, { backgroundColor: '#F0FDF4' }]}>
                    <Ionicons name="cart" size={20} color="#22C55E" />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.quickActionItem}
                  activeOpacity={0.8}
                  onPress={() => navigation.navigate('Leaderboard')}
                >
                  <View style={[styles.quickActionItemIcon, { backgroundColor: '#FFF7ED' }]}>
                    <Ionicons name="trophy" size={20} color="#F59E0B" />
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* COMMUNITY TOPICS */}
            <View style={styles.communitySection}>

              {isLoadingCommunity && communityTopics.length === 0 ? (
                <View>
                  <View style={{ flexDirection: 'row', paddingLeft: 20, gap: 12 }}>
                    {[1, 2, 3].map((_, i) => (
                      <View key={i} style={[styles.communityCard, { backgroundColor: '#FFFBEB' }]}>
                        <Skeleton width="100%" height={100} borderRadius={16} />
                        <View style={{ padding: 12 }}>
                          <Skeleton width="80%" height={16} borderRadius={4} style={{ marginBottom: 8 }} />
                          <Skeleton width="40%" height={12} borderRadius={4} />
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              ) : communityTopics.length === 0 ? (
                <View style={styles.communityEmpty}>
                  <View style={styles.communityEmptyIcon}>
                    <Ionicons name="globe-outline" size={28} color={Colors.primary} />
                  </View>
                  <Text style={styles.communityEmptyTitle}>Chưa có topic nào</Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.communityScroll}>
                  {communityTopics.slice(0, 15).map((item, idx) => {
                    const isMine = (item.creator_id?._id || item.creator_id) === currentUserId;
                    if (item.item_type === 'folder') {
                      return (
                        <TouchableOpacity
                          key={`folder-${idx}`}
                          style={[styles.communityCard, { backgroundColor: '#FFFFFF', overflow: 'hidden' }]}
                          activeOpacity={0.8}
                          onPress={() => {
                            if (isMine) {
                              showAlert('Thông tin', 'Đây là Thư mục của bạn!', 'success');
                            } else if (item.is_cloned) {
                              showAlert('Thông tin', 'Bạn đã sở hữu Thư mục này rồi! Hãy vào tab Học tập để xem nhé.', 'success');
                            } else {
                              showAlert(
                                'Lưu Thư mục?',
                                `Chạm vào biểu tượng tải xuống bên cạnh tên Thư mục "${item.name}" để lưu toàn bộ ${item.topics.length} chủ đề về thư viện của bạn nhé!`,
                                'success'
                              );
                            }
                          }}
                        >


                          {/* Các ô tròn/vuông nhỏ chuyển động tông Nhẹ nhàng */}
                          <Animated.View style={{
                            position: 'absolute',
                            width: 40, height: 40, borderRadius: 8,
                            backgroundColor: Colors.primary + '10',
                            top: 20, right: 40,
                            transform: [{ rotate: spinInterpolation }, { scale: scaleInterpolation }]
                          }} />
                          <Animated.View style={{
                            position: 'absolute',
                            width: 25, height: 25, borderRadius: 12.5,
                            backgroundColor: Colors.secondary + '15',
                            bottom: 40, right: 60,
                            transform: [{ translateY: moveInterpolation }]
                          }} />
                          <Animated.View style={{
                            position: 'absolute',
                            width: 15, height: 15, borderRadius: 3,
                            backgroundColor: Colors.primary + '20',
                            top: 60, right: 20,
                            transform: [{ rotate: spinInterpolation }]
                          }} />


                          <View style={[styles.communityCardBadge, isMine ? styles.badgeMine : styles.badgeOther, { zIndex: 10 }]}>
                            <Ionicons name={isMine ? "person" : "person-outline"} size={12} color={isMine ? "#000" : Colors.primary} />
                            <Text style={[styles.communityCardBadgeText, { color: isMine ? "#000" : Colors.primary }]}>
                              {isMine ? 'Của bạn' : (item.creator_id?.username?.length > 6 ? item.creator_id.username.substring(0, 6) + '...' : (item.creator_id?.username || 'Người dùng'))}
                            </Text>
                          </View>
                          {(!isMine && item.is_cloned) && (
                            <View style={[styles.communityCardBadge, styles.badgeSaved, { zIndex: 10, left: undefined, right: 12 }]}>
                              <Ionicons name="bookmark" size={12} color="#047857" />
                              <Text style={[styles.communityCardBadgeText, { color: '#047857' }]}>Đã lưu</Text>
                            </View>
                          )}
                          <View style={[styles.communityCardImg, { backgroundColor: Colors.primary + '15', justifyContent: 'center', alignItems: 'center', zIndex: 5 }]}>
                            <Ionicons name="folder-open" size={48} color={Colors.primary} />
                          </View>
                          <View style={[styles.communityCardBody, { zIndex: 5 }]}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.communityCardName} numberOfLines={1}>{item.name}</Text>
                              <Text style={[styles.communityCardCount, { color: Colors.primary, fontWeight: '700' }]}>
                                THƯ MỤC • {item.topics.length} Topic
                              </Text>
                            </View>

                            {!isMine && (
                              <TouchableOpacity
                                style={styles.saveIconButton}
                                onPress={async () => {
                                  if (item.is_cloned) {
                                    showAlert('Thông tin', 'Bạn đã sở hữu thư mục này!', 'success');
                                    return;
                                  }
                                  handleCloneFolder(item._id);
                                }}
                                disabled={!!isCloningFolder}
                              >
                                {isCloningFolder === item._id ? (
                                  <ActivityIndicator size="small" color={Colors.secondary} />
                                ) : (
                                  <Ionicons name="cloud-download-outline" size={24} color={Colors.secondary} />
                                )}
                              </TouchableOpacity>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    }

                    const topic = item;
                    return (
                      <TouchableOpacity
                        key={`topic-${idx}`}
                        style={[styles.communityCard, (topic.is_cloned || isMine) && { opacity: 0.95 }]}
                        activeOpacity={0.8}
                        onPress={() => {
                          if (isMine) {
                            showAlert('Thông tin', 'Đây là Topic của bạn!', 'success');
                          } else if (topic.is_cloned) {
                            navigation.navigate('Learn', { screen: 'Quiz', params: { topicId: topic._id, title: topic.name } });
                          } else {
                            // Chuyển sang dùng confirm style của showAlert nếu có, hoặc giữ logic xác nhận
                            showAlert(
                              'Lưu Topic?',
                              `Chạm vào biểu tượng tải xuống bên cạnh tên Topic "${topic.name}" để lưu về thư viện của bạn nhé!`,
                              'success'
                            );
                          }
                        }}
                      >
                        <View style={[styles.communityCardBadge, isMine ? styles.badgeMine : styles.badgeOther]}>
                          <Ionicons name={isMine ? "person" : "person-outline"} size={12} color={isMine ? "#000" : Colors.primary} />
                          <Text style={[styles.communityCardBadgeText, { color: isMine ? "#000" : Colors.primary }]}>
                            {isMine ? 'Của bạn' : (topic.creator_id?.username?.length > 6 ? topic.creator_id.username.substring(0, 6) + '...' : (topic.creator_id?.username || 'Người dùng'))}
                          </Text>
                        </View>
                        {!isMine && topic.is_cloned && (
                          <View style={[styles.communityCardBadge, styles.badgeSaved, { left: undefined, right: 12 }]}>
                            <Ionicons name="bookmark" size={12} color="#047857" />
                            <Text style={[styles.communityCardBadgeText, { color: '#047857' }]}>Đã lưu</Text>
                          </View>
                        )}

                        {topic.image_url ? (
                          <Image source={{ uri: topic.image_url }} style={styles.communityCardImg} />
                        ) : (
                          <View style={[styles.communityCardImg, styles.communityCardImgPlaceholder, { backgroundColor: getPlaceholderColor(topic.name) }]}>
                            <Text style={styles.communityCardImgLetter}>{topic.name?.charAt(0)?.toUpperCase()}</Text>
                          </View>
                        )}
                        <View style={styles.communityCardBody}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.communityCardName} numberOfLines={1}>{topic.name}</Text>
                            <Text style={styles.communityCardCount}>
                              {topic.vocab_count || 0} từ • {topic.clone_count || 0} lưu
                            </Text>
                          </View>

                          {!isMine && (
                            <TouchableOpacity
                              style={styles.saveIconButton}
                              onPress={async () => {
                                if (topic.is_cloned) {
                                  showAlert('Thông tin', 'Bạn đã sở hữu topic này!', 'success');
                                  return;
                                }
                                setIsCloningTopic(topic._id);
                                try {
                                  const res = await axios.post(`${ENDPOINTS.API_URL}/topics/clone`, { topic_id: topic._id }, {
                                    headers: { Authorization: `Bearer ${token}` }
                                  });
                                  if (res.data.success) {
                                    showAlert('Thành công', 'Đã lưu Topic!', 'success');
                                    fetchCommunityTopics();
                                  }
                                } catch (err: any) {
                                  showAlert('Lỗi', err.response?.data?.message || 'Không thể lưu', 'error');
                                } finally {
                                  setIsCloningTopic(null);
                                }
                              }}
                              disabled={!!isCloningTopic}
                            >
                              {isCloningTopic === topic._id ? (
                                <ActivityIndicator size="small" color={Colors.secondary} />
                              ) : (
                                <Ionicons name="cloud-download-outline" size={24} color={Colors.secondary} />
                              )}
                            </TouchableOpacity>
                          )}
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
                  <View>
                    <Text style={styles.aiTitle}>Gợi ý từ vựng</Text>
                    <Text style={{ fontSize: 10, color: Colors.textSecondary, marginTop: 1, fontWeight: '500' }}>(Nghĩa có thể k chính xác)</Text>
                  </View>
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
                      <View style={styles.fcHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.fcWordEn} numberOfLines={1}>{fc.target_word}</Text>
                          <Text style={styles.fcPronunciation}>
                            {fc.pronunciation} <Text style={styles.fcType}>({fc.type})</Text>
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          <TouchableOpacity
                            style={styles.fcSpeakBtn}
                            onPress={() => speak(fc.target_word)}
                          >
                            <Ionicons name="volume-medium-outline" size={20} color={Colors.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.fcAddBtn}
                            onPress={() => {
                              setSelectedAiWord({
                                targetWord: fc.target_word,
                                nativeMeaning: fc.native_meaning,
                                type: fc.type,
                                pronunciation: fc.pronunciation,
                                exampleTarget: fc.example_target,
                                exampleNative: fc.example_native,
                                relatedForms: Array.isArray(fc.related_forms) ? fc.related_forms.join(', ') : fc.related_forms
                              });
                              setSaveVocabModalVisible(true);
                            }}
                          >
                            <Ionicons name="add" size={24} color="#000" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.fcDivider} />

                      <View style={styles.fcSection}>
                        <Ionicons name="language" size={14} color="#1E88E5" />
                        <View style={{ flex: 1, marginLeft: 8 }}>
                          <Text style={styles.fcSectionLabel}>Nghĩa phổ biến</Text>
                          <Text style={styles.fcWordVi}>{fc.native_meaning}</Text>
                        </View>
                      </View>

                      {!!fc.example_target && (
                        <View style={styles.fcSection}>
                          <Ionicons name="chatbubbles-outline" size={14} color="#8E24AA" />
                          <View style={{ flex: 1, marginLeft: 8 }}>
                            <Text style={styles.fcSectionLabel}>Ví dụ</Text>
                            <Text style={styles.fcExample}>{fc.example_target}</Text>
                            {!!fc.example_native && (
                              <Text style={styles.fcExampleVi}>
                                {fc.example_native}
                              </Text>
                            )}
                          </View>
                        </View>
                      )}

                      {isContentValid(fc.synonyms_list) && (
                        <View style={styles.fcSection}>
                          <Ionicons name="layers-outline" size={14} color="#059669" />
                          <View style={{ flex: 1, marginLeft: 8 }}>
                            <Text style={styles.fcSectionLabel}>Từ liên quan (Đồng nghĩa)</Text>
                            <Text style={styles.fcRelated}>
                              {Array.isArray(fc.synonyms_list) ? fc.synonyms_list.join(', ') : fc.synonyms_list}
                            </Text>
                          </View>
                        </View>
                      )}

                      {isContentValid(fc.related_forms) && (
                        <View style={styles.fcSection}>
                          <Ionicons name="git-network-outline" size={14} color="#F57C00" />
                          <View style={{ flex: 1, marginLeft: 8 }}>
                            <Text style={styles.fcSectionLabel}>Họ từ</Text>
                            <Text style={styles.fcRelated}>
                              {Array.isArray(fc.related_forms) ? fc.related_forms.join(', ') : fc.related_forms}
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* HORIZONTAL LINE SEPARATOR */}
            <View style={{ height: 2, backgroundColor: '#E5E7EB', marginHorizontal: 20, marginTop: 8, marginBottom: 24 }} />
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
          animationType="slide"
          statusBarTranslucent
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

              <TouchableOpacity style={styles.actionItem} onPress={() => { closeActionSheet(); setShowOptionsModal(true); }}>
                <View style={[styles.actionIconContainer, { backgroundColor: '#F3E5F5' }]}>
                  <Ionicons name="albums" size={24} color="#8E24AA" />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionItemText}>Thêm topic</Text>
                  <Text style={styles.actionItemSubtext}>Tạo mới, nhập mã hoặc trích xuất từ tài liệu</Text>
                </View>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        <Modal
          visible={!!selectedPostOptions}
          transparent
          animationType="slide"
          statusBarTranslucent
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

        <Modal visible={showOptionsModal} transparent animationType="fade">
          <TouchableOpacity style={[styles.modalOverlay, { justifyContent: 'center', alignItems: 'center' }]} activeOpacity={1} onPress={() => setShowOptionsModal(false)}>
            <View style={[styles.optionsModalContent, { padding: 0, overflow: 'hidden' }]}>
              <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>Thêm topic</Text>
              </View>

              <TouchableOpacity style={styles.menuOptionItem} onPress={() => { setShowOptionsModal(false); setImportModalVisible(true); }}>
                <View style={[styles.menuOptionIcon, { backgroundColor: '#EEF2FF' }]}><Ionicons name="download-outline" size={22} color="#4F46E5" /></View>
                <View>
                  <Text style={styles.menuOptionTitle}>Nhập mã chia sẻ</Text>
                  <Text style={styles.menuOptionDesc}>Sử dụng mã từ cộng đồng</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.menuOptionItem} onPress={handlePickAndProcessFile}>
                <View style={[styles.menuOptionIcon, { backgroundColor: '#FFF7ED' }]}><Ionicons name="document-text-outline" size={22} color="#F59E0B" /></View>
                <View>
                  <Text style={styles.menuOptionTitle}>Học từ tài liệu</Text>
                  <Text style={styles.menuOptionDesc}>Trích xuất từ vựng từ PDF/Word</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.menuOptionItem, { borderBottomWidth: 0 }]} onPress={() => { setShowOptionsModal(false); navigation.navigate('CreateTopic'); }}>
                <View style={[styles.menuOptionIcon, { backgroundColor: '#F0FDF4' }]}><Ionicons name="create-outline" size={22} color="#10B981" /></View>
                <View>
                  <Text style={styles.menuOptionTitle}>Tự soạn Topic</Text>
                  <Text style={styles.menuOptionDesc}>Tự tay tạo chủ đề mới</Text>
                </View>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        <Modal visible={isProcessingFile} transparent>
          <View style={[styles.modalOverlay, { justifyContent: 'center', alignItems: 'center' }]}>
            <View style={[styles.optionsModalContent, { alignItems: 'center', padding: 30 }]}>
              <SunFlowerLoading size={80} />
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginTop: 20 }}>AI đang quét tài liệu...</Text>
              <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 8, textAlign: 'center', minHeight: 40, paddingHorizontal: 10 }}>{LOADING_STEPS[loadingStepIdx]}</Text>
            </View>
          </View>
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
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  bgCircle: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  bgCircle2: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 100,
    backgroundColor: '#E0F2FE',
    opacity: 0.4,
    bottom: -150,
    right: -100,
  },
  container: {
    flex: 1,
    backgroundColor: 'transparent',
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
  // headerAvatar removed here (was line 984) to fix duplicate key error
  createPostBtn: {
    width: 50,
    height: 50,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  newHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  newHeaderHello: {
    fontFamily: 'NotoSans_700Bold',
    fontSize: 26,
    color: '#000',
  },
  newHeaderName: {
    fontFamily: 'NotoSans_900Black',
    fontSize: 42,
    color: '#000',
    marginTop: -10,
    letterSpacing: -0.5,
  },
  headerAvatarContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8, // Spacing between Hello and Comma
  },
  headerAvatar: {
    width: 40, // Slightly smaller to fit inline better
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    resizeMode: 'cover',
  },
  notifyBtn: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FF4B4B',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  headerBadge: {
    width: 16,
    height: 16,
  },
  searchBarContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchText: {
    fontSize: 15,
    fontWeight: '500',
    marginLeft: 10,
  },
  actionNewContainer: {
    paddingHorizontal: 20,
    marginTop: 18,
    marginBottom: 24,
    position: 'relative',
  },
  goldButtonSection: {
    width: '100%',
    paddingTop: 25, // Space for mascot
  },
  goldButtonBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: '#F1F5F9',
    borderBottomColor: '#E2E8F0',
    ...Shadows.standard,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    position: 'relative',
    minHeight: 110,
  },
  goldButtonActive: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FEF3C7',
    borderBottomColor: '#FDE68A',
    ...Platform.select({ ios: { shadowColor: '#F59E0B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8 }, default: { elevation: 4, shadowColor: '#F59E0B' } }),
  },
  goldMascotWrapper: {
    position: 'absolute',
    left: -5,
    top: -53,
    zIndex: 10,
  },
  goldMascot: {
    width: 130,
    height: 130,
  },
  goldTextWrapper: {
    marginLeft: 110, // Space to avoid overlap with mascot
    flex: 1,
  },
  actionButtonsRow: {
    position: 'absolute',
    top: -3,
    right: 45,
    flexDirection: 'row',
    gap: 8,
    zIndex: 20,
  },
  quickActionItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: '#E2E8F0',
  },
  quickActionItemIcon: {
    padding: 5,
    borderRadius: 8,
  },
  quickActionItemText: {
    fontFamily: 'NotoSans_700Bold',
    fontSize: 11,
    color: '#334155',
  },
  goldButtonText: {
    fontFamily: 'NotoSans_900Black',
    fontSize: 26,
    marginTop: 2,
    color: '#1E293B',
    letterSpacing: -0.5,
  },
  goldButtonSub: {
    fontFamily: 'NotoSans_700Bold',
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 }, default: { elevation: 2, shadowColor: '#000' } }),
    minHeight: 76,
  },
  actionButtonText: {
    fontFamily: 'NotoSans_700Bold',
    fontSize: 16,
    marginLeft: 10,
    color: '#000',
  },
  communitySection: {
    marginTop: 0,
    marginBottom: 12,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  communityScroll: {
    paddingLeft: 20,
    paddingRight: 10,
    paddingBottom: 15,
  },
  communityCard: {
    width: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    marginRight: 24,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: '#E2E8F0',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 }, default: { elevation: 2, shadowColor: '#000' } }),
  },
  communityCardImg: {
    width: '100%',
    height: 215,
    backgroundColor: '#F8F9FA',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  communityCardBody: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  saveIconButton: {
    marginLeft: 8,
    padding: 2,
  },
  communityCardName: {
    fontFamily: 'NotoSans_900Black',
    fontSize: 18,
    color: '#000',
    marginBottom: 2,
  },
  communityCardCount: {
    fontFamily: 'NotoSans_700Bold',
    fontSize: 13,
    color: '#64748B',
  },
  communityCardImgPlaceholder: {
    width: '100%',
    height: 215,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  communityCardImgLetter: {
    fontFamily: 'NotoSans_900Black',
    fontSize: 80,
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  communityCardBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 }, default: { elevation: 2, shadowColor: '#000' } }),
    zIndex: 10,
  },
  communityCardBadgeText: {
    fontFamily: 'NotoSans_700Bold',
    fontSize: 11,
    color: Colors.primary,
  },
  badgeMine: {
    backgroundColor: '#FFD700',
    borderWidth: 0,
  },
  badgeSaved: {
    backgroundColor: '#ECFDF5',
    borderColor: '#D1FAE5',
    borderWidth: 1,
  },
  badgeOther: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderColor: '#E2E8F0',
    borderWidth: 1,
  },
  communityEmpty: {
    marginHorizontal: 16,
    marginVertical: 20,
    padding: 30,
    alignItems: 'center',
    gap: 12,
  },
  communityEmptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  communityEmptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748B',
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
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.12, shadowRadius: 24 }, default: { elevation: 8, shadowColor: '#000' } }),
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
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 }, default: { elevation: 2, shadowColor: '#000' } }),
    borderWidth: 1,
    borderColor: '#F1F3F5',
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
    marginTop: 12,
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
    paddingBottom: 20,
    gap: 12,
  },
  aiFlashcardItem: {
    backgroundColor: Colors.white,
    width: 280,
    borderRadius: 24,
    padding: 18,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: '#E2E8F0',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 8 }, default: { elevation: 2, shadowColor: '#000' } }),
    marginRight: 12,
    overflow: 'hidden',
  },
  fcHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  fcWordEn: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 2,
  },
  fcPronunciation: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  fcType: {
    color: '#1E88E5',
    fontWeight: '600',
    fontFamily: 'System',
  },
  fcDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  fcSection: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  fcSectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  fcWordVi: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '700',
  },
  fcExample: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '600',
  },
  fcExampleVi: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  fcRelated: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  fcAddBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#EAB308',
    ...Platform.select({ ios: { shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5 }, default: { elevation: 3, shadowColor: Colors.secondary } }),
  },
  fcSpeakBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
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
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 10 }, default: { elevation: 5, shadowColor: '#000' } }),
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
  optionsModalContent: {
    width: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 20 }, default: { elevation: 10, shadowColor: '#000' } }),
  },
  menuOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  menuOptionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  menuOptionDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
});