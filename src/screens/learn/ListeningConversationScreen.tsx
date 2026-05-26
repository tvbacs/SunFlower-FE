import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Shadows, Radius } from '../../constants/designTokens';
import { useNavigation } from '@react-navigation/native';
import * as Speech from 'expo-speech';

// Hardcoded Data
const CONVERSATIONS = [
  {
    id: 1,
    dialogue: "A: Hi, I'd like to book a table for two for tomorrow evening.\nB: Certainly. What time would you like to arrive?\nA: Around 7 PM if possible.",
    question: "What is the main topic of this conversation?",
    options: [
      "Buying a new table",
      "Making a restaurant reservation",
      "Asking for the time",
      "Canceling an appointment"
    ],
    correctIndex: 1,
    explanation: "Người đàn ông gọi điện để 'book a table' (đặt bàn) vào tối mai lúc 7 giờ."
  },
  {
    id: 2,
    dialogue: "A: Did you see the memo about the new software update?\nB: Yes, but I haven't installed it yet. Is it mandatory?\nA: Yes, IT says we all need to do it by Friday.",
    question: "What are the speakers mainly discussing?",
    options: [
      "A software update",
      "A new computer",
      "A Friday party",
      "Meeting with IT"
    ],
    correctIndex: 0,
    explanation: "Họ đang nói về 'new software update' mà phòng IT yêu cầu cài đặt trước thứ Sáu."
  }
];

export const ListeningConversationScreen = () => {
  const navigation = useNavigation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnswered, setIsAnswered] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const currentConv = CONVERSATIONS[currentIndex];

  const playConversation = () => {
    if (isPlaying) {
      Speech.stop();
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    // Remove A: and B: for smoother TTS, but add slight pauses
    const textToSpeak = currentConv.dialogue.replace(/A: /g, '').replace(/B: /g, '');
    
    Speech.speak(textToSpeak, { 
      language: 'en', 
      rate: 0.85,
      pitch: 1.0,
      onDone: () => setIsPlaying(false),
      onStopped: () => setIsPlaying(false),
      onError: () => setIsPlaying(false)
    });
  };

  const handleSelect = (index: number) => {
    if (isAnswered) return;
    setSelectedIndex(index);
    setIsAnswered(true);
  };

  const handleNext = () => {
    if (currentIndex + 1 < CONVERSATIONS.length) {
      setCurrentIndex(c => c + 1);
      setIsAnswered(false);
      setSelectedIndex(null);
      setIsPlaying(false);
      Speech.stop();
    } else {
      Alert.alert('Hoàn thành', 'Bạn đã hoàn thành các bài nghe hội thoại!', [
        { text: 'Xong', onPress: () => navigation.goBack() }
      ]);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => { Speech.stop(); navigation.goBack(); }}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nghe Hội Thoại</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        
        <View style={styles.audioPlayer}>
          <TouchableOpacity style={styles.playButton} onPress={playConversation}>
            <Ionicons name={isPlaying ? "stop" : "play"} size={40} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.playHint}>
            {isPlaying ? "Đang phát..." : "Bấm để nghe đoạn hội thoại"}
          </Text>
        </View>

        <Text style={styles.questionText}>{currentConv.question}</Text>

        <View style={styles.optionsContainer}>
          {currentConv.options.map((opt, idx) => {
            let btnStyle = [styles.optionButton];
            let textStyle = [styles.optionText];
            
            if (isAnswered) {
              if (idx === currentConv.correctIndex) {
                btnStyle.push(styles.correctOption);
                textStyle.push({ color: '#FFF' });
              } else if (idx === selectedIndex) {
                btnStyle.push(styles.wrongOption);
                textStyle.push({ color: '#FFF' });
              }
            }

            return (
              <TouchableOpacity 
                key={idx}
                style={btnStyle}
                onPress={() => handleSelect(idx)}
                activeOpacity={0.8}
              >
                <Text style={textStyle}>{opt}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {isAnswered && (
          <View style={styles.explanationBox}>
            <Text style={styles.explanationTitle}>Giải thích:</Text>
            <Text style={styles.explanationText}>{currentConv.explanation}</Text>
            
            <Text style={[styles.explanationTitle, { marginTop: 16 }]}>Transcript:</Text>
            <Text style={styles.transcriptText}>{currentConv.dialogue}</Text>
          </View>
        )}

      </ScrollView>

      {isAnswered && (
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>Câu tiếp theo</Text>
            <Ionicons name="arrow-forward" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
      )}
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
    ...Shadows.light,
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
  content: {
    padding: 20,
    paddingBottom: 100,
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
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    ...Shadows.medium,
  },
  playHint: {
    fontSize: 16,
    color: Colors.textLight,
    fontWeight: '600',
  },
  questionText: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 20,
  },
  optionsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  optionButton: {
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: Radius.button,
    padding: 16,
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
  explanationBox: {
    backgroundColor: '#F1F5F9',
    padding: 20,
    borderRadius: Radius.card,
  },
  explanationTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
  },
  explanationText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  transcriptText: {
    fontSize: 15,
    color: Colors.textLight,
    fontStyle: 'italic',
    lineHeight: 24,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFF',
    padding: 20,
    ...Shadows.medium,
  },
  nextButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: Radius.button,
  },
  nextButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  }
});
