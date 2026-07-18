import React, { useState, useEffect, useRef } from 'react';
import { 
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  StatusBar,
  SafeAreaView,
  Platform
} from 'react-native';
import { Text } from "../../components/common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuthStore } from '../../store/authStore';
import { ENDPOINTS } from '../../constants/endpoints';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { speak, stopSpeech } from '../../utils/speech';

const { width } = Dimensions.get('window');

export const ToeicPart2Screen = ({ route, navigation }: any) => {
  const { type, title } = route.params;
  const { Colors } = useTheme();
  const styles = getStyles(Colors);
  const token = useAuthStore((state) => state.token);

  const [loading, setLoading] = useState(true);
  const [questionData, setQuestionData] = useState<any>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    fetchQuestion();
    return () => { stopSpeech(); };
  }, [type]);

  const fetchQuestion = async () => {
    setLoading(true);
    setError(null);
    setSelectedOption(null);
    setShowExplanation(false);
    stopSpeech();
    setIsPlaying(false);
 
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/ai/toeic-part2`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { type, t: Date.now() },
      });
      if (res.data.success) {
        setQuestionData(res.data.data);
        animateIn();
      } else {
        setError(res.data.message || 'Không thể lấy câu hỏi từ server.');
      }
    } catch (err: any) {
      console.error('Error fetching Toeic question:', err);
      setError('Lỗi kết nối hoặc máy chủ đang bận. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const animateIn = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(20);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const playAudio = async () => {
    if (!questionData || isPlaying) return;
    setIsPlaying(true);
    
    // Play Question
    await speak(questionData.question);
    
    // Small pause after question
    await new Promise(r => setTimeout(r, 1000));
    
    // Play Options
    for (let i = 0; i < questionData.options.length; i++) {
        const opt = questionData.options[i];
        // Read "Option A", "Option B", etc. with a small pause
        await speak(`${opt.label}. ${opt.content}`);
        
        // Pause between options
        if (i < questionData.options.length - 1) {
            await new Promise(r => setTimeout(r, 800));
        }
    }
    
    setIsPlaying(false);
  };

  const handleSelect = (index: number) => {
    if (showExplanation) return;
    setSelectedOption(index);
    setShowExplanation(true);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <SunFlowerLoading size={60} />
        <Text style={styles.loadingText}>Đang chuẩn bị câu hỏi {title}...</Text>
      </View>
    );
  }
 
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={26} color="#1F2937" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Toeic Part 2</Text>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{title}</Text>
            </View>
          </View>
          <View style={{ width: 44 }} /> 
        </View>
 
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Ionicons name="alert-circle" size={80} color="#EF4444" />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#4B5563', marginTop: 16, textAlign: 'center', paddingHorizontal: 12 }}>
            {error}
          </Text>
          <TouchableOpacity 
            style={[styles.nextBtn, { width: '80%', marginTop: 24, backgroundColor: Colors.primary }]} 
            onPress={fetchQuestion}
          >
            <Text style={styles.nextBtnText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={26} color="#1F2937" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Toeic Part 2</Text>
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{title}</Text>
          </View>
        </View>
        <View style={{ width: 44 }} /> 
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.mainCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          
          {/* Question Text - Chỉ hiện khi đã chọn đáp án */}
          <View style={styles.questionSection}>
             {selectedOption !== null ? (
               <>
                 <Text style={styles.questionText}>{questionData?.question}</Text>
                 {showExplanation && (
                     <Text style={styles.questionViText}>{questionData?.question_vi}</Text>
                 )}
               </>
             ) : (
               <View style={{ alignItems: 'center', paddingVertical: 10 }}>
                 <TouchableOpacity 
                   style={styles.bigAudioBtn} 
                   onPress={playAudio}
                   disabled={isPlaying}
                 >
                   <Ionicons name={isPlaying ? "volume-high" : "volume-medium"} size={36} color="#FFF" />
                 </TouchableOpacity>
                 <Text style={{ fontSize: 16, fontWeight: '700', color: '#6B7280', textAlign: 'center', marginTop: 15 }}>
                   Nghe câu hỏi qua loa và chọn đáp án bên dưới
                 </Text>
               </View>
             )}
          </View>

          {/* Options List */}
          <View style={styles.optionsContainer}>
            {questionData?.options.map((opt: any, index: number) => {
              const isCorrect = index === questionData.correctIndex;
              const isSelected = selectedOption === index;
              
              let cardStyle: any = styles.optionCard;
              if (showExplanation) {
                if (isCorrect) cardStyle = [styles.optionCard, styles.correctCard];
                else if (isSelected && !isCorrect) cardStyle = [styles.optionCard, styles.wrongCard];
              } else if (isSelected) {
                cardStyle = [styles.optionCard, styles.selectedCard];
              }

              return (
                <TouchableOpacity 
                    key={index} 
                    style={cardStyle} 
                    onPress={() => handleSelect(index)}
                    disabled={showExplanation}
                >
                  <View style={[styles.optionLabel, (isSelected || (showExplanation && isCorrect)) && styles.activeLabel]}>
                    <Text style={[styles.optionLabelText, (isSelected || (showExplanation && isCorrect)) && styles.activeLabelText]}>
                        {opt.label}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionContent, (isSelected || (showExplanation && isCorrect)) && styles.activeContentText]}>
                        {selectedOption !== null ? opt.content : '???' }
                    </Text>
                    {showExplanation && opt.content_vi && (
                        <Text style={styles.optionViText}>{opt.content_vi}</Text>
                    )}
                  </View>
                  {showExplanation && isCorrect && <Ionicons name="checkmark-circle" size={24} color="#10B981" />}
                  {showExplanation && isSelected && !isCorrect && <Ionicons name="close-circle" size={24} color="#EF4444" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* Full Bilingual Block Reference (as requested by user example) */}
        {showExplanation && (
          <Animated.View style={[styles.referenceCard, { opacity: fadeAnim }]}>
              <Text style={styles.referenceLabel}>Dịch toàn bộ (Bản tham khảo):</Text>
              <View style={styles.bilingualBlock}>
                  <Text style={styles.bilingualLine}>{questionData.question_vi}</Text>
                  {questionData.options.map((opt: any, i: number) => (
                      <Text key={i} style={styles.bilingualLine}>({opt.label}) {opt.content_vi}</Text>
                  ))}
              </View>
          </Animated.View>
        )}

        {/* Explanation Section */}
        {showExplanation && (
          <View style={styles.explanationCard}>
            <View style={styles.explanationHeader}>
              <Ionicons name="bulb-outline" size={20} color="#F59E0B" />
              <Text style={styles.explanationTitle}>Phân tích & Chiến thuật</Text>
            </View>
            
            <Text style={styles.explanationText}>{questionData.explanation}</Text>
            
            <TouchableOpacity style={styles.nextBtn} onPress={fetchQuestion}>
              <Text style={styles.nextBtnText}>Câu tiếp theo</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backBtn: {
    padding: 8,
  },
  audioIconBtn: {
    padding: 8,
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  typeBadge: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 2,
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  mainCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 20,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 }, default: { elevation: 3, shadowColor: '#000' } }),
  },
  questionSection: {
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  questionText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 28,
  },
  questionViText: {
    fontSize: 15,
    color: '#6B7280',
    marginTop: 8,
    fontStyle: 'italic',
  },
  optionsContainer: {
    gap: 12,
  },
  optionCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: {
    borderColor: Colors.primary,
    backgroundColor: '#F0F7FF',
  },
  correctCard: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  wrongCard: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  optionLabel: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: -2,
  },
  activeLabel: {
    backgroundColor: Colors.primary,
  },
  optionLabelText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4B5563',
  },
  activeLabelText: {
    color: '#FFF',
  },
  optionContent: {
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '600',
  },
  optionViText: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },
  activeContentText: {
    color: '#111827',
    fontWeight: '700',
  },
  referenceCard: {
    marginTop: 16,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  referenceLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  bilingualBlock: {
    gap: 4,
  },
  bilingualLine: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
  },
  explanationCard: {
    marginTop: 16,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  explanationTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
  },
  explanationText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 22,
    marginBottom: 20,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
  },
  nextBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
  bigAudioBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({ ios: { shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10 }, default: { elevation: 8, shadowColor: Colors.primary } }),
  },
});
