import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image, TextInput, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { playCorrectSound, playApplauseSound, playFailSound } from '../../utils/sound';
import { speak } from '../../utils/speech';
import { CommonActions } from '@react-navigation/native';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const QuizScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const { topicId, mode } = route.params;
  const token = useAuthStore(state => state.token);

  const handleFinish = () => {
    if (mode === 'golden_time' || topicId === 'golden') {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'VocabLearn' }],
        })
      );
      navigation.navigate('Home');
    } else {
      navigation.goBack();
    }
  };

  const playPronunciation = async (text: string) => {
    // Take only the first word if synonyms separated by '='
    const cleanText = text.split('=')[0].trim();
    speak(cleanText);
  };

  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [pointsEarned, setPointsEarned] = useState(0);
  
  // MCQ State
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  
  // Typing State
  const [typedAnswer, setTypedAnswer] = useState('');
  
  const [isAnswering, setIsAnswering] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmittingSession, setIsSubmittingSession] = useState(false);

  // Popup State
  const [showResultPopup, setShowResultPopup] = useState(false);
  const [isLastAnswerCorrect, setIsLastAnswerCorrect] = useState(false);
  
  // Track all answers for bulk submission
  const [sessionAnswers, setSessionAnswers] = useState<{ vocab_id: string, is_correct: boolean }[]>([]);
  const [hasPlayedMinigame, setHasPlayedMinigame] = useState(false);

  useEffect(() => {
    fetchSession();
  }, []);

  // Preload audio when question changes for faster response
  useEffect(() => {
    if (questions.length > 0 && currentIndex < questions.length) {
      const q = questions[currentIndex];
      const wordToPreload = (q.target_word || '').split('=')[0].trim();
      if (wordToPreload) speak(wordToPreload);
    }
  }, [currentIndex, questions.length]);

  const fetchSession = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/session?topic_id=${topicId}&mode=${mode}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setQuestions(data.data);
      }
    } catch (error) {
      console.error(error);
      showAlert('Lỗi', 'Không thể lấy bài tập.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = async (index: number) => {
    if (isAnswering || selectedOption !== null) return;
    setIsAnswering(true);
    setSelectedOption(index);

    const q = questions[currentIndex];
    const isCorrect = index === q.correct_index;

    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
    } else {
      playFailSound();
      // Làm sai => Đẩy câu hỏi này xuống cuối danh sách để người dùng phải làm lại
      setQuestions(prev => {
        const extraList = [q];
        // Nếu câu ban đầu là trắc nghiệm, phạt gõ chữ thêm 1 lần nữa ở cuối bài cho nhớ
        if (q.question_type === 'word_to_meaning' || q.question_type === 'meaning_to_word') {
          const mainWord = q.target_word.split('=')[0].trim();
          const hintStr = Array(mainWord.length).fill('_').join(' ');
          extraList.push({
            ...q,
            _id: q._id ? `${q._id}_retry` : Math.random().toString(),
            question_type: 'image_to_target_word',
            question: `Gõ từ tiếng Anh tương ứng:\n ( ${hintStr} )`
          });
        }
        return [...prev, ...extraList];
      });
    }
    setSessionAnswers(prev => [...prev, { vocab_id: q.vocab_id, is_correct: isCorrect }]);
    
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);
    setShowResultPopup(true);
  };

  const handleTypingSubmit = async () => {
    if (!typedAnswer.trim() || isAnswering) return;
    setIsAnswering(true);

    const q = questions[currentIndex];
    const possibleAnswers = q.answer.split('=').map((a: string) => a.trim().toLowerCase());
    const isCorrect = possibleAnswers.includes(typedAnswer.trim().toLowerCase());

    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
    } else {
      playFailSound();
      // Làm sai => Đẩy câu hỏi này xuống cuối danh sách để người dùng phải làm lại
      setQuestions(prev => [...prev, q]);
    }
    setSessionAnswers(prev => [...prev, { vocab_id: q.vocab_id, is_correct: isCorrect }]);
    
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);
    setShowResultPopup(true);
  };

  const handleNextQuestion = async () => {
    setShowResultPopup(false);
    setSelectedOption(null);
    setTypedAnswer('');
    
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(c => c + 1);
    } else {
      if (!hasPlayedMinigame) {
        setHasPlayedMinigame(true);
        const uniqueVocabsMap = new Map();
        questions.forEach(q => {
          if (!uniqueVocabsMap.has(q.vocab_id)) {
            uniqueVocabsMap.set(q.vocab_id, {
              _id: q.vocab_id,
              target_word: q.target_word,
              native_meaning: q.native_meaning
            });
          }
        });
        const sessionVocabs = Array.from(uniqueVocabsMap.values());
        navigation.navigate('MatchingGame', { 
          topicId: topicId, 
          title: 'Củng cố kiến thức', 
          vocabs: sessionVocabs,
          duration: 15,
          mode: 'reinforcement'
        });
      }

      setIsFinished(true);
      playApplauseSound();
      finishSession(); // Không await để việc điều hướng sang Game không bị chậm
    }
  };

  const finishSession = async () => {
    setIsSubmittingSession(true);
    try {
      // Group answers by vocab_id
      const vocabMap = new Map<string, { total: number, correct: number }>();
      sessionAnswers.forEach(ans => {
        const v = vocabMap.get(ans.vocab_id) || { total: 0, correct: 0 };
        v.total += 1;
        if (ans.is_correct) v.correct += 1;
        vocabMap.set(ans.vocab_id, v);
      });

      const words = Array.from(vocabMap.entries()).map(([vocab_id, stats]) => ({
        vocab_id,
        is_correct_overall: stats.correct === stats.total
      }));

      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/session/submit`, {
        total_correct: score,
        words
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success && res.data.data.points_earned) {
        setPointsEarned(res.data.data.points_earned);
      }
    } catch (err) {
      console.log('Error submitting session', err);
    } finally {
      setIsSubmittingSession(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={{ marginTop: 10, color: Colors.textSecondary }}>Đang tải bài tập...</Text>
      </View>
    );
  }

  if (questions.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="close" size={28} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="checkmark-done-circle" size={80} color={Colors.primary} />
          <Text style={styles.emptyTitle}>Hoàn thành mục tiêu!</Text>
          <Text style={styles.emptySub}>Không còn từ nào cần học trong chế độ này.</Text>
          <TouchableOpacity style={styles.doneBtn} onPress={handleFinish}>
            <Text style={styles.doneBtnText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isFinished) {
    return (
      <View style={styles.container}>
        <View style={styles.resultContainer}>
          {isSubmittingSession ? (
            <>
              <ActivityIndicator size="large" color="#FFD700" />
              <Text style={styles.resultTitle}>Đang lưu kết quả...</Text>
            </>
          ) : (
            <>
              <Ionicons name="trophy" size={80} color="#FFD700" />
              <Text style={styles.resultTitle}>Chúc mừng!</Text>
              <Text style={styles.resultScore}>Bạn đúng {score}/{questions.length} câu</Text>
              {pointsEarned > 0 && (
                <Text style={styles.resultPoints}>+{pointsEarned} điểm XP</Text>
              )}
              
              <TouchableOpacity
                style={[styles.doneBtn, { marginTop: 30, backgroundColor: '#8E24AA' }]}
                onPress={() => {
                  const uniqueVocabsMap = new Map();
                  questions.forEach(q => {
                    if (!uniqueVocabsMap.has(q.vocab_id)) {
                      uniqueVocabsMap.set(q.vocab_id, {
                        _id: q.vocab_id,
                        target_word: q.target_word,
                        native_meaning: q.native_meaning
                      });
                    }
                  });
                  const sessionVocabs = Array.from(uniqueVocabsMap.values());
                  navigation.navigate('MatchingGame', { 
                    topicId: topicId, 
                    title: 'Củng cố kiến thức', 
                    vocabs: sessionVocabs,
                    duration: 15,
                    mode: 'reinforcement'
                  });
                }}
              >
                <Text style={styles.doneBtnText}>Chơi lại Minigame 15s</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.doneBtn, { marginTop: 15, backgroundColor: '#E0E0E0' }]} onPress={handleFinish}>
                <Text style={[styles.doneBtnText, { color: Colors.text }]}>Quay lại</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  const currentQ = questions[currentIndex];
  const progressPercent = ((currentIndex) / questions.length) * 100;
  
  const isTypingMode = !currentQ.options || currentQ.options.length === 0;

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header / Progress Bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="close" size={28} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Question Header & Image */}
        <View style={styles.questionContainer}>

          {currentQ.image_url ? (
            <Image source={{ uri: currentQ.image_url }} style={styles.qImage} resizeMode="cover" />
          ) : null}

          {/* If the question itself is important (e.g. fill_blank sentence) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', width: '100%', marginTop: 10 }}>
            <Text style={[styles.questionText, { flexShrink: 1 }]}>
              {currentQ.question_type === 'fill_blank' && currentQ.answer
                ? currentQ.question.replace(/_{3,}/g, Array((currentQ.ai_target || currentQ.answer.split('=')[0]).trim().length).fill('_').join(' '))
                : currentQ.question}
            </Text>
            {/* Nếu câu hỏi có chứa tiếng Anh, cho phép nhấn nút đọc */}
            {(currentQ.question_type === 'word_to_meaning' || currentQ.question_type === 'fill_blank') && (
              <TouchableOpacity 
                onPress={() => playPronunciation(currentQ.question_type === 'word_to_meaning' ? currentQ.target_word : currentQ.sentence)} 
                style={{ marginLeft: 10, padding: 8, backgroundColor: '#F0F0F0', borderRadius: 20 }}
              >
                <Ionicons name="volume-medium" size={24} color="#3b82f6" />
              </TouchableOpacity>
            )}
          </View>

          {/* Show Vietnamese meaning for typing modes */}
          {((currentQ.question_type === 'image_to_target_word' || currentQ.question_type === 'fill_blank') && currentQ.native_meaning) && (
            <View style={styles.hintBlock}>
              <Text style={styles.nativeMeaning}>
                🇻🇳 {currentQ.native_meaning}
                {currentQ.type ? <Text style={{fontWeight: 'normal', color: '#666'}}> ({currentQ.type})</Text> : null}
              </Text>
              
              <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 4}}>
                <TouchableOpacity 
                  onPress={() => playPronunciation((currentQ.question_type === 'image_to_target_word' || currentQ.question_type === 'fill_blank') ? currentQ.answer : currentQ.target_word)} 
                  style={{ padding: 6, backgroundColor: '#E3F2FD', borderRadius: 20 }}
                >
                  <Ionicons name="volume-medium" size={18} color="#1E88E5" />
                </TouchableOpacity>
                <Text style={[styles.popupPronun, { marginLeft: 8, flexShrink: 1 }]}>
                  {currentQ.chosen_pronun !== undefined ? currentQ.chosen_pronun : (currentQ.pronunciation || '')}
                </Text>
              </View>
              
              {(currentQ.question_type === 'image_to_target_word' && currentQ.example_target) ? (
                 <Text style={[styles.popupExample, {marginTop: 6, color: '#555'}]}>
                   💡 {
                     currentQ.target_word.split('=').reduce((acc: string, word: string) => {
                       const w = word.trim();
                       if (!w) return acc;
                       return acc.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), Array(w.length).fill('_').join(' '));
                     }, currentQ.example_target)
                   }
                 </Text>
              ) : null}

              {(currentQ.question_type === 'fill_blank' && currentQ.sentence_vi) ? (
                 <Text style={[styles.popupExample, {marginTop: 6, color: '#555'}]}>
                   💡 {currentQ.sentence_vi}
                 </Text>
              ) : null}
            </View>
          )}
        </View>

        {/* Input Area (MCQ or Typing) */}
        {isTypingMode ? (
          <View style={styles.typingSection}>
            <View style={styles.inputWrapper}>
              <TextInput 
                style={styles.typingInput} 
                placeholder="Câu trả lời"
                placeholderTextColor="#999"
                value={typedAnswer}
                onChangeText={setTypedAnswer}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handleTypingSubmit}
              />
              <TouchableOpacity style={styles.hintBtn} onPress={() => setTypedAnswer(currentQ.ai_target || currentQ.answer.split('=')[0].trim())}>
                <Text style={styles.hintText}>Gợi ý</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[styles.submitTypingBtn, !typedAnswer.trim() && styles.submitTypingBtnDisabled]} 
              onPress={handleTypingSubmit} 
              disabled={isAnswering || !typedAnswer.trim()}
            >
              {isAnswering ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitTypingText}>Kiểm tra</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.optionsContainer}>
            {currentQ.options.map((opt: string, idx: number) => {
              let btnStyle: any = styles.optionBtn;
              let textStyle: any = styles.optionText;
              
              if (selectedOption !== null) {
                if (idx === currentQ.correct_index) {
                  btnStyle = [styles.optionBtn, styles.optionCorrect];
                  textStyle = [styles.optionText, styles.optionTextWhite];
                } else if (idx === selectedOption) {
                  btnStyle = [styles.optionBtn, styles.optionWrong];
                  textStyle = [styles.optionText, styles.optionTextWhite];
                }
              }

              return (
                <TouchableOpacity 
                  key={idx} 
                  style={btnStyle}
                  activeOpacity={0.7}
                  onPress={() => handleSelectOption(idx)}
                  disabled={selectedOption !== null}
                >
                  {/* Show only first word in options (no synonyms chain) */}
                  <Text style={textStyle}>{opt.split('=')[0].trim()}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* RESULT POPUP MODAL */}
      <Modal visible={showResultPopup} transparent animationType="slide">
        <View style={styles.popupOverlay}>
          <View style={styles.popupContainer}>
            <View style={[styles.popupHeader, isLastAnswerCorrect ? styles.bgSuccess : styles.bgError]}>
              <Text style={[styles.popupHeaderText, { color: isLastAnswerCorrect ? '#58a700' : '#ea2b2b' }]}>
                {isLastAnswerCorrect ? '🎉 Tuyệt vời!' : '😢 Chưa chính xác'}
              </Text>
            </View>
            
            <ScrollView style={styles.popupBody} bounces={false}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                  {/* Main word (first before '=') */}
                  <Text style={[styles.popupWordEn, { color: isLastAnswerCorrect ? '#58a700' : '#ea2b2b' }]}>
                    {currentQ.target_word.split('=')[0].trim()}
                  </Text>
                  {/* Synonyms row (remaining words after first) */}
                  {currentQ.target_word.includes('=') && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                      {currentQ.target_word.split('=').slice(1).map((s: string, i: number) => (
                        <View key={i} style={{ backgroundColor: '#F0F0F0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                          <Text style={{ fontSize: 13, color: '#555', fontWeight: '600' }}>{s.trim()}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  <View style={styles.popupDictRow}>
                    {currentQ.type ? <Text style={styles.popupTypeBadge}>{currentQ.type}</Text> : null}
                    <Text style={styles.popupPronun}>{currentQ.pronunciation || '/.../'}</Text>
                  </View>
                </View>

                <TouchableOpacity 
                  onPress={() => playPronunciation((currentQ.question_type === 'image_to_target_word' || currentQ.question_type === 'fill_blank') ? currentQ.answer : currentQ.target_word)} 
                  style={styles.speakerBtn}
                >
                  <Ionicons name="volume-high" size={28} color="#1E88E5" />
                </TouchableOpacity>
              </View>

              <Text style={styles.popupWordVi}>🇻🇳 {currentQ.native_meaning}</Text>
              
              {currentQ.example_target ? (
                <Text style={styles.popupExample}>{currentQ.example_target}</Text>
              ) : null}
              {currentQ.example_native ? (
                <Text style={[styles.popupExample, { marginTop: 4, color: '#666', fontSize: 14 }]}>
                  Dịch nghĩa: {currentQ.example_native}
                </Text>
              ) : null}
              {currentQ.sentence_vi ? (
                <Text style={[styles.popupExample, { marginTop: 10, color: '#666' }]}>
                  Dịch nghĩa: {currentQ.sentence_vi}
                </Text>
              ) : null}
            </ScrollView>

            <View style={styles.popupFooter}>
              <TouchableOpacity 
                style={[styles.continueBtn, { backgroundColor: isLastAnswerCorrect ? '#58CC02' : '#FF4B4B' }]} 
                onPress={handleNextQuestion}
              >
                <Text style={styles.continueBtnText}>TIẾP TỤC</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB', // Light gray background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backBtn: {
    padding: 4,
    marginRight: 15,
  },
  progressBarBg: {
    flex: 1,
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
  },
  progressBarFill: {
    height: 12,
    backgroundColor: '#FFD700',
    borderRadius: 6,
  },
  questionContainer: {
    paddingHorizontal: 24,
    alignItems: 'stretch',
    marginBottom: 25,
  },
  qImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 20,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'left',
    lineHeight: 24,
  },

  optionsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  optionBtn: {
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: '#EAEAEA',
    borderRadius: 10,
    paddingVertical: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  optionCorrect: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  optionWrong: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  optionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  optionTextWhite: {
    color: Colors.white,
  },
  typingSection: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#EAEAEA',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 50,
  },
  typingInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  hintBtn: {
    padding: 8,
  },
  hintText: {
    color: '#1E88E5',
    fontWeight: '600',
    fontSize: 14,
  },
  hintBlock: {
    backgroundColor: '#F3F9FF',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#D0E4FF',
  },
  nativeMeaning: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    lineHeight: 24,
  },
  wordType: {
    fontSize: 15,
    color: '#666',
    fontWeight: 'normal',
  },
  submitTypingBtn: {
    backgroundColor: '#1E88E5',
    borderRadius: 8,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#1E88E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  submitTypingBtnDisabled: {
    backgroundColor: '#B0BEC5',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitTypingText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  popupContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    minHeight: 320,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    overflow: 'hidden',
  },
  popupHeader: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'flex-start',
  },
  bgSuccess: {
    backgroundColor: '#d7ffb8',
  },
  bgError: {
    backgroundColor: '#ffdfe0',
  },
  popupHeaderText: {
    fontSize: 20,
    fontWeight: '800',
  },
  popupBody: {
    padding: 24,
  },
  popupWordEn: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  popupDictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 6,
    marginBottom: 16,
  },
  popupTypeBadge: {
    backgroundColor: '#F0F0F0',
    color: '#444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 'bold',
  },
  popupPronun: {
    fontSize: 15,
    color: '#666',
    marginLeft: 8,
    flexShrink: 1,
  },
  speakerBtn: {
    backgroundColor: '#E3F2FD',
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  popupWordVi: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  popupExample: {
    fontSize: 15,
    color: '#444',
    fontStyle: 'italic',
    lineHeight: 22,
  },
  popupFooter: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  continueBtn: {
    height: 54,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#3b82f6', // Bright Blue
  },
  continueBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 20,
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  doneBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 20,
    marginTop: 30,
  },
  doneBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 16,
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  resultScore: {
    fontSize: 18,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  resultPoints: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4CAF50',
  },
});