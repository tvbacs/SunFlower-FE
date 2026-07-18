import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderButton } from '../../components/common/HeaderButton';
import React, { useState, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import {  View, StyleSheet, TouchableOpacity, ScrollView , Platform } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { speak } from '../../utils/speech';
import { playCorrectSound, playFailSound, playApplauseSound } from '../../utils/sound';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';

// ─── Component: Bài tập thực hành tương tác (Supports 1-2-3 and A-B-C-D) ─────
const InteractivePracticeItem = ({ item, styles, isListeningMode }: any) => {
  const [showTranslation, setShowTranslation] = React.useState(false);
  const [selected, setSelected] = React.useState<any>(null);

  const isMCQ = item.options && item.options.length > 0;
  const options = isMCQ ? ['A', 'B', 'C', 'D'] : [1, 2, 3];

  return (
    <View style={styles.practiceCard}>
      {/* Chỉ hiện văn bản câu hỏi khi KHÔNG phải chế độ luyện nghe HOẶC khi đã chọn đáp án */}
      {(!isListeningMode || selected !== null) ? (
        <Text style={styles.practiceQ}>{item.q}</Text>
      ) : (
        <View style={{ paddingVertical: 10 }}>
           <Text style={[styles.practiceQ, { textAlign: 'center', fontStyle: 'italic', color: '#999' }]}>
             (Nghe nội dung qua loa và chọn đáp án)
           </Text>
        </View>
      )}
      
      {/* Chỉ hiện loa TO ở giữa khi là chế độ luyện nghe (Toeic) */}
      {isListeningMode && (
        <View style={styles.centerAudioContainer}>
          <TouchableOpacity 
            style={styles.centerAudioBtn} 
            onPress={() => speak(item.q)}
            activeOpacity={0.7}
          >
            <Ionicons name="volume-high" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* Nút chọn đáp án */}
      <View style={isMCQ ? styles.mcqOptions : styles.practiceOptions}>
        {options.map((id, idx) => {
          const isSelected = selected === id;
          const isCorrect = id === item.ans;
          
          let btnStyle = [isMCQ ? styles.mcqBtn : styles.optionBtn];
          if (isSelected) {
            btnStyle.push(isCorrect ? styles.optionBtnCorrect : styles.optionBtnIncorrect);
          }

          return (
            <TouchableOpacity 
              key={id} 
              style={btnStyle}
              onPress={() => setSelected(id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.optionBtnText, isSelected && { color: '#fff' }, isMCQ && { fontSize: 14 }]}>
                {isMCQ 
                  ? `${id}. ${(isListeningMode && selected === null) ? '???' : item.options[idx]}` 
                  : `CT ${id}`}
              </Text>
              {isSelected && isCorrect && <Ionicons name="checkmark-circle" size={14} color="#fff" style={{ marginLeft: 4 }} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Phần dịch nghĩa / Giải thích (nếu có) */}
      <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 10 }}>
        {showTranslation ? (
          <Text style={styles.practiceD}>
            {isMCQ ? `💡 Gợi ý: ${item.d || 'Đang cập nhật hướng dẫn...'}` : `🇻🇳 ${item.d}`}
          </Text>
        ) : (
          <TouchableOpacity onPress={() => setShowTranslation(true)} style={styles.showTransBtn}>
            <Text style={styles.showTransBtnText}>
              {isMCQ ? 'Hiện hướng dẫn' : 'Hiện nghĩa'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// ─── Helper: render nội dung bài học dạng string ───────────────────────────
const renderContent = (text: string, styles: any, Colors: any, isListeningMode: boolean = false) => {
  const lines = text.split('\n');
  const elements: React.ReactElement[] = [];
  let key = 0;

  // Detect nếu đang trong block bài tập
  let inPractice = false;
  let practiceLines: string[] = [];
  let practiceKeyStart = 0;

  const flushPractice = () => {
    if (practiceLines.length === 0) return;
    const items: any[] = [];
    
    for (let i = 0; i < practiceLines.length; i++) {
      const line = practiceLines[i].trim();
      if (!line) continue;
      
      if (line.startsWith('Dịch:') || line.startsWith('Gợi ý:')) {
        if (items.length > 0) {
          const prefix = line.startsWith('Dịch:') ? 'Dịch:' : 'Gợi ý:';
          items[items.length - 1].d = line.replace(prefix, '').trim();
        }
      } else if (/^[A-D]\./.test(line)) {
        // Thu thập các lựa chọn A, B, C, D
        if (items.length > 0) {
          if (!items[items.length - 1].options) items[items.length - 1].options = [];
          items[items.length - 1].options.push(line.substring(2).trim());
        }
      } else if (line.includes('| Ans:')) {
        const parts = line.split('| Ans:');
        const qText = parts[0].replace(/^\d+\.\s*/, '').trim();
        const ansRaw = parts[1].trim();
        const ans = isNaN(parseInt(ansRaw)) ? ansRaw : parseInt(ansRaw);
        
        if (qText) {
          // Trường hợp câu hỏi và đáp án cùng 1 dòng (Bài 1)
          items.push({ q: qText, d: '', ans, options: [] });
        } else if (items.length > 0) {
          // Trường hợp đáp án nằm ở dòng riêng (Bài 2 trắc nghiệm)
          items[items.length - 1].ans = ans;
        }
      } else if (/^\d+\./.test(line)) {
        // Bắt đầu một câu hỏi mới
        items.push({ q: line.replace(/^\d+\.\s*/, '').trim(), d: '', ans: 0, options: [] });
      }
    }
    
    items.forEach((item, idx) => {
      if (item.ans || (item.options && item.options.length > 0)) {
        elements.push(
          <InteractivePracticeItem 
            key={`pr_${practiceKeyStart}_${idx}`} 
            item={item} 
            styles={styles} 
            isListeningMode={isListeningMode}
          />
        );
      }
    });
    practiceLines = [];
    inPractice = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    key++;

    if (!line) {
      if (!inPractice) {
        elements.push(<View key={`sp_${key}`} style={{ height: 6 }} />);
      }
      continue;
    }

    // Phát hiện đầu phần bài tập thực hành (Hỗ trợ III, IV, V và BÀI TẬP/LUYỆN TẬP)
    if (/^(?:III|IV|V)\.\s*(?:BÀI TẬP|LUYỆN TẬP)/i.test(line) && !inPractice) {
      elements.push(
        <View key={`sec_${key}`} style={[styles.sectionHeader, { backgroundColor: '#FEF3C7', borderLeftColor: '#F59E0B' }]}>
          <Text style={[styles.sectionHeaderText, { color: '#92400E' }]}>{line}</Text>
        </View>
      );
      inPractice = true;
      practiceKeyStart = key;
      continue;
    }

    // Nếu đang trong phần bài tập
    if (inPractice) {
      practiceLines.push(line);
      continue;
    }

    // Tiêu đề phần Roman numeral: I. II. III.
    if (/^(I{1,3}|IV|V|VI|VII)\./.test(line)) {
      elements.push(
        <View key={`sec_${key}`} style={styles.sectionHeader}>
          <Text style={styles.sectionHeaderText}>{line}</Text>
        </View>
      );
      continue;
    }

    // Mục số: 1. 2. 3. 4.
    if (/^\d+\./.test(line)) {
      elements.push(
        <Text key={`num_${key}`} style={styles.numberedItem}>{line}</Text>
      );
      continue;
    }

    // Dòng bảng (có tab)
    if (raw.includes('\t')) {
      const cols = raw.split('\t').map(c => c.trim()).filter(Boolean);
      if (cols.length >= 2) {
        elements.push(
          <View key={`tbl_${key}`} style={styles.tableRow}>
            {cols.map((col, ci) => (
              <Text key={ci} style={[styles.tableCell, ci === 0 && styles.tableCellFirst]}>{col}</Text>
            ))}
          </View>
        );
        continue;
      }
    }

    // Ghi chú (bắt đầu bằng dấu ngoặc)
    if (line.startsWith('(') && line.endsWith(')')) {
      elements.push(
        <Text key={`note_${key}`} style={styles.noteText}>{line}</Text>
      );
      continue;
    }

    // Ex: / Cách dịch:
    if (line.startsWith('Ex:') || line.startsWith('Cách dịch:')) {
      elements.push(
        <Text key={`ex_${key}`} style={styles.exText}>{line}</Text>
      );
      continue;
    }

    // Text thường
    const isFirstLine = elements.length === 0 && line.length > 0;
    elements.push(
      <Text 
        key={`txt_${key}`} 
        style={[styles.bodyText, isFirstLine && styles.mainTitle]}
      >
        {line}
      </Text>
    );
  }

  // Flush bài tập còn lại
  flushPractice();

  return <>{elements}</>;
};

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
        <SunFlowerLoading size={120} message="AI đang soạn bài giảng..." />
        <Text style={{ marginTop: 10, color: '#999', fontSize: 13, textAlign: 'center', lineHeight: 20 }}>
          Quá trình này thường khá nhanh, vui lòng đợi trong giây lát...
        </Text>
      </View>
    );
  }

  if (!lessonData) return <View style={styles.container} />;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HeaderButton 
          type="back" 
          onPress={() => phase === 'quiz' ? setPhase('theory') : navigation.goBack()} 
        />
        <Text style={styles.headerTitle} numberOfLines={1}>{topicArea}</Text>
        <View style={{ width: 40 }} /> 
      </View>

      {phase === 'theory' && (
        <>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 250 }}>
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
              <View>
                {renderContent(lessonData.theory, styles, Colors, lessonId?.startsWith('toeic_'))}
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
                <Text style={styles.startQuizBtnText}>Luyện tập {topicArea}</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 5, paddingBottom: 10 },
  backBtn: { padding: 4, marginRight: 16 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, flex: 1 },
  disclaimerBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF3CD', padding: 12, borderRadius: 12, marginBottom: 20, borderWidth: 1, borderColor: '#FFEEBA' },
  disclaimerText: { fontSize: 13, color: '#856404', marginLeft: 8, flex: 1, fontWeight: '500' },
  theoryCard: { backgroundColor: Colors.white, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: '#F0F0F0', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity: 0.03, shadowRadius: 4 }, default: { elevation: 1, shadowColor: '#000' } }), marginBottom: 16 },
  sectionLabel: { fontSize: 17, fontWeight: '800', color: Colors.primary, marginBottom: 12 },
  theoryText: { fontSize: 15, color: '#333', lineHeight: 26 },
  listItem: { flexDirection: 'row', marginBottom: 6, paddingLeft: 4 },
  bullet: { fontSize: 18, color: Colors.primary, marginRight: 8, marginTop: -2 },
  listText: { fontSize: 15, color: '#444', flex: 1, lineHeight: 24 },
  exampleItem: { backgroundColor: '#F8F9FA', padding: 12, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#EEE' },
  exampleLine: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  exampleTarget: { fontSize: 16, fontWeight: '700', color: Colors.text, flex: 1 },
  exampleTranslate: { fontSize: 14, color: '#666', fontStyle: 'italic', marginLeft: 24 },
  bottomBar: { 
    position: 'absolute', 
    bottom: 0, 
    left: 0, 
    right: 0, 
    paddingHorizontal: 20, 
    paddingTop: 12, 
    paddingBottom: 95, 
    backgroundColor: Colors.white, 
    borderTopWidth: 1, 
    borderColor: '#F0F0F0',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -3 }, shadowOpacity: 0.1, shadowRadius: 10 }, default: { elevation: 20
  }, shadowColor: '#000' } }),
  startQuizBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary, paddingVertical: 18, paddingHorizontal: 24, borderRadius: 16 },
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
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  // ── Structured content renderer styles ──
  sectionHeader: {
    backgroundColor: Colors.primary + '15',
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginTop: 16,
    marginBottom: 8,
  },
  sectionHeaderText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  numberedItem: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 12,
    marginBottom: 4,
  },
  bodyText: {
    fontSize: 15,
    color: '#444',
    lineHeight: 24,
    marginBottom: 4,
    paddingLeft: 4,
  },
  noteText: {
    fontSize: 13,
    color: '#888',
    fontStyle: 'italic',
    marginTop: 6,
    marginBottom: 4,
    paddingLeft: 4,
  },
  exText: {
    fontSize: 14,
    color: Colors.primary,
    fontStyle: 'italic',
    backgroundColor: Colors.primary + '10',
    padding: 10,
    borderRadius: 8,
    marginTop: 6,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    marginBottom: 4,
    overflow: 'hidden',
  },
  tableCell: {
    flex: 1,
    fontSize: 13,
    color: '#555',
    padding: 8,
    lineHeight: 20,
  },
  tableCellFirst: {
    fontWeight: '700',
    color: Colors.text,
    backgroundColor: '#EAECEF',
    flex: 0.9,
  },
  practiceCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4 }, default: { elevation: 1, shadowColor: '#000' } }),
  },
  practiceQ: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    lineHeight: 22,
    marginBottom: 6,
  },
  practiceD: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#D97706', // Màu vàng sậm (hổ phách) để dễ đọc trên nền trắng
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  practiceOptions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  optionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DDD',
    backgroundColor: '#F9F9F9',
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionBtnCorrect: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  optionBtnIncorrect: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  optionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#666',
  },
  showTransBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  showTransBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  mcqOptions: {
    marginTop: 12,
    gap: 10,
  },
  mcqBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  centerAudioContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 15,
  },
  centerAudioBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ ios: { shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 }, default: { elevation: 5, shadowColor: Colors.primary } }),
  },
});
