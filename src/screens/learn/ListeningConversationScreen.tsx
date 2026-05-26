import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Shadows, Radius } from '../../constants/designTokens';
import { useNavigation } from '@react-navigation/native';
import { speak, stopSpeech } from '../../utils/speech';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { Button } from '../../components/common/Button';

export const ListeningConversationScreen = () => {
  const navigation = useNavigation();
  const token = useAuthStore(state => state.token);
  
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAnswered, setIsAnswered] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [currentConv, setCurrentConv] = useState<any>(null);
  const [hasListened, setHasListened] = useState(false);
  const playSessionRef = useRef<number>(0);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (conversations.length > 0) {
      loadNewConversation();
    }
  }, [currentIndex, conversations]);

  const fetchConversations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/ai/listening-conversation`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { t: Date.now() },
      });
      if (res.data.success && res.data.data) {
        setConversations([res.data.data]);
      }
    } catch (error) {
      console.error('Lỗi khi tải conversation:', error);
      Alert.alert('Lỗi', 'Không thể tải hội thoại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const loadNewConversation = () => {
    if (conversations.length === 0) return;
    const conv = conversations[currentIndex % conversations.length];
    setCurrentConv(conv);
    setIsAnswered(false);
    setSelectedAnswers({});
    setHasListened(false);
    setIsPlaying(false);
    playSessionRef.current += 1;
    stopSpeech();
  };

  const playConversation = async () => {
    if (isPlaying) {
      playSessionRef.current += 1;
      setIsPlaying(false);
      stopSpeech();
      return;
    }

    const currentSession = Date.now();
    playSessionRef.current = currentSession;

    setIsPlaying(true);
    
    // Chunk transcript to bypass 200 char limit of Google TTS
    const sentences = currentConv.transcript.match(/[^.!?]+[.!?]+/g) || [currentConv.transcript];

    for (let i = 0; i < sentences.length; i++) {
      if (playSessionRef.current !== currentSession) break;
      await speak(sentences[i].trim());
    }
    
    if (playSessionRef.current === currentSession) {
      setHasListened(true);
      setIsPlaying(false);
    }
  };

  const handleSelect = (qIdx: number, optIdx: number) => {
    if (!hasListened) {
      Alert.alert('Chưa nghe xong', 'Vui lòng nghe hết đoạn hội thoại trước khi chọn đáp án nhé!');
      return;
    }
    if (isAnswered) return;
    setSelectedAnswers(prev => ({ ...prev, [qIdx]: optIdx }));
  };

  const checkAnswers = () => {
    setIsAnswered(true);
  };

  const handleNext = () => {
    // If it's AI generated, we just fetch a new one
    fetchConversations();
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <SunFlowerLoading size={80} />
        <Text style={{ marginTop: 20, color: Colors.textSecondary }}>Đang tạo hội thoại cho bạn...</Text>
      </View>
    );
  }

  if (!currentConv) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => { stopSpeech(); navigation.goBack(); }}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nghe Hội Thoại</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
        
        <View style={styles.audioPlayer}>
          <TouchableOpacity style={styles.playButton} onPress={playConversation}>
            <Ionicons name={isPlaying ? "stop" : "play"} size={40} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.playHint}>
            {isPlaying ? "Đang phát..." : "Bấm để nghe đoạn hội thoại"}
          </Text>
        </View>

        {isAnswered && (
          <View style={[styles.explanationBox, { marginBottom: 30 }]}>
            <Text style={styles.explanationTitle}>Transcript:</Text>
            <Text style={styles.transcriptText}>{currentConv.transcript}</Text>
            
            {currentConv.translation && (
              <>
                <Text style={[styles.explanationTitle, { marginTop: 16 }]}>Dịch nghĩa:</Text>
                <Text style={styles.transcriptText}>{currentConv.translation}</Text>
              </>
            )}
          </View>
        )}

        <View style={styles.questionsList}>
          {currentConv.questions && currentConv.questions.map((q: any, qIdx: number) => (
            <View key={qIdx} style={styles.questionBlock}>
              <Text style={styles.questionText}>{qIdx + 1}. {q.question}</Text>
              
              <View style={styles.optionsContainer}>
                {q.options.map((opt: string, optIdx: number) => {
                  let btnStyle: any[] = [styles.optionButton];
                  let textStyle: any[] = [styles.optionText];
                  
                  if (isAnswered) {
                    if (optIdx === q.correctIndex) {
                      btnStyle.push(styles.correctOption);
                      textStyle.push({ color: '#FFF' });
                    } else if (optIdx === selectedAnswers[qIdx]) {
                      btnStyle.push(styles.wrongOption);
                      textStyle.push({ color: '#FFF' });
                    }
                  } else {
                    if (optIdx === selectedAnswers[qIdx]) {
                      btnStyle.push(styles.selectedOption);
                    }
                  }

                  return (
                    <TouchableOpacity 
                      key={optIdx}
                      style={btnStyle}
                      onPress={() => handleSelect(qIdx, optIdx)}
                      activeOpacity={0.8}
                    >
                      <Text style={textStyle}>{opt}</Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              {isAnswered && (
                <View style={styles.explanationBoxMini}>
                  <Text style={styles.explanationText}>{q.explanation}</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {!isAnswered && currentConv.questions && Object.keys(selectedAnswers).length === currentConv.questions.length && (
          <View style={{ width: '100%', marginTop: 20 }}>
            <Button title="Kiểm tra đáp án" onPress={checkAnswers} variant="primary" />
          </View>
        )}

        {isAnswered && (
          <View style={{ width: '100%', marginTop: 30 }}>
            <Button title="Câu tiếp theo" onPress={handleNext} variant="primary" />
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFF',
    ...Shadows.standard,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  audioPlayer: {
    backgroundColor: '#FFF',
    borderRadius: Radius.card,
    padding: 30,
    alignItems: 'center',
    marginBottom: 24,
    ...Shadows.standard,
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    ...Shadows.card,
  },
  playHint: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 16,
  },
  questionsList: {
    width: '100%',
  },
  questionBlock: {
    marginBottom: 30,
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: Radius.card,
    ...Shadows.card,
  },
  optionsContainer: {
    gap: 10,
  },
  optionButton: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: Radius.button,
    padding: 14,
  },
  selectedOption: {
    backgroundColor: '#FFFBE6',
    borderColor: Colors.secondary,
    borderWidth: 2,
  },
  correctOption: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  wrongOption: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },
  optionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  explanationBoxMini: {
    marginTop: 12,
    backgroundColor: '#F1F5F9',
    padding: 12,
    borderRadius: 8,
  },
  explanationBox: {
    backgroundColor: '#FFF',
    padding: 20,
    borderRadius: Radius.card,
    ...Shadows.card,
  },
  explanationTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 12,
  },
  explanationText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  transcriptText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 24,
  }
});
