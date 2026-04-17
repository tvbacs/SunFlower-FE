import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { Text, TextInput } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { Ionicons } from '@expo/vector-icons';
import { HeaderButton } from '../../components/common/HeaderButton';
import { getLearnedVocabs } from '../../api/vocab.api';
import { speak } from '../../utils/speech';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';
import { Radius, Shadows } from '../../constants/designTokens';
import { FadeInView } from '../../components/common/FadeInView';

export const PronunciationScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [words, setWords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { learningLanguage } = useSettingsStore();

  useEffect(() => {
    fetchLearnedWords();
  }, [learningLanguage]);

  const fetchLearnedWords = async () => {
    setLoading(true);
    try {
      const res = await getLearnedVocabs(learningLanguage);
      if (res.success) {
        // Map common Vocabulary fields to what the screen expects
        const mapped = res.data.map((v: any) => ({
          word: v.target_word,
          ipa: v.pronunciation,
          mean: v.native_meaning,
          example: v.example_target || 'No example available'
        }));
        setWords(mapped);
      }
    } catch (error) {
      console.error('Lỗi khi tải từ vựng phát âm:', error);
    } finally {
      setLoading(false);
    }
  };

  const playPronunciation = (text: string) => {
    speak(text);
  };

  const filteredWords = words.filter(item => 
    item.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.mean.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <SunFlowerLoading size={80} />
        <Text style={styles.loadingText}>Đang tải từ vựng của bạn...</Text>
      </View>
    );
  }

  return (
    <View style={styles.mainWrapper}>
      {/* Decorative Background Elements */}
      <View style={[styles.bgCircle, { backgroundColor: Colors.primary, opacity: 0.05, top: -50, left: -50 }]} />
      <View style={styles.bgCircle2} />
      
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <HeaderButton 
            type="back" 
            onPress={() => navigation.goBack()} 
            style={{ marginRight: 12 }}
          />
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>Luyện phát âm từ đã học</Text>
            <Text style={styles.headerSub}>{words.length} từ vựng từ thư viện của bạn</Text>
          </View>
          <TouchableOpacity onPress={() => fetchLearnedWords()} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={22} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={20} color="#9BA3AF" style={{ marginRight: 10 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm kiếm từ vựng hoặc nghĩa..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9BA3AF"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#9BA3AF" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <FlatList
          data={filteredWords}
          keyExtractor={(item, index) => index.toString()}
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="mic-off-outline" size={60} color="#E0E0E0" />
              <Text style={styles.emptyTitle}>
                {searchQuery ? 'Không tìm thấy kết quả' : 'Chưa có từ vựng nào'}
              </Text>
              <Text style={styles.emptySub}>
                {searchQuery 
                  ? `Không có từ nào khớp với "${searchQuery}"`
                  : 'Hãy học thêm từ mới trong các Topic để có dữ liệu luyện tập phát âm nhé!'}
              </Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <FadeInView delay={index * 80} duration={400} translateY={15}>
              <View style={styles.wordCard}>
                <View style={styles.wordInfo}>
                  <Text style={styles.wordText}>{item.word}</Text>
                  <Text style={styles.ipaText}>{item.ipa}</Text>
                  <Text style={styles.meanText}>{item.mean}</Text>
                  <Text style={styles.exampleText}>Ex: {item.example}</Text>
                </View>
                <TouchableOpacity 
                  style={styles.playBtn}
                  onPress={() => playPronunciation(item.word)}
                >
                  <Ionicons name="volume-medium" size={28} color="#fff" />
                </TouchableOpacity>
              </View>
            </FadeInView>
          )}
        />
      </SafeAreaView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backBtn: {
    padding: 5,
    marginRight: 10,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
  },
  headerSub: {
    fontSize: 12,
    color: '#1E40AF', // Xanh Navy đậm cho dòng chữ phụ
    fontWeight: '600',
  },
  refreshBtn: {
    padding: 8,
  },
  wordCard: {
    backgroundColor: '#fff',
    borderRadius: Radius.card,
    padding: 20,
    marginBottom: 12, // Đồng bộ 12px chuẩn thiết kế
    flexDirection: 'row',
    alignItems: 'center',
    // Xóa border
    ...Shadows.standard,
    overflow: 'visible', // Fix shadow cut
  },
  wordInfo: {
    flex: 1,
  },
  wordText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFB800', // Màu vàng hướng dương rực rỡ
  },
  ipaText: {
    fontSize: 16,
    color: '#666',
    marginVertical: 4,
    fontStyle: 'italic',
  },
  meanText: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '600',
  },
  exampleText: {
    fontSize: 14,
    color: '#888',
    marginTop: 6,
  },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 15,
  },
  emptyContainer: {
    flex: 1,
    paddingTop: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 20,
  },
  emptySub: {
    fontSize: 15,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff', // Chuyển sang nền trắng để nổi bật Shadow
    borderRadius: Radius.input,
    paddingHorizontal: 14,
    height: 50,
    // Thêm Shadow cho ô tìm kiếm
    ...Shadows.standard,
    overflow: 'visible', // Fix shadow cut
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1F2937',
    padding: 0,
  },
});
