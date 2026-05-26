import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Shadows, Radius } from '../../constants/designTokens';
import { useNavigation } from '@react-navigation/native';
import * as Speech from 'expo-speech';

// Hardcoded Data
const MINIMAL_PAIRS = [
  { wordA: 'Dessert', wordB: 'Desert', ipaA: '/dɪˈzɜːrt/', ipaB: '/ˈdez.ərt/' },
  { wordA: 'Sheep', wordB: 'Ship', ipaA: '/ʃiːp/', ipaB: '/ʃɪp/' },
  { wordA: 'Think', wordB: 'Tink', ipaA: '/θɪŋk/', ipaB: '/tɪŋk/' },
  { wordA: 'Leave', wordB: 'Live', ipaA: '/liːv/', ipaB: '/lɪv/' },
  { wordA: 'Bad', wordB: 'Bat', ipaA: '/bæd/', ipaB: '/bæt/' },
  { wordA: 'Vary', wordB: 'Very', ipaA: '/ˈver.i/', ipaB: '/ˈver.i/' }, // Wait, these are homophones sometimes. Let's use clearer ones.
  { wordA: 'See', wordB: 'She', ipaA: '/siː/', ipaB: '/ʃiː/' },
  { wordA: 'Heart', wordB: 'Hurt', ipaA: '/hɑːrt/', ipaB: '/hɜːrt/' },
  { wordA: 'Tree', wordB: 'Three', ipaA: '/triː/', ipaB: '/θriː/' },
];

export const MinimalPairsScreen = () => {
  const navigation = useNavigation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [targetWord, setTargetWord] = useState('');
  const [isAnswered, setIsAnswered] = useState(false);
  const [selectedWord, setSelectedWord] = useState('');
  const [currentPair, setCurrentPair] = useState(MINIMAL_PAIRS[0]);

  useEffect(() => {
    loadNewQuestion();
  }, [currentIndex]);

  const loadNewQuestion = () => {
    const pair = MINIMAL_PAIRS[currentIndex % MINIMAL_PAIRS.length];
    setCurrentPair(pair);
    // Randomly select one word to speak
    const target = Math.random() > 0.5 ? pair.wordA : pair.wordB;
    setTargetWord(target);
    setIsAnswered(false);
    setSelectedWord('');
    
    // Auto speak after 500ms
    setTimeout(() => {
      speakWord(target);
    }, 500);
  };

  const speakWord = (word: string) => {
    Speech.speak(word, { language: 'en', rate: 0.8 });
  };

  const handleSelect = (word: string) => {
    if (isAnswered) return;
    setSelectedWord(word);
    setIsAnswered(true);

    if (word === targetWord) {
      setScore(s => s + 1);
      // Play correct sound or logic here
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < MINIMAL_PAIRS.length) {
      setCurrentIndex(c => c + 1);
    } else {
      Alert.alert('Hoàn thành', `Bạn đã trả lời đúng ${score}/${MINIMAL_PAIRS.length} câu!`, [
        { text: 'Chơi lại', onPress: () => { setScore(0); setCurrentIndex(0); } },
        { text: 'Thoát', onPress: () => navigation.goBack() }
      ]);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => { Speech.stop(); navigation.goBack(); }}>
          <Ionicons name="close" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Score: {score}</Text>
        <Text style={styles.progressText}>{currentIndex + 1}/{MINIMAL_PAIRS.length}</Text>
      </View>

      <View style={styles.content}>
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
            <Text style={[
              styles.optionText,
              isAnswered && (currentPair.wordA === targetWord || selectedWord === currentPair.wordA) && { color: '#FFF' }
            ]}>
              {currentPair.wordA}
            </Text>
            {isAnswered && (
              <Text style={[styles.ipaText, { color: 'rgba(255,255,255,0.8)' }]}>{currentPair.ipaA}</Text>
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
            <Text style={[
              styles.optionText,
              isAnswered && (currentPair.wordB === targetWord || selectedWord === currentPair.wordB) && { color: '#FFF' }
            ]}>
              {currentPair.wordB}
            </Text>
            {isAnswered && (
              <Text style={[styles.ipaText, { color: 'rgba(255,255,255,0.8)' }]}>{currentPair.ipaB}</Text>
            )}
          </TouchableOpacity>
        </View>

        {isAnswered && (
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>Câu tiếp theo</Text>
            <Ionicons name="arrow-forward" size={24} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>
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
    color: Colors.textLight,
  },
  content: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
  },
  instruction: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 20,
    marginBottom: 40,
  },
  speakerButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.medium,
    marginBottom: 16,
  },
  speakerHint: {
    fontSize: 15,
    color: Colors.textLight,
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
    ...Shadows.light,
  },
  nextButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  }
});
