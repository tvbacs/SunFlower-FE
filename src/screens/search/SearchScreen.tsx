import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, TouchableOpacity, StyleSheet, Keyboard, Platform, ScrollView, FlatList } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HeaderButton } from '../../components/common/HeaderButton';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useAlert } from '../../contexts/AlertContext';
import { useTheme } from '../../contexts/ThemeContext';
import { SaveVocabModal } from '../../components/SaveVocabModal';
import { FadeInView } from '../../components/common/FadeInView';
import { useLoading } from '../../contexts/LoadingContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { speak } from '../../utils/speech';

const getHistoryKey = (userId: string) => `search_history_${userId}_v1`;
const MAX_HISTORY = 8;

const QUICK_TOPICS = [
  { label: '🏠 Nhà cửa', words: ['furniture', 'kitchen', 'bedroom', 'living room', 'bathroom'] },
  { label: '💼 Công việc', words: ['meeting', 'deadline', 'colleague', 'presentation', 'manager'] },
  { label: '🍽️ Ẩm thực', words: ['delicious', 'recipe', 'ingredient', 'cuisine', 'appetizer'] },
  { label: '✈️ Du lịch', words: ['passport', 'itinerary', 'departure', 'accommodation', 'souvenir'] },
  { label: '💪 Sức khỏe', words: ['exercise', 'nutrition', 'symptom', 'prescription', 'therapy'] },
  { label: '💻 Công nghệ', words: ['algorithm', 'database', 'framework', 'deployment', 'interface'] },
];

const TRENDING_WORDS = [
  'resilient', 'ambiguous', 'leverage', 'sustainable', 'innovative',
  'authentic', 'breakthrough', 'empathy', 'momentum', 'collaborative',
];

export const SearchScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const token = useAuthStore(state => state.token);
  const { learningLanguage } = useSettingsStore();
  const { showAlert } = useAlert();

  const [query, setQuery] = useState('');
  const { isLoading, setIsLoading } = useLoading();
  const [result, setResult] = useState<any>(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [expandedTopic, setExpandedTopic] = useState<number | null>(null);

  const currentUser = useAuthStore(state => state.user) as any;
  const currentUserId = currentUser?._id;

  useEffect(() => {
    if (!currentUserId) return;
    AsyncStorage.getItem(getHistoryKey(currentUserId)).then(raw => {
      if (raw) setHistory(JSON.parse(raw));
      else setHistory([]);
    });
  }, [currentUserId]);

  const saveHistory = useCallback(async (word: string) => {
    if (!currentUserId) return;
    setHistory(prev => {
      const updated = [word, ...prev.filter(w => w !== word)].slice(0, MAX_HISTORY);
      AsyncStorage.setItem(getHistoryKey(currentUserId), JSON.stringify(updated));
      return updated;
    });
  }, [currentUserId]);

  const clearHistory = useCallback(() => {
    if (!currentUserId) return;
    setHistory([]);
    AsyncStorage.removeItem(getHistoryKey(currentUserId));
  }, [currentUserId]);

  const handleSearch = async (searchWord?: string) => {
    const term = (searchWord ?? query).trim();
    if (term.length < 2) return;
    setQuery(term);
    Keyboard.dismiss();
    setIsLoading(true, 0);
    setResult(null);

    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/ai-generate`, {
        target_word: term,
        lang: learningLanguage
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success && res.data.data) {
        setResult({
          targetWord: term,
          ...res.data.data
        });
        saveHistory(term);
      }
    } catch (error: any) {
      showAlert('Lỗi', error.response?.data?.message || 'Không thể tra cứu. Vui lòng thử lại!', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const isContentValid = (content: any) => {
    if (!content) return false;
    const text = (Array.isArray(content) ? content.join(', ') : String(content)).toLowerCase().trim();
    if (!text || text === '[]' || text === 'none' || text === 'không có') return false;
    
    // Check for garbage keywords like 'noun', 'verb' when they appear as standalone types
    const garbageTypes = ['noun', 'verb', 'adj', 'adv', 'pronoun', 'preposition', 'conjunction', 'phr'];
    const parts = text.split(/[,/]+/).map(p => p.trim());
    if (parts.length > 0 && parts.every(p => garbageTypes.includes(p))) return false;
    
    return true;
  };

  const handleClear = () => {
    setQuery('');
    setResult(null);
  };

  const currentLangFlag = learningLanguage === 'zh' ? '🇨🇳' : learningLanguage === 'ja' ? '🇯🇵' : learningLanguage === 'ko' ? '🇰🇷' : '🇬🇧';

  const renderEmptyState = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Recent Searches */}
      {history.length > 0 && (
        <FadeInView duration={400} translateY={10}>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionLabel}>
                <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.sectionTitle}>Tìm kiếm gần đây</Text>
              </View>
              <TouchableOpacity onPress={clearHistory} style={styles.clearBtn}>
                <Text style={styles.clearText}>Xóa</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.chipRow}>
              {history.map((word, i) => (
                <TouchableOpacity
                  key={i}
                  style={styles.historyChip}
                  onPress={() => handleSearch(word)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="search" size={13} color={Colors.textSecondary} style={{ marginRight: 4 }} />
                  <Text style={styles.historyChipText}>{word}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </FadeInView>
      )}

      {/* Trending Words */}
      <FadeInView duration={500} translateY={10}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionLabel}>
              <Ionicons name="trending-up" size={16} color="#F59E0B" />
              <Text style={styles.sectionTitle}>Từ hay được tra</Text>
            </View>
          </View>
          <View style={styles.chipRow}>
            {TRENDING_WORDS.map((word, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.trendingChip, { borderColor: Colors.primary + '30', backgroundColor: Colors.primary + '08' }]}
                onPress={() => handleSearch(word)}
                activeOpacity={0.7}
              >
                <Text style={[styles.trendingChipText, { color: Colors.primary }]}>{word}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </FadeInView>

      {/* Quick Topic Categories */}
      <FadeInView duration={600} translateY={10}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionLabel}>
              <Ionicons name="grid-outline" size={16} color="#8B5CF6" />
              <Text style={styles.sectionTitle}>Chủ đề gợi ý</Text>
            </View>
          </View>
          <View style={styles.topicGrid}>
            {QUICK_TOPICS.map((topic, i) => (
              <View key={i} style={styles.topicCard}>
                <TouchableOpacity
                  style={styles.topicCardHeader}
                  onPress={() => setExpandedTopic(expandedTopic === i ? null : i)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.topicLabel}>{topic.label}</Text>
                  <Ionicons
                    name={expandedTopic === i ? "chevron-up" : "chevron-down"}
                    size={14}
                    color={Colors.textSecondary}
                  />
                </TouchableOpacity>
                {expandedTopic === i && (
                  <View style={styles.topicWords}>
                    {topic.words.map((word, j) => (
                      <TouchableOpacity
                        key={j}
                        style={styles.topicWordChip}
                        onPress={() => handleSearch(word)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.topicWordText}>{word}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>
      </FadeInView>

      {/* Tips */}
      <FadeInView duration={700} translateY={10}>
        <View style={[styles.section, styles.tipBox]}>
          <Ionicons name="bulb-outline" size={20} color="#F59E0B" style={{ marginBottom: 8 }} />
          <Text style={styles.tipText}>
            💡 Gõ <Text style={{ fontWeight: '700' }}>tiếng Việt</Text> để tìm từ ngoại ngữ,{'\n'}
            hoặc gõ <Text style={{ fontWeight: '700' }}>từ ngoại ngữ</Text> để xem nghĩa tiếng Việt!
          </Text>
        </View>
      </FadeInView>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header Search Bar */}
      <View style={styles.header}>
        <HeaderButton
          type="back"
          onPress={() => navigation.goBack()}
          style={{ marginRight: 8, marginLeft: -4 }}
        />

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm từ vựng..."
            placeholderTextColor="#999"
            value={query}
            onChangeText={text => {
              setQuery(text);
              if (!text) setResult(null);
            }}
            onSubmitEditing={() => handleSearch()}
            returnKeyType="search"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={handleClear}>
              <Ionicons name="close-circle" size={20} color="#CCC" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.content}>
        {result && !isLoading ? (
          <ScrollView showsVerticalScrollIndicator={false}>
            <FadeInView key={result.targetWord} duration={500} translateY={20}>
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.targetWord}>{result.targetWord}</Text>
                    {!!result.pronunciation && (
                      <Text style={styles.pronunciation}>{result.pronunciation} <Text style={styles.typeText}>({result.type})</Text></Text>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      style={styles.speakBtn}
                      onPress={() => speak(result.targetWord)}
                    >
                      <Ionicons name="volume-medium" size={22} color={Colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.addBtn}
                      onPress={() => setModalVisible(true)}
                    >
                      <Ionicons name="add" size={28} color="#000" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.meaningRow}>
                  <Ionicons name="language" size={20} color="#1E88E5" style={{ marginTop: 2 }} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.sectionLabel2}>Nghĩa phổ biến</Text>
                    <Text style={styles.meaningText}>{result.native_meaning}</Text>
                  </View>
                </View>

                {!!result.example_target && !!result.example_native && (
                  <View style={styles.exampleBox}>
                    <Ionicons name="chatbubbles-outline" size={20} color="#8E24AA" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.sectionLabel2}>Ví dụ</Text>
                      <Text style={styles.exampleTarget}>{result.example_target}</Text>
                      <Text style={styles.exampleNative}>{result.example_native}</Text>
                    </View>
                  </View>
                )}

                {isContentValid(result.synonyms_list) && (
                  <View style={styles.relatedBox}>
                    <Ionicons name="layers-outline" size={20} color="#059669" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.sectionLabel2}>Từ đồng nghĩa</Text>
                      <Text style={styles.relatedText}>
                        {Array.isArray(result.synonyms_list) ? result.synonyms_list.join(', ') : result.synonyms_list}
                      </Text>
                    </View>
                  </View>
                )}

                {isContentValid(result.related_forms) && (
                  <View style={styles.relatedBox}>
                    <Ionicons name="git-network-outline" size={20} color="#F57C00" />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.sectionLabel2}>Họ từ</Text>
                      <Text style={styles.relatedText}>
                        {Array.isArray(result.related_forms) ? result.related_forms.join(', ') : result.related_forms}
                      </Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Search again suggestions */}
              {history.length > 1 && (
                <View style={[styles.section, { marginTop: 20 }]}>
                  <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>Tìm kiếm khác</Text>
                  <View style={styles.chipRow}>
                    {history.filter(w => w !== result.targetWord).slice(0, 4).map((word, i) => (
                      <TouchableOpacity
                        key={i}
                        style={styles.historyChip}
                        onPress={() => handleSearch(word)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="search" size={13} color={Colors.textSecondary} style={{ marginRight: 4 }} />
                        <Text style={styles.historyChipText}>{word}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </FadeInView>
          </ScrollView>
        ) : (
          renderEmptyState()
        )}
      </View>

      <SaveVocabModal
        visible={isModalVisible}
        onClose={() => setModalVisible(false)}
        initialData={{
          targetWord: result?.targetWord,
          nativeMeaning: result?.native_meaning,
          type: result?.type || 'noun',
          pronunciation: result?.pronunciation,
          exampleTarget: result?.example_target,
          exampleNative: result?.example_native,
          relatedForms: Array.isArray(result?.related_forms) ? result.related_forms.join(', ') : result?.related_forms
        }}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 14,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: '#EAEAEA',
    gap: 8,
  },
  searchBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 12,
    height: 46,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    height: '100%',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 40,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  // ---- Sections ----
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
  },
  clearText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  // ---- Chips ----
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  historyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4 }, default: { elevation: 1, shadowColor: '#000' } }),
  },
  historyChipText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '500',
  },
  trendingChip: {
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1.5,
  },
  trendingChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  // ---- Topic Grid ----
  topicGrid: {
    gap: 8,
  },
  topicCard: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  topicCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  topicLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  topicWords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  topicWordChip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  topicWordText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  // ---- Tip Box ----
  tipBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  tipText: {
    fontSize: 14,
    color: '#92400E',
    textAlign: 'center',
    lineHeight: 22,
  },
  // ---- Result Card ----
  resultCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 }, default: { elevation: 4, shadowColor: '#000' } }),
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  targetWord: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 4,
  },
  pronunciation: {
    fontSize: 16,
    color: '#555',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  typeText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E88E5',
    fontFamily: 'System',
  },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#EAB308',
    ...Platform.select({ ios: { shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 }, default: { elevation: 4, shadowColor: Colors.secondary } }),
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 20,
  },
  meaningRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  sectionLabel2: {
    fontSize: 13,
    fontWeight: '700',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  meaningText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 26,
  },
  exampleBox: {
    flexDirection: 'row',
    backgroundColor: '#FAFAFA',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  exampleTarget: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text,
    fontStyle: 'italic',
    marginBottom: 6,
    lineHeight: 24,
  },
  exampleNative: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
  relatedBox: {
    flexDirection: 'row',
  },
  relatedText: {
    fontSize: 15,
    color: '#444',
    lineHeight: 22,
  },
});
