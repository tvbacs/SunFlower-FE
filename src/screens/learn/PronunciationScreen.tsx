import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { getDailyPronunciation } from '../../api/pronunciation.api';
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
    fetchDailyWords();
  }, [learningLanguage]);

  const fetchDailyWords = async () => {
    setLoading(true);
    try {
      const res = await getDailyPronunciation(learningLanguage);
      if (res.success) {
        setWords(res.data);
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
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Đang lấy các từ vựng mới...</Text>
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
          <Text style={styles.headerTitle}>Học phát âm hàng ngày</Text>
          <Text style={styles.headerSub}>Khám phá 10 từ mới thông dụng</Text>
        </View>
        <TouchableOpacity onPress={() => fetchDailyWords()} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={words}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={{ padding: 20 }}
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
  }
});
