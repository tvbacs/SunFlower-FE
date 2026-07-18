import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Alert } from 'react-native';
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

export const MinimalPairsScreen = () => {
  const navigation = useNavigation();
  const token = useAuthStore(state => state.token);
  
  const [pairs, setPairs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [targetWord, setTargetWord] = useState('');
  const [isAnswered, setIsAnswered] = useState(false);
  const [selectedWord, setSelectedWord] = useState('');
  const [currentPair, setCurrentPair] = useState<any>(null);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    fetchMinimalPairs();
  }, []);

  useEffect(() => {
    if (pairs.length > 0) {
      loadNewQuestion();
    }
  }, [currentIndex, pairs]);

  const fetchMinimalPairs = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/ai/minimal-pairs`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { t: Date.now() },
      });
      if (res.data.success && res.data.data) {
        setPairs(res.data.data);
      }
    } catch (error) {
      console.error('Lỗi khi tải minimal pairs:', error);
      Alert.alert('Lỗi', 'Không thể tải câu hỏi. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const loadNewQuestion = () => {
    if (pairs.length === 0) return;
    const pair = pairs[currentIndex % pairs.length];
    setCurrentPair(pair);
    // Randomly select one word to speak
    const target = Math.random() > 0.5 ? pair.wordA : pair.wordB;
    setTargetWord(target);
    setIsAnswered(false);
    setSelectedWord('');
    
    // Auto speak after 500ms
    setTimeout(() => {
      speak(target);
    }, 500);
  };

  const speakWord = (word: string) => {
    speak(word);
  };

  const handleSelect = (word: string) => {
    if (isAnswered) return;
    setSelectedWord(word);
    setIsAnswered(true);

    if (word === targetWord) {
      setScore(s => s + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < pairs.length) {
      setCurrentIndex(c => c + 1);
    } else {
      setShowResult(true);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <SunFlowerLoading size={80} />
        <Text style={{ marginTop: 20, color: Colors.textSecondary }}>Đang soạn câu hỏi cho bạn...</Text>
      </View>
    );
  }

  if (!currentPair) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => { stopSpeech(); navigation.goBack(); }}>
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Score: {score}</Text>
        <Text style={styles.progressText}>{currentIndex + 1}/{pairs.length}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.instruction}>Nghe và chọn từ chính xác</Text>
        
        <TouchableOpacity 
          style={styles.speakerButton} 
          onPress={() => speakWord(targetWord)}
          activeOpacity={0.7}
        >
          <Ionicons name="volume-high" size={60} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.speakerHint}>Bấm để nghe lại</Text>

        <View style={styles.optionsContainer}>
          <TouchableOpacity 
            style={[
              styles.optionButton,
              isAnswered && currentPair.wordA === targetWord && styles.correctOption,
              isAnswered && selectedWord === currentPair.wordA && currentPair.wordA !== targetWord && styles.wrongOption
            ]}
            onPress={() => handleSelect(currentPair.wordA)}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={[
                styles.optionText,
                isAnswered && (currentPair.wordA === targetWord || selectedWord === currentPair.wordA) && { color: '#FFF' }
              ]}>
                {currentPair.wordA}
              </Text>
              {isAnswered && (
                <Text style={[styles.ipaText, (currentPair.wordA === targetWord || selectedWord === currentPair.wordA) ? { color: 'rgba(255,255,255,0.8)' } : { color: Colors.textSecondary }]}>
                  {currentPair.ipaA}
                </Text>
              )}
            </View>
            {isAnswered && (
              <TouchableOpacity 
                onPress={(e) => { e.stopPropagation(); speakWord(currentPair.wordA); }} 
                style={styles.smallSpeaker}
              >
                <Ionicons name="volume-medium" size={28} color={(currentPair.wordA === targetWord || selectedWord === currentPair.wordA) ? "#FFF" : Colors.primary} />
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[
              styles.optionButton,
              isAnswered && currentPair.wordB === targetWord && styles.correctOption,
              isAnswered && selectedWord === currentPair.wordB && currentPair.wordB !== targetWord && styles.wrongOption
            ]}
            onPress={() => handleSelect(currentPair.wordB)}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={[
                styles.optionText,
                isAnswered && (currentPair.wordB === targetWord || selectedWord === currentPair.wordB) && { color: '#FFF' }
              ]}>
                {currentPair.wordB}
              </Text>
              {isAnswered && (
                <Text style={[styles.ipaText, (currentPair.wordB === targetWord || selectedWord === currentPair.wordB) ? { color: 'rgba(255,255,255,0.8)' } : { color: Colors.textSecondary }]}>
                  {currentPair.ipaB}
                </Text>
              )}
            </View>
            {isAnswered && (
              <TouchableOpacity 
                onPress={(e) => { e.stopPropagation(); speakWord(currentPair.wordB); }} 
                style={styles.smallSpeaker}
              >
                <Ionicons name="volume-medium" size={28} color={(currentPair.wordB === targetWord || selectedWord === currentPair.wordB) ? "#FFF" : Colors.primary} />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        </View>

        {isAnswered && (
          <View style={{ width: '100%', marginTop: 40 }}>
            <Button title="Câu tiếp theo" onPress={handleNext} variant="primary" />
          </View>
        )}
      </ScrollView>

      {/* Result Modal */}
      <Modal visible={showResult} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Ionicons name="trophy" size={60} color="#FFD700" style={{ marginBottom: 16 }} />
            <Text style={styles.modalTitle}>Hoàn thành!</Text>
            <Text style={styles.modalScore}>Bạn đã trả lời đúng {score}/{pairs.length} câu</Text>
            
            <View style={{ width: '100%', marginTop: 30 }}>
              <Button 
                title="Chơi tiếp" 
                onPress={() => { setShowResult(false); setScore(0); setCurrentIndex(0); fetchMinimalPairs(); }} 
                variant="primary" 
              />
              <Button 
                title="Thoát" 
                onPress={() => { setShowResult(false); navigation.goBack(); }} 
                variant="outline" 
                style={{ marginTop: 12, backgroundColor: '#FFF' }}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E2E8F0',
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F59E0B',
  },
  progressText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  content: {
    flexGrow: 1,
    padding: 20,
    alignItems: 'center',
    paddingBottom: 100, // Avoid navbar
  },
  instruction: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 0,
    marginBottom: 20,
  },
  speakerButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.card,
    marginBottom: 16,
  },
  speakerHint: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 50,
  },
  optionsContainer: {
    width: '100%',
    flexDirection: 'column',
    gap: 16,
  },
  optionButton: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: Radius.card,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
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
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
  },
  ipaText: {
    fontSize: 16,
    marginTop: 8,
  },
  nextButton: {
    marginTop: 40,
    backgroundColor: Colors.primary,
    width: '100%',
    paddingVertical: 16,
    borderRadius: Radius.button,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.standard,
  },
  nextButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
  smallSpeaker: {
    position: 'absolute',
    right: 20,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: Radius.card,
    padding: 30,
    alignItems: 'center',
    ...Shadows.deep,
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: 10,
  },
  modalScore: {
    fontSize: 18,
    color: Colors.textSecondary,
    fontWeight: '600',
  }
});
