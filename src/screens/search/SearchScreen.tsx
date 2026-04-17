import React, { useState, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Keyboard, Platform } from 'react-native';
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

export const SearchScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const token = useAuthStore(state => state.token);
  const { learningLanguage } = useSettingsStore();
  const { showAlert } = useAlert();

  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [isModalVisible, setModalVisible] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    Keyboard.dismiss();
    setIsLoading(true);
    setResult(null);

    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/ai-generate`, {
        target_word: query.trim(),
        lang: learningLanguage
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success && res.data.data) {
        setResult({
          targetWord: query.trim(),
          ...res.data.data // contains native_meaning, type, pronunciation, example_target, example_native
        });
      }
    } catch (error: any) {
      showAlert('Lỗi', error.response?.data?.message || 'Không thể tra cứu. Vui lòng thử lại!', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const currentLangFlag = learningLanguage === 'zh' ? '🇨🇳' : learningLanguage === 'ja' ? '🇯🇵' : learningLanguage === 'ko' ? '🇰🇷' : '🇬🇧';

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
            placeholder="Tìm kiếm đa chiều..."
            placeholderTextColor="#999"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={20} color="#CCC" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {isLoading ? (
          <View style={styles.centerBox}>
            <SunFlowerLoading size={60} />
            <Text style={styles.loadingText}>AI đang phân tích từ vựng...</Text>
          </View>
        ) : result ? (
          <FadeInView key={result.target_word} duration={500} translateY={20}>
            <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.targetWord}>{result.targetWord}</Text>
                {!!result.pronunciation && (
                  <Text style={styles.pronunciation}>{result.pronunciation} <Text style={styles.typeText}>({result.type})</Text></Text>
                )}
              </View>
              <TouchableOpacity 
                style={styles.addBtn}
                onPress={() => setModalVisible(true)}
              >
                <Ionicons name="add" size={28} color="#FFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            <View style={styles.meaningRow}>
              <Ionicons name="language" size={20} color="#1E88E5" style={{ marginTop: 2 }} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.sectionTitle}>Nghĩa phổ biến</Text>
                <Text style={styles.meaningText}>{result.native_meaning}</Text>
              </View>
            </View>

            {!!result.example_target && !!result.example_native && (
              <View style={styles.exampleBox}>
                <Ionicons name="chatbubbles-outline" size={20} color="#8E24AA" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.sectionTitle}>Ví dụ</Text>
                  <Text style={styles.exampleTarget}>{result.example_target}</Text>
                  <Text style={styles.exampleNative}>{result.example_native}</Text>
                </View>
              </View>
            )}

            {!!result.related_forms && (
              <View style={styles.relatedBox}>
                <Ionicons name="git-network-outline" size={20} color="#F57C00" />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.sectionTitle}>Từ liên quan</Text>
                  <Text style={styles.relatedText}>{result.related_forms}</Text>
                </View>
              </View>
            )}
          </View>
        </FadeInView>
        ) : (
          <FadeInView duration={800} translateY={10}>
            <View style={styles.centerBox}>
              <Ionicons name="library-outline" size={80} color="#E0E0E0" />
              <Text style={styles.emptyTitle}>Tìm kiếm Đa Chiều</Text>
              <Text style={styles.emptySub}>
                Gõ tiếng Việt để tìm từ ngoại ngữ,{'\n'}hoặc gõ tiếng ngoại ngữ để xem nghĩa tiếng Việt!
              </Text>
            </View>
          </FadeInView>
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
           exampleNative: result?.example_native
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
    paddingVertical: Platform.OS === 'ios' ? 10 : 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: '#EAEAEA',
  },
  backBtn: {
    padding: 8,
    marginRight: 8,
    marginLeft: -8,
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
    padding: 20,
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
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 20,
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  resultCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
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
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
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
  sectionTitle: {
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
  }
});
