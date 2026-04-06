import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { getLearnedVocabs } from '../../api/vocab.api';
import { speak } from '../../utils/speech';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';

export const PronunciationScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [words, setWords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { learningLanguage } = useSettingsStore();

  useEffect(() => {
    fetchLearnedWords();
  }, [learningLanguage]);

  const fetchLearnedWords = async () => {
    setLoading(true);
    try {
      const res = await getLearnedVocabs();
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <SunFlowerLoading size={80} />
        <Text style={styles.loadingText}>Đang tải từ vựng của bạn...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Luyện phát âm từ đã học</Text>
          <Text style={styles.headerSub}>{words.length} từ vựng từ thư viện của bạn</Text>
        </View>
        <TouchableOpacity onPress={() => fetchLearnedWords()} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={words}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={{ padding: 20 }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="mic-off-outline" size={60} color="#E0E0E0" />
            <Text style={styles.emptyTitle}>Chưa có từ vựng nào</Text>
            <Text style={styles.emptySub}>Hãy học thêm từ mới trong các Topic để có dữ liệu luyện tập phát âm nhé!</Text>
          </View>
        }
        renderItem={({ item }) => (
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
        )}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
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
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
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
    color: Colors.primary,
    fontWeight: '600',
  },
  refreshBtn: {
    padding: 8,
  },
  wordCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  wordInfo: {
    flex: 1,
  },
  wordText: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primary,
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
});
