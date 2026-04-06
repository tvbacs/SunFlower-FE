import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Modal, ScrollView, RefreshControl, Platform, Animated, Dimensions, Image } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import * as Speech from 'expo-speech';
import { useSettingsStore } from '../../store/settingsStore';
import { speak } from '../../utils/speech';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { Skeleton } from '../../components/common/Skeleton';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 55) / 2;

const AnimatedMenuCard = ({ title, subtitle, icon, color, darkColor, onPress, styles }: any) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.94,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      style={{ width: CARD_WIDTH, marginBottom: 15 }}
    >
      <Animated.View style={[styles.cardContainer, { transform: [{ scale }] }]}>
        <View style={[styles.cardShadow, { backgroundColor: darkColor }]} />
        <View style={[styles.cardFront, { backgroundColor: color }]}>
          <Ionicons name={icon} size={64} color="#FFF" style={styles.cardBgIcon} />
          
          <View style={[styles.iconCircle, { backgroundColor: darkColor }]}>
            <Ionicons name={icon} size={28} color="#FFF" />
          </View>
          <Text style={styles.menuTitle}>{title}</Text>
          <Text style={styles.menuDesc}>{subtitle}</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

export const VocabLearnScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const modalStyles = React.useMemo(() => getModalStyles(Colors), [Colors]);

  const [topics, setTopics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'menu' | 'topics'>('menu');
  const [refreshing, setRefreshing] = useState(false);
  const token = useAuthStore(state => state.token);

  const { voice, updateVoice, learningLanguage } = useSettingsStore();
  const [showSettings, setShowSettings] = useState(false);

  // Import Topic States
  const [showImportModal, setShowImportModal] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const { showAlert } = useAlert();

  const handleImportTopic = async () => {
    if (!importCode.trim()) return showAlert('Chú ý', 'Vui lòng nhập mã Topic', 'error');

    setIsImporting(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/topics/clone`, {
        topic_id: importCode.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        showAlert('Thành công', 'Đã nhập Topic thành công!', 'success');
        setShowImportModal(false);
        setImportCode('');
        fetchTopics(); // Reload list
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Không thể nhập Topic. Kiểm tra lại mã của bạn.';
      showAlert('Lỗi', msg, 'error');
    } finally {
      setIsImporting(false);
    }
  };

  useEffect(() => {
    if (!voice.voiceIdentifier?.startsWith('en-')) {
      updateVoice({ voiceIdentifier: 'en-US', language: 'en-US' });
    }
  }, []);

  useEffect(() => {
    // Load cached topics first
    const loadCache = async () => {
      try {
        const cached = await AsyncStorage.getItem(`cached_topics_${learningLanguage}`);
        if (cached) {
          setTopics(JSON.parse(cached));
          setLoading(false); // Stop showing full screen skeleton if we have cache
        }
      } catch (e) {}
    };
    loadCache();

    if (token) {
      fetchTopics();
    }
  }, [token, learningLanguage]);

  const fetchTopics = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/topics`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { lang: learningLanguage },
        timeout: 25000 // Match HomeScreen timeout for consistency
      });
      if (data.success) {
        setTopics(data.data);
        AsyncStorage.setItem(`cached_topics_${learningLanguage}`, JSON.stringify(data.data));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTopics();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.mainHeader}>
          <View style={{ flex: 1 }}>
            <Skeleton width={120} height={34} borderRadius={8} style={{ marginBottom: 8 }} />
            <Skeleton width={200} height={15} borderRadius={4} />
          </View>
        </View>
        <Skeleton width={150} height={20} borderRadius={4} style={{ marginBottom: 20 }} />
        <View style={styles.menuGridContainer}>
          {[1, 2, 3, 4].map((_, i) => (
            <View key={i} style={{ width: CARD_WIDTH, marginBottom: 15 }}>
              <Skeleton width="100%" height={170} borderRadius={24} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (view === 'topics') {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => setView('menu')} style={styles.backBtnWrapper}>
            <Ionicons name="arrow-back" size={26} color={Colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.topicsHeaderTitle}>Bộ Sưu Tập Topic</Text>
            <Text style={styles.topicsHeaderSub}>Cày cuốc từ vựng nào!</Text>
          </View>
          <TouchableOpacity 
            style={styles.importTopicBtnPremium} 
            onPress={() => setShowImportModal(true)}
          >
            <Ionicons name="download-outline" size={22} color="#000" />

          </TouchableOpacity>
        </View>

        {/* Import Topic Modal */}
        <Modal visible={showImportModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { marginBottom: Platform.OS === 'ios' ? 250 : 100 }]}>
              <View style={styles.modalHeader}>
                <Text style={[modalStyles.modalTitle, { flex: 1, marginRight: 10 }]}>Nhập Topic bằng mã</Text>

                <TouchableOpacity onPress={() => setShowImportModal(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={22} color="#666" />
                </TouchableOpacity>
              </View>


              <Text style={modalStyles.sectionLabel}>Dán mã Topic vào đây:</Text>
              <TextInput
                style={styles.importInput}
                placeholder="VD: 65f2a..."
                value={importCode}
                onChangeText={setImportCode}
                autoCapitalize="none"
              />

              <TouchableOpacity 
                style={[styles.testBtnPremium, isImporting && { opacity: 0.7 }]} 
                onPress={handleImportTopic}
                disabled={isImporting}
              >
                {isImporting ? (
                  <SunFlowerLoading size={24} />
                ) : (
                  <Text style={[styles.testBtnText, { color: '#000' }]}>Tải về Máy</Text>
                )}

              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        <FlatList
          data={topics}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={onRefresh}
          contentContainerStyle={{ paddingBottom: 20, paddingTop: 10, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="albums-outline" size={80} color="#E5E7EB" />
              <Text style={styles.emptyTitle}>Chưa có Topic nào</Text>
              <Text style={styles.emptySub}>Hãy thêm các chủ đề học tập để bắt đầu hành trình của bạn nhé!</Text>
              <TouchableOpacity 
                style={styles.addBtnEmpty} 
                onPress={() => navigation.navigate('CreateTopic')}
              >
                <Ionicons name="add-circle" size={20} color="#000" style={{ marginRight: 8 }} />
                <Text style={styles.addBtnEmptyText}>Tạo Topic mới</Text>

              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.premiumTopicCard}
              activeOpacity={0.8}
              onPress={() => navigation.navigate('TopicDetail', { 
                topicId: item._id, 
                title: item.name, 
                desc: item.description, 
                isPublic: item.is_public ?? false,
                imageUrl: item.image_url
              })}
            >
              <View style={[styles.topicIconFrame, { backgroundColor: item.image_url ? 'transparent' : '#EEF2FF' }]}>
                {item.image_url ? (
                  <Image source={{ uri: item.image_url }} style={styles.topicImage} />
                ) : (
                  <View style={styles.topicLetterBg}>
                    <Text style={[styles.topicLetter, { color: '#4F46E5' }]}>{item.name.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
              </View>



              <View style={styles.topicInfo}>
                <View style={styles.topicTitleRow}>
                  <Text style={styles.topicTitleText} numberOfLines={1}>{item.name}</Text>
                  {item.is_public ? (
                    <Ionicons name="globe-outline" size={14} color="#3B82F6" style={{ marginLeft: 6 }} />
                  ) : (
                    <Ionicons name="lock-closed-outline" size={14} color="#94A3B8" style={{ marginLeft: 6 }} />
                  )}
                </View>

                
                <View style={styles.topicMetaRow}>
                  <View style={[styles.countBadge, { backgroundColor: '#EFF6FF' }]}>
                    <Ionicons name="book-outline" size={12} color="#3B82F6" />
                    <Text style={[styles.countText, { color: '#3B82F6' }]}>{item.vocab_count || 0} từ</Text>
                  </View>
                  {item.description ? (
                    <Text style={styles.topicDescText} numberOfLines={1}> • {item.description}</Text>
                  ) : (
                    <Text style={styles.topicDescText} numberOfLines={1}> • Bắt đầu học ngay</Text>
                  )}
                </View>

              </View>

              <View style={styles.topicChevron}>
                <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
              </View>
            </TouchableOpacity>
          )}

        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.mainHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitleLarge}>Học Tập</Text>
          <Text style={styles.headerSubtitle}>Mài dũa ngoại ngữ mỗi ngày 🌻</Text>
        </View>
        <TouchableOpacity style={styles.settingsIconBtn} onPress={() => setShowSettings(true)}>
          <Ionicons name="settings" size={26} color="#000" />
        </TouchableOpacity>

      </View>

      {/* Voice Settings Modal */}
      <Modal visible={showSettings} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { flex: 1, marginRight: 10 }]}>Chọn giọng đọc (TOEIC) 🎙️</Text>

              <TouchableOpacity onPress={() => setShowSettings(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color="#666" />
              </TouchableOpacity>
            </View>


            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.sectionLabel}>Tốc độ đọc: {voice.rate}</Text>
              <View style={styles.row}>
                {[0.7, 0.8, 0.9, 1.0, 1.1].map(r => (
                  <TouchableOpacity 
                    key={r} 
                    style={[styles.smallBtn, voice.rate === r && styles.activeBtn]}
                    onPress={() => updateVoice({ rate: r })}
                  >
                    <Text style={[styles.smallBtnText, voice.rate === r && styles.activeText]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sectionLabel}>Chọn giọng đọc ({learningLanguage.toUpperCase()}):</Text>

              {[
                { id: 'en-US', name: 'Tiếng Anh (Mỹ)' },
                { id: 'en-GB', name: 'Tiếng Anh (Anh)' },
                { id: 'en-AU', name: 'Tiếng Anh (Úc)' },
                { id: 'en-IN', name: 'Tiếng Anh (Ấn Độ)' }
              ].map((v) => (
                  <TouchableOpacity 
                    key={v.id} 
                    style={[styles.voiceItem, voice.voiceIdentifier === v.id && styles.activeVoice]}
                    onPress={() => updateVoice({ 
                      voiceIdentifier: v.id, 
                      language: v.id 
                    })}
                  >
                    <View style={styles.voiceIconBg}>
                      <Ionicons name="mic-outline" size={20} color={voice.voiceIdentifier === v.id ? Colors.primary : '#9CA3AF'} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.voiceName, voice.voiceIdentifier === v.id && { color: Colors.primary }]}>{v.name}</Text>
                      <Text style={styles.voiceLang}>Chất lượng cao</Text>
                    </View>
                    {voice.voiceIdentifier === v.id && (
                      <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
              ))}
            </ScrollView>
            
            <TouchableOpacity style={styles.testBtnPremium} onPress={() => speak("Hello, welcome to Sun Flower. This is your new voice.")}>

              <Ionicons name="volume-high" size={22} color="#000" style={{ marginRight: 8 }} />
              <Text style={[styles.testBtnText, { color: '#000' }]}>Nghe thử giọng này</Text>

            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        <Text style={styles.sectionTitle}>Chương Trình Học</Text>

        <View style={styles.menuGridContainer}>
          {/* Khối 1: Từ Vựng */}
          <AnimatedMenuCard 
            title="Topic Từ Vựng" 
            subtitle={`${topics.length} chủ đề`}
            icon="book"
            color="#3B82F6"
            darkColor="#2563EB"
            styles={styles}
            onPress={() => setView('topics')}
          />

          {/* Khối 2: Ngữ Pháp */}
          <AnimatedMenuCard 
            title="Ngữ Pháp" 
            subtitle="Cơ bản & TOEIC"
            icon="extension-puzzle"
            color="#8B5CF6"
            darkColor="#7C3AED"
            styles={styles}
            onPress={() => navigation.navigate('Grammar')}
          />

          {/* Khối 3: Phát Âm */}
          <AnimatedMenuCard 
            title="Phát Âm" 
            subtitle="Luyện nói 10 từ/ngày"
            icon="mic"
            color="#10B981"
            darkColor="#059669"
            styles={styles}
            onPress={() => navigation.navigate('Pronunciation')}
          />

          {/* Khối 4: Hội Thoại */}
          <AnimatedMenuCard 
            title="Hội Thoại" 
            subtitle="Giao tiếp thực tế"
            icon="chatbubbles"
            color="#F59E0B"
            darkColor="#D97706"
            styles={styles}
            onPress={() => navigation.navigate('Conversation')}
          />
        </View>

        {/* ───── MẸO HỌC TẬP ───── */}
        <Text style={styles.sectionTitle}>💡 Mẹo học tập</Text>

        <View style={styles.tipCard}>
          <View style={styles.tipRow}>
            <View style={[styles.tipIconBox, { backgroundColor: '#FEF3C7' }]}>
              <Text style={{ fontSize: 22 }}>🔥</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipTitle}>Học đều mỗi ngày</Text>
              <Text style={styles.tipDesc}>15 phút mỗi ngày hiệu quả hơn học nhồi 2 giờ cuối tuần.</Text>
            </View>
          </View>
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipRow}>
            <View style={[styles.tipIconBox, { backgroundColor: '#E0F2FE' }]}>
              <Text style={{ fontSize: 22 }}>🔁</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipTitle}>Ôn tập đúng lúc</Text>
              <Text style={styles.tipDesc}>Nhớ lại từ vựng đúng lúc quên giúp ghi nhớ sâu hơn gấp 3 lần.</Text>
            </View>
          </View>
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipRow}>
            <View style={[styles.tipIconBox, { backgroundColor: '#F0FDF4' }]}>
              <Text style={{ fontSize: 22 }}>🗣️</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipTitle}>Luyện phát âm thường xuyên</Text>
              <Text style={styles.tipDesc}>Nghe và nhắc lại từng từ — tai nghe tốt thì nói cũng tốt theo.</Text>
            </View>
          </View>
        </View>


        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 24,
  },

  mainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    marginBottom: 30,
  },
  headerTitleLarge: {
    fontSize: 34,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginTop: 4,
    fontWeight: '500',
  },
  settingsIconBtn: {
    width: 48,
    height: 48,
    backgroundColor: '#FFDE38', // Nổi bật với màu vàng SunFlower
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFDE38',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1.5,
    borderColor: '#FFF'
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 20,
  },
  menuGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  // Animated Card Styles
  cardContainer: {
    marginBottom: 6,
    height: 170, // Fixed card chunk height
  },
  cardShadow: {
    position: 'absolute',
    top: 6,
    left: 0,
    right: 0,
    bottom: -6,
    borderRadius: 24,
  },
  cardFront: {
    borderRadius: 24,
    padding: 18,
    height: '100%',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  cardBgIcon: {
    position: 'absolute',
    right: -20,
    top: -10,
    opacity: 0.15,
    transform: [{ rotate: '15deg' }]
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: 18,
    left: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFF',
    marginBottom: 4,
  },
  menuDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  
  // Topics List Header 
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    marginBottom: 20,
  },
  backBtnWrapper: {
    paddingRight: 15,
  },
  topicsHeaderTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#111827',
  },
  topicsHeaderSub: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  importTopicBtnPremium: {
    width: 44,
    height: 44,
    backgroundColor: '#FFDE38', // Đồng bộ màu vàng
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFDE38',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },

  
  premiumTopicCard: {
    backgroundColor: Colors.white,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  topicIconFrame: {
    width: 64,
    height: 64,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  topicLetterBg: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topicLetter: {
    fontSize: 28,
    fontWeight: '800',
  },
  publicBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#3B82F6',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  topicImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topicInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  topicTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  topicTitleText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
    letterSpacing: -0.2,
  },

  topicMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  countText: {
    fontSize: 12,
    fontWeight: '800',
  },
  topicDescText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
    flex: 1,
  },

  topicChevron: {
    marginLeft: 4,
  },


  // Modal Styles

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.6)', 
    justifyContent: 'center', // Căn giữa để modal nổi bật
  },

  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 24, // Bo tròn đều các góc
    marginHorizontal: 20, // Tạo khoảng cách 2 bên
    padding: 24,
    paddingBottom: 30,

    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 15,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  smallBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeBtn: {
    backgroundColor: Colors.primary + '10',
    borderColor: Colors.primary,
  },

  smallBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeText: {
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
  activeVoice: {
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
  voiceLang: {
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  testBtnPremium: {
    backgroundColor: '#FFDE38', // Màu vàng rực rỡ
    paddingVertical: 16,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    shadowColor: '#FFDE38',

    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  testBtnText: {
    color: '#000', // Đổi chữ sang màu đen để dễ đọc trên nền vàng
    fontSize: 16,
    fontWeight: '800',
  },

  importInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  toeicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 10,
    paddingBottom: 20,
  },
  toeicTypeItem: {
    width: (width - 72) / 2,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  toeicTypeIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  toeicTypeLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
  },
  emptyContainer: {
    flex: 1,
    paddingTop: 80,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#374151',
    marginTop: 20,
  },
  emptySub: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 24,
  },
  addBtnEmpty: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    marginTop: 25,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  addBtnEmptyText: {
    color: '#000', // Đen đồng bộ
    fontSize: 16,
    fontWeight: '700',
  },

  // ───── NEW STYLES FOR STUDY TIPS ─────
  tipCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  tipIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  tipDesc: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  // ───── NEW STYLES FOR MOTIVE BANNER ─────
  motiveBanner: {
    backgroundColor: '#F0FDFA',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderStyle: 'dashed',
  },
  motiveEmoji: {
    fontSize: 32,
    marginBottom: 12,
  },
  motiveText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F766E',
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 24,
  },
  motiveAuthor: {
    fontSize: 14,
    fontWeight: '700',
    color: '#14B8A6',
    marginTop: 8,
  },
});

const getModalStyles = (Colors: any) => StyleSheet.create({
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#4B5563',
    marginTop: 15,
    marginBottom: 10,
  },
});