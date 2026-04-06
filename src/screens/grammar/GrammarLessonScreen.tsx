import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { speak } from '../../utils/speech';
import { playCorrectSound, playFailSound, playApplauseSound } from '../../utils/sound';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';

export const GrammarLessonScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { topicArea, lessonId, content } = route.params;
  const token = useAuthStore(state => state.token);
  const { showAlert } = useAlert();
  
  const [loading, setLoading] = useState(!content);
  const [lessonData, setLessonData] = useState<any>(content ? { theory: content, exercises: [] } : null);
  
  // phase: 'theory' | 'quiz' | 'result'
  const [phase, setPhase] = useState<'theory' | 'quiz' | 'result'>('theory');
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { learningLanguage } = useSettingsStore();

  useEffect(() => {
    if (!content) {
      fetchLesson();
    }
  }, [learningLanguage, content]);

  const fetchLesson = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/grammar/lesson-ai?topic=${encodeURIComponent(topicArea)}&lang=${learningLanguage}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setLessonData(res.data.data);
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể soạn bài giảng lúc này', 'error');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (idx: number) => {
    if (showExplanation) return;
    setSelectedOption(idx);
    setShowExplanation(true);
    
    if (idx === lessonData.exercises[currentQ].correctIndex) {
      setScore(s => s + 1);
      playCorrectSound();
    } else {
      playFailSound();
    }
  };

  const handleNextQ = () => {
    if (currentQ < lessonData.exercises.length - 1) {
      setCurrentQ(currentQ + 1);
      setSelectedOption(null);
      setShowExplanation(false);
    } else {
      setPhase('result');
      playApplauseSound();
      giveRewards();
    }
  };

  const giveRewards = async () => {
    if (score === 0) return;
    setIsSubmitting(true);
    try {
      // Logic add points here
    } catch (e) {}
    setIsSubmitting(false);
  };

  const readTheory = () => {
    if (!lessonData) return;
    const text = typeof lessonData.theory === 'string' 
      ? lessonData.theory 
      : Object.values(lessonData.theory).join('. ');
    speak(text);
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 30 }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={{ marginTop: 20, color: Colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>
          Đang tải bài giảng...
        </Text>
        <Text style={{ marginTop: 8, color: '#999', fontSize: 14, textAlign: 'center', lineHeight: 22 }}>
          Quá trình này thường khá nhanh, vui lòng đợi trong giây lát...
        </Text>
      </View>
    );
  }

  if (!lessonData) return <View style={styles.container} />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => phase === 'quiz' ? setPhase('theory') : navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{topicArea}</Text>
        <TouchableOpacity onPress={readTheory} style={{ padding: 5 }}>
          <Ionicons name="volume-medium" size={26} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {phase === 'theory' && (
        <>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 180 }}>
            {/* Disclaimer Badge */}


            {typeof lessonData.theory === 'object' ? (
              <View>
                {/* 1. Definition */}
                {lessonData.theory.definition && (
                  <View style={styles.theoryCard}>
                    <Text style={styles.sectionLabel}>📝 Định nghĩa</Text>
                    <Text style={styles.theoryText}>{lessonData.theory.definition}</Text>
                  </View>
                )}

                {/* 2. Usage */}
                {lessonData.theory.usage && Array.isArray(lessonData.theory.usage) && (
                  <View style={styles.theoryCard}>
                    <Text style={styles.sectionLabel}>🚀 Cách dùng & Vị trí</Text>
                    {lessonData.theory.usage.map((item: string, i: number) => (
                      <View key={i} style={styles.listItem}>
                        <Text style={styles.bullet}>•</Text>
                        <Text style={styles.listText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* 3. Examples */}
                {lessonData.theory.examples && Array.isArray(lessonData.theory.examples) && (
                  <View style={styles.theoryCard}>
                    <Text style={styles.sectionLabel}>💡 Ví dụ minh họa</Text>
                    {lessonData.theory.examples.map((ex: any, i: number) => (
                      <View key={i} style={styles.exampleItem}>
                        <View style={styles.exampleLine}>
                           <Ionicons name="play-circle" size={18} color={Colors.primary} style={{ marginRight: 6 }} />
                           <Text style={styles.exampleTarget}>{ex.original}</Text>
                        </View>
                        <Text style={styles.exampleTranslate}>{ex.translation}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* 4. Tips */}
                {lessonData.theory.tips && Array.isArray(lessonData.theory.tips) && (
                  <View style={styles.theoryCard}>
                    <Text style={[styles.sectionLabel, { color: '#E65100' }]}>✨ Mẹo & Lưu ý</Text>
                    {lessonData.theory.tips.map((tip: string, i: number) => (
                      <View key={i} style={styles.listItem}>
                        <Text style={[styles.bullet, { color: '#E65100' }]}>–</Text>
                        <Text style={styles.listText}>{tip}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.theoryCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: Colors.primary }}>Lý thuyết cốt lõi</Text>
                </View>
                <Text style={styles.theoryText}>
                  {lessonData.theory}
                </Text>
              </View>
            )}
          </ScrollView>
          <View style={styles.bottomBar}>
            {lessonData.exercises && lessonData.exercises.length > 0 && (
              <TouchableOpacity style={styles.startQuizBtn} onPress={() => setPhase('quiz')}>
                <Text style={styles.startQuizBtnText}>Làm bài tập vận dụng (5 câu)</Text>
                <Ionicons name="arrow-forward" size={24} color="#fff" />
              </TouchableOpacity>
            )}
            
            {/* Special Practice Button for Toeic Part 2 Lessons */}
            {lessonId?.startsWith('toeic_2_') && (
              <TouchableOpacity 
                style={[styles.startQuizBtn, { marginTop: 12, backgroundColor: '#EF4444' }]} 
                onPress={() => {
                  // Determint type from lessonId (e.g. toeic_2_wh_who -> who)
                  let type = 'who';
                  if (lessonId.includes('where')) type = 'where';
                  else if (lessonId.includes('when')) type = 'when';
                  else if (lessonId.includes('why')) type = 'why';
                  else if (lessonId.includes('what')) type = 'what';
                  else if (lessonId.includes('how')) type = 'how';
                  else if (lessonId.includes('or')) type = 'choice_or';
                  else if (lessonId.includes('tag')) type = 'tag_question';
                  else if (lessonId.includes('yes_no')) type = 'yes_no';
                  else if (lessonId.includes('suggestion')) type = 'suggestion';
                  else if (lessonId.includes('statement')) type = 'statement';
                  
                  navigation.navigate('ToeicPart2', { type, title: topicArea });
                }}
              >
                <Text style={styles.startQuizBtnText}>Luyện tập {topicArea} chuyên sâu</Text>
                <Ionicons name="headset" size={24} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        </>
      )}

      {phase === 'quiz' && (
        <View style={styles.quizContainer}>
          <Text style={styles.qProgress}>Câu {currentQ + 1} / {lessonData.exercises.length}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <Text style={[styles.qText, { marginBottom: 0, flex: 1 }]}>{lessonData.exercises[currentQ].question}</Text>
            <TouchableOpacity onPress={() => speak(lessonData.exercises[currentQ].question)} style={{ marginLeft: 10, padding: 8, backgroundColor: '#f0f0f0', borderRadius: 20 }}>
              <Ionicons name="volume-medium" size={24} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          
          <ScrollView showsVerticalScrollIndicator={false}>
            {lessonData.exercises[currentQ].options.map((opt: string, idx: number) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === lessonData.exercises[currentQ].correctIndex;
              
              let bgColor = Colors.white;
              let borderColor = '#EAEAEA';
              let textColor = Colors.text;

              if (showExplanation) {
                if (isCorrect) {
                  bgColor = '#E8F5E9'; borderColor = '#4CAF50'; textColor = '#2E7D32';
                } else if (isSelected) {
                  bgColor = '#FFEBEE'; borderColor = '#F44336'; textColor = '#C62828';
                }
              }

              return (
                <TouchableOpacity 
                  key={idx} 
                  style={[styles.optBtn, { backgroundColor: bgColor, borderColor }]} 
                  onPress={() => handleAnswer(idx)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.optText, { color: textColor }]}>{opt}</Text>
                  {showExplanation && isCorrect && <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />}
                  {showExplanation && isSelected && !isCorrect && <Ionicons name="close-circle" size={24} color="#F44336" />}
                </TouchableOpacity>
              );
            })}

            {showExplanation && (
              <View style={styles.explainBox}>
                <Text style={styles.explainTitle}>💡 Giải thích:</Text>
                <Text style={styles.explainText}>{lessonData.exercises[currentQ].explain}</Text>
              </View>
            )}
          </ScrollView>

          {showExplanation && (
            <TouchableOpacity style={styles.nextBtn} onPress={handleNextQ}>
              <Text style={styles.nextBtnText}>{currentQ === lessonData.exercises.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo'}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {phase === 'result' && (
        <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
          <Ionicons name={score > 2 ? 'trophy' : 'book'} size={80} color={score > 2 ? '#FFC107' : '#2196F3'} />
          <Text style={{ fontSize: 24, fontWeight: '800', marginTop: 20, color: Colors.text }}>Hoàn thành bài học!</Text>
          <Text style={{ fontSize: 18, color: Colors.textSecondary, marginTop: 10 }}>Số câu đúng: {score} / {lessonData.exercises.length}</Text>
          
          {score > 0 && (
            <Text style={{ fontSize: 20, color: '#4CAF50', fontWeight: '700', marginTop: 20 }}>+{score * 10} XP</Text>
          )}

          <TouchableOpacity style={[styles.startQuizBtn, { marginTop: 40, width: '100%', justifyContent: 'center' }]} onPress={() => navigation.goBack()}>
            <Text style={styles.startQuizBtnText}>Chuyển sang bài khác</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  backBtn: { padding: 4, marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, flex: 1 },
  disclaimerBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF3CD', padding: 12, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#FFEEBA' },
  disclaimerText: { fontSize: 13, color: '#856404', marginLeft: 8, flex: 1, fontWeight: '500' },
  theoryCard: { backgroundColor: Colors.white, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#F0F0F0', shadowColor: '#000', shadowOffset:{width:0, height:2}, shadowOpacity: 0.03, shadowRadius: 4, elevation: 1, marginBottom: 16 },
  sectionLabel: { fontSize: 17, fontWeight: '800', color: Colors.primary, marginBottom: 12 },
  theoryText: { fontSize: 15, color: '#333', lineHeight: 26 },
  listItem: { flexDirection: 'row', marginBottom: 6, paddingLeft: 4 },
  bullet: { fontSize: 18, color: Colors.primary, marginRight: 8, marginTop: -2 },
  listText: { fontSize: 15, color: '#444', flex: 1, lineHeight: 24 },
  exampleItem: { backgroundColor: '#F8F9FA', padding: 12, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#EEE' },
  exampleLine: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  exampleTarget: { fontSize: 16, fontWeight: '700', color: Colors.text, flex: 1 },
  exampleTranslate: { fontSize: 14, color: '#666', fontStyle: 'italic', marginLeft: 24 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: Colors.white, borderTopWidth: 1, borderColor: '#F0F0F0' },
  startQuizBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.primary, paddingVertical: 18, paddingHorizontal: 24, borderRadius: 16 },
  startQuizBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  
  quizContainer: { flex: 1, padding: 20 },
  qProgress: { fontSize: 14, fontWeight: '700', color: Colors.primary, marginBottom: 12 },
  qText: { fontSize: 20, fontWeight: '700', color: Colors.text, marginBottom: 24, lineHeight: 30 },
  optBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Colors.white, padding: 18, borderRadius: 16, marginBottom: 12, borderWidth: 2 },
  optText: { fontSize: 16, fontWeight: '600', flex: 1 },
  explainBox: { backgroundColor: '#E3F2FD', padding: 16, borderRadius: 12, marginTop: 12 },
  explainTitle: { color: '#1E88E5', fontWeight: '800', marginBottom: 6 },
  explainText: { color: '#1E88E5', lineHeight: 22 },
  nextBtn: { backgroundColor: Colors.primary, padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 20 },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' }
});
