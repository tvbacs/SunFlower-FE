import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Modal
} from 'react-native';
import { Text } from "../../components/common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { playCorrectSound, playFailSound } from '../../utils/sound';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import * as Speech from 'expo-speech';

const { width } = Dimensions.get('window');

const SentenceAIGameScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const { vocabs, title } = route.params || {};
  const token = useAuthStore(state => state.token);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userSentence, setUserSentence] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<any>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [gameVocabs, setGameVocabs] = useState<any[]>([]);
  const [wrongAttempts, setWrongAttempts] = useState(0);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (vocabs && vocabs.length > 0) {
      const shuffled = [...vocabs].sort(() => Math.random() - 0.5).slice(0, 10);
      setGameVocabs(shuffled);
    } else {
      setIsGameOver(true);
    }
  }, [vocabs]);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [currentIndex]);

  const currentVocab = gameVocabs[currentIndex];

  const handleTextChange = (text: string) => {
    setUserSentence(text);
    if (aiFeedback) setAiFeedback(null);
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const validateSentence = async () => {
    if (!userSentence.trim() || isValidating) return;
    setIsValidating(true);
    setAiFeedback(null);
    try {
      const targetWord = (currentVocab.target_word || '').split('=')[0].trim();
      const response = await axios.post(
        `${ENDPOINTS.API_URL}/vocabulary/validate-sentence`,
        { targetWord, sentence: userSentence, language: 'en', vietnameseSentence: currentVocab.example_native || '' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (response.data.success) {
        setAiFeedback(response.data);
        if (response.data.is_correct) {
          playCorrectSound();
          setScore(prev => prev + 1);
          setWrongAttempts(0);
        } else {
          playFailSound();
          shake();
          setWrongAttempts(prev => prev + 1);
        }
      }
    } catch (error) {
      console.log('Error validating sentence:', error);
    } finally {
      setIsValidating(false);
    }
  };

  const nextQuestion = () => {
    fadeAnim.setValue(0);
    setWrongAttempts(0);
    setAiFeedback(null);
    setUserSentence('');
    if (currentIndex + 1 < gameVocabs.length) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setIsGameOver(true);
    }
  };

  const handleSpeak = () => {
    const word = (currentVocab.target_word || '').split('=')[0].trim();
    Speech.speak(word, { language: 'en-US' });
  };

  if (isGameOver) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: Colors.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={28} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.resultContainer}>
          <Ionicons name="trophy" size={100} color="#FFD700" />
          <Text style={styles.resultTitle}>Hoàn thành thử thách!</Text>
          <Text style={styles.resultScore}>Bạn đã đặt được {score}/{gameVocabs.length} câu đúng</Text>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.primary }]} onPress={() => navigation.goBack()}>
            <Text style={styles.actionBtnText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentVocab) return null;

  const canSkip = wrongAttempts >= 2;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: Colors.background }]}
    >
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${((currentIndex + 1) / gameVocabs.length) * 100}%`, backgroundColor: Colors.primary }]} />
          </View>
          <Text style={styles.progressText}>{currentIndex + 1}/{gameVocabs.length}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateX: shakeAnim }] }]}>
            <Text style={styles.instruction}>
              {currentVocab.example_native ? 'Hãy dịch câu sau sang tiếng Anh, sử dụng từ:' : 'Hãy đặt một câu đầy đủ với từ:'}
            </Text>

            {/* Word card */}
            <View style={styles.wordCard}>
              <Text style={styles.wordText}>{(currentVocab.target_word || '').split('=')[0].trim()}</Text>
              <TouchableOpacity onPress={handleSpeak} style={styles.speakerBtn}>
                <Ionicons name="volume-medium" size={24} color={Colors.primary} />
              </TouchableOpacity>
              <Text style={styles.wordMeaning}>{currentVocab.native_meaning}</Text>
              {currentVocab.example_native ? (
                <View style={styles.translationPromptBox}>
                  <Text style={styles.translationPromptText}>"{currentVocab.example_native}"</Text>
                </View>
              ) : null}
            </View>

            {/* Text input */}
            <View style={styles.inputContainer}>
              <TextInput
                style={[styles.input, {
                  color: Colors.text,
                  borderColor: aiFeedback ? (aiFeedback.is_correct ? '#10B981' : '#EF4444') : '#E5E7EB'
                }]}
                placeholder="Nhập câu của bạn tại đây..."
                placeholderTextColor="#9CA3AF"
                multiline
                value={userSentence}
                onChangeText={handleTextChange}
                editable={!isValidating && !(aiFeedback && aiFeedback.is_correct)}
              />
            </View>

            {/* Footer buttons */}
            <View style={styles.footer}>
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: Colors.primary }, (!userSentence.trim() || isValidating) && { opacity: 0.45 }]}
                onPress={validateSentence}
                disabled={!userSentence.trim() || isValidating}
                activeOpacity={0.8}
              >
                {isValidating ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="flash" size={20} color="#FFF" style={{ marginRight: 8 }} />
                    <Text style={styles.actionBtnText}>Kiểm tra với AI</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Skip button (appears after 2 failed attempts) */}
              {canSkip && !aiFeedback && (
                <TouchableOpacity style={styles.skipBtn} onPress={nextQuestion} activeOpacity={0.7}>
                  <Text style={styles.skipBtnText}>Bỏ qua câu này →</Text>
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>

      {/* AI Feedback bottom sheet */}
      <Modal visible={!!aiFeedback} transparent animationType="slide" onRequestClose={() => {}}>
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            {aiFeedback && (
              <>
                <View style={styles.sheetHeader}>
                  <View style={[styles.iconCircle, { backgroundColor: aiFeedback.is_correct ? '#D1FAE5' : '#FEE2E2' }]}>
                    <Ionicons
                      name={aiFeedback.is_correct ? "checkmark" : "close"}
                      size={32}
                      color={aiFeedback.is_correct ? "#10B981" : "#EF4444"}
                    />
                  </View>
                  <Text style={[styles.sheetTitle, { color: aiFeedback.is_correct ? "#10B981" : "#EF4444" }]}>
                    {aiFeedback.is_correct ? "Tuyệt vời!" : "Chưa chính xác"}
                  </Text>
                </View>

                <View style={[styles.feedbackContent, { backgroundColor: aiFeedback.is_correct ? '#F0FDF4' : '#FEF2F2' }]}>
                  <Text style={[styles.reasonText, { color: aiFeedback.is_correct ? "#065F46" : "#991B1B" }]}>
                    {aiFeedback.reason}
                  </Text>
                  {aiFeedback.suggestion && (
                    <View style={styles.suggestionBox}>
                      <Text style={styles.suggestionLabel}>AI Gợi ý:</Text>
                      <Text style={styles.suggestionVal}>{aiFeedback.suggestion}</Text>
                    </View>
                  )}
                </View>

                {aiFeedback.is_correct ? (
                  <TouchableOpacity style={[styles.sheetBtn, { backgroundColor: "#10B981" }]} onPress={nextQuestion}>
                    <Text style={styles.sheetBtnText}>Tiếp tục</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <TouchableOpacity style={[styles.sheetBtn, { flex: 1, backgroundColor: "#EF4444" }]} onPress={() => setAiFeedback(null)}>
                      <Text style={styles.sheetBtnText}>Thử lại</Text>
                    </TouchableOpacity>
                    {canSkip && (
                      <TouchableOpacity style={[styles.sheetBtn, { flex: 1, backgroundColor: '#64748B' }]} onPress={nextQuestion}>
                        <Text style={styles.sheetBtnText}>Bỏ qua</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backBtn: { padding: 4 },
  progressContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    marginHorizontal: 15,
    overflow: 'hidden',
  },
  progressBar: { height: '100%', borderRadius: 4 },
  progressText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
    width: 45,
    textAlign: 'right',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 110,
  },
  content: { flex: 1 },
  instruction: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
    fontWeight: '500',
  },
  wordCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 30,
  },
  wordText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 8,
  },
  speakerBtn: {
    padding: 10,
    backgroundColor: '#EEF2FF',
    borderRadius: 20,
    marginBottom: 12,
  },
  wordMeaning: {
    fontSize: 18,
    color: '#4F46E5',
    fontWeight: '600',
  },
  translationPromptBox: {
    marginTop: 20,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FEF3C7',
    width: '100%',
    alignItems: 'center',
  },
  translationPromptText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#92400E',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  inputContainer: { flex: 1 },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    fontSize: 18,
    height: 100,
    textAlignVertical: 'top',
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  footer: { paddingTop: 20 },
  skipBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 10,
  },
  skipBtnText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
  },
  actionBtn: {
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionBtnText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  sheetTitle: { fontSize: 22, fontWeight: '900' },
  feedbackContent: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  reasonText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
  },
  suggestionBox: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 12,
  },
  suggestionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  suggestionVal: {
    fontSize: 16,
    color: '#111827',
    fontStyle: 'italic',
  },
  sheetBtn: {
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBtnText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#111827',
    marginTop: 20,
    textAlign: 'center',
  },
  resultScore: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 10,
    marginBottom: 40,
    textAlign: 'center',
  },
});

export default SentenceAIGameScreen;
