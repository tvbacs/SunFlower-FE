import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Modal, ScrollView, TextInput, Platform } from 'react-native';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import * as Speech from 'expo-speech';
import { useSettingsStore } from '../../store/settingsStore';
import { getAvailableVoices } from '../../utils/speech';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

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
  const [voices, setVoices] = useState<Speech.Voice[]>([]);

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
    (async () => {
      try {
        const availableVoices = await getAvailableVoices();
        // Filter voices based on selected language
        const langVoices = availableVoices.filter((v: any) => 
          v.language.startsWith(learningLanguage)
        );
        setVoices(langVoices);

        // Auto-select or switch to a male voice / proper voice
        const currentVoice = langVoices.find((v: any) => v.identifier === voice.voiceIdentifier);
        const isCurrentMale = currentVoice && (
          ((currentVoice as any).gender && (currentVoice as any).gender.toLowerCase() === 'male') ||
          currentVoice.name.toLowerCase().includes('male') ||
          currentVoice.name.toLowerCase().includes('david') ||
          currentVoice.name.toLowerCase().includes('mark') ||
          currentVoice.name.toLowerCase().includes('standard-b') ||
          currentVoice.name.toLowerCase().includes('wavenet-b')
        );

        if (!isCurrentMale && langVoices.length > 0) {
          const maleVoice = langVoices.find((v: any) => 
            ((v as any).gender && (v as any).gender.toLowerCase() === 'male') || 
            v.name.toLowerCase().includes('male') ||
            v.name.toLowerCase().includes('david') ||
            v.name.toLowerCase().includes('mark') ||
            v.name.toLowerCase().includes('standard-b') ||
            v.name.toLowerCase().includes('wavenet-b') ||
            v.name.toLowerCase().includes('moy')
          );
          
          if (maleVoice) {
            updateVoice({ 
              voiceIdentifier: maleVoice.identifier, 
              language: maleVoice.language 
            });
          } else {
            // fallback to first available if no male found
            updateVoice({
              voiceIdentifier: langVoices[0].identifier,
              language: langVoices[0].language
            });
          }
        }
      } catch (e) {
        console.log('Lỗi lấy danh sách giọng:', e);
      }
    })();
  }, []);

  useEffect(() => {
    fetchTopics();
  }, []);

  const fetchTopics = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/topics`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { lang: learningLanguage }
      });
      if (data.success) {
        setTopics(data.data);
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
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (view === 'topics') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <TouchableOpacity onPress={() => setView('menu')} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitleSmall}>Danh sách Topic</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.importTopicBtn} 
            onPress={() => setShowImportModal(true)}
          >
            <Ionicons name="download-outline" size={20} color={Colors.primary} />
            <Text style={styles.importTopicBtnText}>Nhập mã</Text>
          </TouchableOpacity>
        </View>

        {/* Import Topic Modal */}
        <Modal visible={showImportModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { marginBottom: Platform.OS === 'ios' ? 250 : 100 }]}>
              <View style={styles.modalHeader}>
                <Text style={modalStyles.modalTitle}>Nhập Topic bằng mã 🌻</Text>
                <TouchableOpacity onPress={() => setShowImportModal(false)}>
                  <Ionicons name="close" size={24} color="#666" />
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
                style={[styles.testBtn, isImporting && { opacity: 0.7 }]} 
                onPress={handleImportTopic}
                disabled={isImporting}
              >
                {isImporting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.testBtnText}>Xác nhận & Tải về</Text>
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
          contentContainerStyle={{ paddingBottom: 20 }}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.topicCard}
              onPress={() => navigation.navigate('TopicDetail', { topicId: item._id, title: item.name, desc: item.description })}
            >
              <View style={styles.topicInfo}>
                <Text style={styles.topicTitleText}>{item.name}</Text>
                {item.description ? (
                  <Text style={styles.topicDescText} numberOfLines={1}>{item.description}</Text>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={24} color="#ccc" />
            </TouchableOpacity>
          )}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Học tập</Text>
          <Text style={{ fontSize: 13, color: Colors.textSecondary, marginTop: 4 }}>Hãy học tập chăm chỉ 🌻</Text>
        </View>
        <TouchableOpacity style={styles.settingsBtn} onPress={() => setShowSettings(true)}>
          <Ionicons name="settings-outline" size={20} color={Colors.primary} />
          <Text style={styles.settingsBtnText}>Chọn giọng đọc</Text>
        </TouchableOpacity>
      </View>

      {/* Voice Settings Modal */}
      <Modal visible={showSettings} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Giọng đọc AI (TOEIC) 🎙️</Text>
              <TouchableOpacity onPress={() => setShowSettings(false)}>
                <Ionicons name="close" size={24} color="#666" />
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

              <Text style={styles.sectionLabel}>Danh sách giọng đọc AI ({learningLanguage.toUpperCase()}):</Text>
              {voices.length > 0 ? (
                voices.map((v, i) => (
                  <TouchableOpacity 
                    key={v.identifier + i} 
                    style={[styles.voiceItem, voice.voiceIdentifier === v.identifier && styles.activeVoice]}
                    onPress={() => updateVoice({ 
                      voiceIdentifier: v.identifier, 
                      language: v.language 
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.voiceName}>{v.name}</Text>
                      <Text style={styles.voiceLang}>{v.language} ({v.quality})</Text>
                    </View>
                    {voice.voiceIdentifier === v.identifier && (
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={{ color: '#999', fontStyle: 'italic', padding: 10 }}>Đang quét giọng đọc...</Text>
              )}
            </ScrollView>
            
            <TouchableOpacity style={styles.testBtn} onPress={() => Speech.speak("Hello, welcome to Sun Flower. This is your new AI voice.", {
              voice: voice.voiceIdentifier,
              rate: voice.rate,
              pitch: voice.pitch,
              language: voice.language
            })}>
              <Text style={styles.testBtnText}>Nghe thử giọng này 🔈</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={styles.menuGrid}>
        {/* Khối 1: Từ Vựng */}
        <TouchableOpacity 
          style={[styles.menuCard, { backgroundColor: '#E3F2FD' }]} 
          onPress={() => setView('topics')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#2196F3' }]}>
            <Ionicons name="book" size={28} color="#fff" />
          </View>
          <Text style={styles.menuTitle}>Topic từ vựng</Text>
          <Text style={styles.menuDesc}>{topics.length} chủ đề</Text>
        </TouchableOpacity>

        {/* Khối 2: Ngữ Pháp */}
        <TouchableOpacity 
          style={[styles.menuCard, { backgroundColor: '#F3E5F5' }]} 
          onPress={() => navigation.navigate('Grammar')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#9C27B0' }]}>
            <Ionicons name="extension-puzzle" size={28} color="#fff" />
          </View>
          <Text style={styles.menuTitle}>Ngữ pháp AI</Text>
          <Text style={styles.menuDesc}>Cấu trúc cốt lõi</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.menuGrid, { marginTop: 15 }]}>
        {/* Khối 3: Phát Âm */}
        <TouchableOpacity 
          style={[styles.menuCard, { backgroundColor: '#E8F5E9' }]} 
          onPress={() => navigation.navigate('Pronunciation')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#4CAF50' }]}>
            <Ionicons name="mic" size={28} color="#fff" />
          </View>
          <Text style={styles.menuTitle}>Học phát âm</Text>
          <Text style={styles.menuDesc}>10 từ vựng daily</Text>
        </TouchableOpacity>

        {/* Khối 4: Hội Thoại */}
        <TouchableOpacity 
          style={[styles.menuCard, { backgroundColor: '#FFF3E0' }]} 
          onPress={() => navigation.navigate('Conversation')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#FF9800' }]}>
            <Ionicons name="chatbubbles" size={28} color="#fff" />
          </View>
          <Text style={styles.menuTitle}>Học hội thoại</Text>
          <Text style={styles.menuDesc}>Giao tiếp thực tế</Text>
        </TouchableOpacity>
      </View>

      {/* Có thể thêm một phần gợi ý hoặc danh sách nhanh ở dưới nếu cần */}
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  backBtn: {
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  headerTitleSmall: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  menuGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  menuCard: {
    flex: 1,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
    textAlign: 'center',
  },
  menuDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  topicCard: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  topicInfo: {
    flex: 1,
  },
  topicTitleText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  topicDescText: {
    fontSize: 13,
    color: '#888',
    marginTop: 4,
  },
  // Voice Modal Styles
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    gap: 6,
  },
  settingsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 15,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#eee',
  },
  activeBtn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  smallBtnText: {
    fontSize: 13,
    color: '#666',
  },
  activeText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  voiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f9f9f9',
  },
  activeVoice: {
    backgroundColor: '#f0f7ff',
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  voiceName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  voiceLang: {
    fontSize: 12,
    color: '#999',
  },
  testBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 25,
  },
  testBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  importTopicBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    gap: 4,
  },
  importTopicBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  importInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    marginTop: 10,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
});

const getModalStyles = (Colors: any) => StyleSheet.create({
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginTop: 15,
    marginBottom: 10,
  },
});