import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Modal, ScrollView, RefreshControl, Platform, Animated, Dimensions, Image } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { HeaderButton } from '../../components/common/HeaderButton';
import { useAuthStore } from '../../store/authStore';
import * as Speech from 'expo-speech';
import { useSettingsStore } from '../../store/settingsStore';
import { speak } from '../../utils/speech';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { Skeleton } from '../../components/common/Skeleton';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { Radius, Shadows } from '../../constants/designTokens';
import { FadeInView } from '../../components/common/FadeInView';
import * as DocumentPicker from 'expo-document-picker';


const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 60) / 2;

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
      style={{ width: CARD_WIDTH }}
    >
      <Animated.View style={[styles.cardContainer, { transform: [{ scale }] }]}>
        <View style={styles.cardFront}>
          <View style={[styles.iconCircle, { backgroundColor: color + '15' }]}>
            <Ionicons name={icon} size={24} color={darkColor || color} />
          </View>
          <View>
            <Text style={styles.menuTitle}>{title}</Text>
            <Text style={styles.menuDesc}>{subtitle}</Text>
          </View>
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

  // Background Animations
  const bgAnim = useRef(new Animated.Value(0)).current;

  // New Feature States
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [showDocSubOptions, setShowDocSubOptions] = useState(false);
  const [showExistingTopicPicker, setShowExistingTopicPicker] = useState(false);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bgAnim, { toValue: 1, duration: 4000, useNativeDriver: true }),
        Animated.timing(bgAnim, { toValue: 0, duration: 4000, useNativeDriver: true })
      ])
    ).start();
  }, []);

  const spinInterpolation = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg']
  });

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

  const handlePickAndProcessFile = async (targetTopicId?: string) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ],
        copyToCacheDirectory: true
      });

      if (result.canceled) return;

      const file = result.assets[0];
      
      // Verification: size limit ~10MB
      if (file.size && file.size > 10 * 1024 * 1024) {
        return showAlert('Lỗi', 'Dung lượng file quá lớn (tối đa 10MB)', 'error');
      }

      setShowOptionsModal(false);
      setIsProcessingFile(true);

      const formData = new FormData();
      formData.append('file', {
        uri: Platform.OS === 'ios' ? file.uri.replace('file://', '') : file.uri,
        name: file.name,
        type: file.mimeType || 'application/octet-stream'
      } as any);
      
      formData.append('lang', learningLanguage);
      if (targetTopicId) {
        formData.append('target_topic_id', targetTopicId);
      }

      const res = await axios.post(`${ENDPOINTS.API_URL}/topics/extract-document`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        timeout: 60000 // High timeout for AI processing
      });

      if (res.data.success) {
        const newTopic = res.data.data;
        showAlert('Thành công', res.data.message, 'success');
        
        // Refresh and navigate
        fetchTopics();
        navigation.navigate('TopicDetail', {
          topicId: newTopic._id,
          title: newTopic.name,
          desc: newTopic.description,
          isPublic: newTopic.is_public ?? false,
          imageUrl: newTopic.image_url
        });
      }
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || 'Không thể xử lý tài liệu. Vui lòng thử lại sau.';
      showAlert('Lỗi', msg, 'error');
    } finally {
      setIsProcessingFile(false);
    }
  };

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
      <View style={styles.mainWrapper}>
        <View style={[styles.bgCircle, { backgroundColor: Colors.primary, opacity: 0.05, top: -50, left: -50 }]} />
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
      </View>
    );
  }

  if (view === 'topics') {
    return (
      <View style={styles.mainWrapper}>
        <View style={[styles.bgCircle, { backgroundColor: Colors.primary, opacity: 0.05, top: -50, left: -50 }]} />
        <Animated.View style={[styles.bgCircle2, { transform: [{ rotate: spinInterpolation }] }]} />
        
        <View style={styles.container}>
        <View style={styles.headerRow}>
          <HeaderButton 
            type="back" 
            onPress={() => setView('menu')} 
            style={{ marginRight: 12 }}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.topicsHeaderTitle}>Bộ Sưu Tập Topic</Text>
            <Text style={styles.topicsHeaderSub}>Cày cuốc từ vựng nào!</Text>
          </View>
          <TouchableOpacity 
            style={styles.importTopicBtnPremium} 
            onPress={() => setShowOptionsModal(true)}
          >
            <Ionicons name="download-outline" size={22} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Global Action Menu Modal */}
        <Modal visible={showOptionsModal} transparent animationType="fade">
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={() => {
              setShowOptionsModal(false);
              setShowDocSubOptions(false);
            }}
          >
            <View style={[styles.modalContent, { padding: 0, overflow: 'hidden' }]}>
              {!showDocSubOptions ? (
                <>
                  <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>Thêm Topic Mới</Text>
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.menuOptionItem}
                    onPress={() => {
                      setShowOptionsModal(false);
                      setShowImportModal(true);
                    }}
                  >
                    <View style={[styles.menuOptionIcon, { backgroundColor: '#EEF2FF' }]}>
                      <Ionicons name="download-outline" size={22} color="#4F46E5" />
                    </View>
                    <View>
                      <Text style={styles.menuOptionTitle}>Nhập mã chia sẻ</Text>
                      <Text style={styles.menuOptionDesc}>Sử dụng mã từ bạn bè hoặc cộng đồng</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.menuOptionItem}
                    onPress={() => setShowDocSubOptions(true)}
                  >
                    <View style={[styles.menuOptionIcon, { backgroundColor: '#FFF7ED' }]}>
                      <Ionicons name="document-text-outline" size={22} color="#F59E0B" />
                    </View>
                    <View>
                      <Text style={styles.menuOptionTitle}>Học từ tài liệu (AI)</Text>
                      <Text style={styles.menuOptionDesc}>Trích xuất từ vựng từ PDF hoặc Word</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.menuOptionItem, { borderBottomWidth: 0 }]}
                    onPress={() => {
                      setShowOptionsModal(false);
                      navigation.navigate('CreateTopic');
                    }}
                  >
                    <View style={[styles.menuOptionIcon, { backgroundColor: '#F0FDF4' }]}>
                      <Ionicons name="create-outline" size={22} color="#10B981" />
                    </View>
                    <View>
                      <Text style={styles.menuOptionTitle}>Tự soạn Topic</Text>
                      <Text style={styles.menuOptionDesc}>Tự tay nhập từng từ vựng</Text>
                    </View>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6', flexDirection: 'row', alignItems: 'center' }}>
                    <TouchableOpacity onPress={() => setShowDocSubOptions(false)} style={{ marginRight: 12 }}>
                      <Ionicons name="arrow-back" size={24} color="#111827" />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827' }}>Tùy chọn tài liệu</Text>
                  </View>

                  <TouchableOpacity 
                    style={styles.menuOptionItem}
                    onPress={() => handlePickAndProcessFile()}
                  >
                    <View style={[styles.menuOptionIcon, { backgroundColor: '#F0F9FF' }]}>
                      <Ionicons name="add-circle-outline" size={22} color="#0EA5E9" />
                    </View>
                    <View>
                      <Text style={styles.menuOptionTitle}>Tạo Topic mới</Text>
                      <Text style={styles.menuOptionDesc}>AI tự phân tích và đặt tên Topic</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.menuOptionItem, { borderBottomWidth: 0 }]}
                    onPress={() => {
                      setShowDocSubOptions(false);
                      setShowOptionsModal(false);
                      setShowExistingTopicPicker(true);
                    }}
                  >
                    <View style={[styles.menuOptionIcon, { backgroundColor: '#F5F3FF' }]}>
                      <Ionicons name="layers-outline" size={22} color="#8B5CF6" />
                    </View>
                    <View>
                      <Text style={styles.menuOptionTitle}>Thêm vào Topic đã có</Text>
                      <Text style={styles.menuOptionDesc}>Bổ sung từ vựng vào bộ sưu tập cũ</Text>
                    </View>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Existing Topic Picker Modal */}
        <Modal visible={showExistingTopicPicker} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { maxHeight: '80%' }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { flex: 1 }]}>Chọn Topic muốn thêm vào</Text>
                <TouchableOpacity onPress={() => setShowExistingTopicPicker(false)}>
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>
              
              <FlatList
                data={topics}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                  <TouchableOpacity 
                    style={styles.topicSelectItem}
                    onPress={() => {
                      setShowExistingTopicPicker(false);
                      handlePickAndProcessFile(item._id);
                    }}
                  >
                    <View style={[styles.topicBox, { backgroundColor: item.image_url ? '#F3F4F6' : '#EEF2FF' }]}>
                       {item.image_url ? (
                         <Image source={{ uri: item.image_url }} style={{ width: 40, height: 40, borderRadius: 8 }} />
                       ) : (
                         <Text style={{ fontWeight: 'bold', color: '#4F46E5' }}>{item.name.charAt(0)}</Text>
                       )}
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={{ fontWeight: '700', color: '#111827' }}>{item.name}</Text>
                      <Text style={{ fontSize: 12, color: '#6B7280' }}>{item.vocab_count} từ</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
                  </TouchableOpacity>
                )}
                contentContainerStyle={{ paddingVertical: 10 }}
              />
            </View>
          </View>
        </Modal>

        {/* File Processing Loading Modal */}
        <Modal visible={isProcessingFile} transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { alignItems: 'center', padding: 30 }]}>
              <SunFlowerLoading size={80} />
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#111827', marginTop: 20 }}>AI đang quét tài liệu...</Text>
              <Text style={{ fontSize: 14, color: '#6B7280', marginTop: 8, textAlign: 'center' }}>Hệ thống đang trích xuất 30 từ vựng quan trọng nhất cho bạn.</Text>
            </View>
          </View>
        </Modal>

        {/* Import Topic Modal */}
        <Modal visible={showImportModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { marginBottom: Platform.OS === 'ios' ? 250 : 100 }]}>
              <View style={styles.modalHeader}>
                <Text style={[modalStyles.modalTitle, { flex: 1, marginRight: 10 }]}>Nhập Topic bằng mã</Text>

                <HeaderButton 
                  type="close" 
                  onPress={() => setShowImportModal(false)} 
                />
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
                  <Text style={[styles.testBtnText, { color: '#FFF' }]}>Tải về Máy</Text>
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
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100, paddingTop: 10, flexGrow: 1 }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="albums-outline" size={80} color="#E5E7EB" />
              <Text style={styles.emptyTitle}>Chưa có Topic nào</Text>
              <Text style={styles.emptySub}>Hãy thêm các chủ đề học tập để bắt đầu hành trình của bạn nhé!</Text>
              <TouchableOpacity 
                style={styles.addBtnEmpty} 
                onPress={() => navigation.navigate('CreateTopic')}
              >
                <Ionicons name="add-circle" size={20} color="#FFF" style={{ marginRight: 8 }} />
                <Text style={styles.addBtnEmptyText}>Tạo Topic mới</Text>

              </TouchableOpacity>
            </View>
          }
          renderItem={({ item, index }) => (
            <FadeInView delay={index * 100} duration={400}>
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
                <View style={[styles.topicImageWrapper, { backgroundColor: item.image_url ? '#F3F4F6' : '#EEF2FF' }]}>
                  {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.topicImageLarge} />
                  ) : (
                    <Text style={[styles.topicLetter, { color: '#4F46E5' }]}>{(item.name || '?').charAt(0).toUpperCase()}</Text>
                  )}
                </View>

                <View style={styles.topicInfoContainer}>
                <View>
                  <Text style={styles.topicTitleBold} numberOfLines={1} ellipsizeMode="tail">{item.name}</Text>
                  
                  <View style={styles.topicAuthorRow}>
                    {item.is_public ? (
                      <Ionicons name="globe-outline" size={14} color="#9CA3AF" style={{ marginRight: 4 }} />
                    ) : (
                      <Ionicons name="lock-closed-outline" size={14} color="#9CA3AF" style={{ marginRight: 4 }} />
                    )}
                    <Text style={styles.topicAuthorText} numberOfLines={1}>
                      Chủ đề • {item.vocab_count || 0} từ
                    </Text>
                  </View>

                  <View style={styles.progressBarWrapper}>
                    <View style={styles.progressTrack}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            width: item.vocab_count > 0 
                              ? `${Math.min(((item.learned_count || 0) / item.vocab_count) * 100, 100)}%` 
                              : '0%' 
                          }
                        ]} 
                      />
                    </View>
                    <View style={styles.progressTextRow}>
                      <Text style={styles.progressStatusText}>Tiến độ</Text>
                      <Text style={styles.progressPercentText}>
                        <Text style={{ fontWeight: '700', color: Colors.primary }}>{item.learned_count || 0}</Text> / {item.vocab_count || 0}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.startBtnWrapper}>
                  <View style={styles.startBtnPill}>
                    <Text style={styles.startBtnText}>Bắt đầu học</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </FadeInView>
          )}

        />
      </View>
    </View>
    );
  }

  return (
    <View style={styles.mainWrapper}>
      {/* Decorative Background Elements */}
      <View style={[styles.bgCircle, { backgroundColor: Colors.primary, opacity: 0.05, top: -50, left: -50 }]} />
      <Animated.View style={[styles.bgCircle2, { transform: [{ rotate: spinInterpolation }] }]} />
      
      <View style={styles.container}>
      <View style={styles.mainHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitleLarge}>Học Tập</Text>
          <Text style={styles.headerSubtitle}>Mài dũa ngoại ngữ mỗi ngày 🌻</Text>
        </View>
        <TouchableOpacity style={styles.settingsIconBtn} onPress={() => setShowSettings(true)}>
          <Ionicons name="settings" size={26} color="#FFF" />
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

              <Ionicons name="volume-high" size={22} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={[styles.testBtnText, { color: '#FFF' }]}>Nghe thử giọng này</Text>

            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 100, paddingHorizontal: 20 }}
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
          <FadeInView delay={100} style={{ width: '48%' }}>
            <AnimatedMenuCard 
              title="Topic Từ Vựng" 
              subtitle={`${topics.length} chủ đề`}
              icon="book"
              color="#3B82F6"
              darkColor="#2563EB"
              styles={styles}
              onPress={() => setView('topics')}
            />
          </FadeInView>

          {/* Khối 2: Ngữ Pháp */}
          <FadeInView delay={200} style={{ width: '48%' }}>
            <AnimatedMenuCard 
              title="Ngữ Pháp" 
              subtitle="Cơ bản & TOEIC"
              icon="extension-puzzle"
              color="#8B5CF6"
              darkColor="#7C3AED"
              styles={styles}
              onPress={() => navigation.navigate('Grammar')}
            />
          </FadeInView>

          {/* Khối 3: Phát Âm */}
          <FadeInView delay={300} style={{ width: '48%' }}>
            <AnimatedMenuCard 
              title="Phát Âm" 
              subtitle="Luyện nói 10 từ/ngày"
              icon="mic"
              color="#10B981"
              darkColor="#059669"
              styles={styles}
              onPress={() => navigation.navigate('Pronunciation')}
            />
          </FadeInView>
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


      </ScrollView>
      </View>
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: '#F9FAFB',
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
  },

  mainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    marginBottom: 30,
    paddingHorizontal: 20,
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
    backgroundColor: Colors.primary,
    borderRadius: Radius.button,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.standard,
    borderWidth: 1.5,
    borderColor: '#FFF'
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 16, // Giảm nhẹ
  },
  menuGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    overflow: 'visible', 
    marginBottom: 24, // Đồng bộ với gamesGrid
  },
  // Animated Card Styles
  cardContainer: {
    marginBottom: 12, // Đồng bộ 12px với Tab Game
    height: 160, 
    overflow: 'visible',
  },
  cardFront: {
    backgroundColor: '#FFF',
    borderRadius: Radius.card,
    padding: 16,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'flex-start',
    ...Shadows.standard,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
    lineHeight: 22,
  },
  menuDesc: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  
  // Topics List Header 
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  backBtnWrapper: {
    paddingRight: 15,
  },
  topicsHeaderTitle: {
    fontSize: 22,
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
    backgroundColor: Colors.primary,
    borderRadius: Radius.button,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.standard,
  },

  
  premiumTopicCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.card,
    marginBottom: 12, // Thu nhỏ khoảng cách
    padding: 12,
    flexDirection: 'row',
    ...Shadows.standard,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'visible',
  },
  topicImageWrapper: {
    width: 85,
    height: 85,
    borderRadius: 24,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topicImageLarge: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topicLetter: {
    fontSize: 48,
    fontWeight: '900',
  },
  topicInfoContainer: {
    flex: 1,
    marginLeft: 16,
    paddingVertical: 0,
    justifyContent: 'flex-start',
  },
  topicTitleBold: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 24,
    letterSpacing: -0.5,
  },
  topicAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  topicAuthorText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  progressBarWrapper: {
    marginTop: 8,
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0084FF', // Bright Blue
    borderRadius: 6,
  },
  progressTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressStatusText: {
    fontSize: 11,
    color: '#111827',
    fontWeight: '700',
  },
  progressPercentText: {
    fontSize: 11,
    color: '#6B7280',
  },
  startBtnWrapper: {
    alignItems: 'flex-end',
    marginTop: 10,
  },
  startBtnPill: {
    backgroundColor: '#FFF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  startBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },


  // Modal Styles

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.6)', 
    justifyContent: 'center', // Căn giữa để modal nổi bật
  },

  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: Radius.card, // Bo tròn đều các góc
    marginHorizontal: 20, // Tạo khoảng cách 2 bên
    padding: 24,
    paddingBottom: 30,

    ...Shadows.standard,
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
    backgroundColor: Colors.primary, // Màu vàng rực rỡ
    paddingVertical: 16,
    borderRadius: Radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    ...Shadows.standard,
  },
  testBtnText: {
    color: '#FFF', // Đổi chữ sang màu đen để dễ đọc trên nền vàng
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
    borderRadius: Radius.button,
    marginTop: 25,
    ...Shadows.standard,
  },
  addBtnEmptyText: {
    color: '#FFF', // Đen đồng bộ
    fontSize: 16,
    fontWeight: '700',
  },

  // ───── NEW STYLES FOR STUDY TIPS ─────
  tipCard: {
    backgroundColor: '#FFF',
    borderRadius: Radius.card,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    ...Shadows.standard,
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
  topicSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    marginBottom: 10,
  },
  topicBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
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