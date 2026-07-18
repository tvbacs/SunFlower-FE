import React, { useState, useRef, useEffect } from 'react';
import {  View, StyleSheet, PanResponder, Animated, TouchableOpacity, Dimensions, Vibration, ScrollView , Platform } from 'react-native';
import { Text } from "../../components/common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { playCorrectSound, playFailSound } from '../../utils/sound';
import { useAudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

const { width } = Dimensions.get('window');

export const FlashcardGameScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const { vocabs, title } = route.params || {};

  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  // Gestures and Animation Config
  const position = useRef(new Animated.ValueXY()).current;
  const flipAnim = useRef(new Animated.Value(0)).current;

  // Deck State
  const [cards, setCards] = useState<any[]>([]);
  const cardsRef = useRef<any[]>([]);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  useEffect(() => {
    if (vocabs && vocabs.length > 0) {
      const shuffled = [...vocabs].sort(() => Math.random() - 0.5);
      setCards(shuffled);
    } else {
      setIsGameOver(true);
    }
  }, [vocabs]);

  const isSwiping = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (event, gesture) => {
        if (isSwiping.current) return;
        position.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (event, gesture) => {
        if (isSwiping.current) return;

        if (gesture.dx < -120) {
          // Swipe Left (Nhớ)
          forceSwipe('left');
        } else if (gesture.dx > 120) {
          // Swipe Right (Quên)
          forceSwipe('right');
        } else {
          // Snap back
          resetPosition();
        }
      }
    })
  ).current;

  useEffect(() => {
    if (!vocabs || vocabs.length === 0) {
      setIsGameOver(true);
    }
  }, []);

  const forceSwipe = (direction: 'left' | 'right') => {
    isSwiping.current = true;
    const x = direction === 'right' ? width + 50 : -width - 50;
    Animated.timing(position, {
      toValue: { x, y: direction === 'right' ? 50 : -50 },
      duration: 250,
      useNativeDriver: false
    }).start(() => onSwipeComplete(direction));
  };

  const onSwipeComplete = (direction: 'left' | 'right') => {
    Vibration.vibrate();
    if (direction === 'left') {
      // Swiped Left = Known
      playCorrectSound();
      setScore(prev => prev + 10);
    } else {
      // Swiped Right = Forgot
      playFailSound();
    }
    
    setTimeout(() => {
      position.setValue({ x: 0, y: 0 });
      setIsFlipped(false);
      flipAnim.setValue(0);
      
      setCurrentIndex(prev => {
        if (prev + 1 >= cardsRef.current.length) {
          setIsGameOver(true);
        }
        return prev + 1;
      });
      isSwiping.current = false;
    }, 150);
  };

  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      friction: 4,
      useNativeDriver: false
    }).start();
  };

  const handleFlip = () => {
    Animated.spring(flipAnim, {
      toValue: isFlipped ? 0 : 180,
      friction: 8,
      tension: 10,
      useNativeDriver: true
    }).start();
    setIsFlipped(!isFlipped);
  };

  const currentCard = cards[currentIndex];

  // Interpolations
  const rotate = position.x.interpolate({
    inputRange: [-width / 2, 0, width / 2],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp'
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [-width / 4, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp'
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [0, width / 4],
    outputRange: [0, 1],
    extrapolate: 'clamp'
  });

  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg']
  });

  const backInterpolate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg']
  });

  if (isGameOver) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
          <View style={styles.resultContainer}>
            <Ionicons name="ribbon" size={120} color="#FFD700" />
            <Text style={styles.resultTitle}>HOÀN THÀNH!</Text>
            <Text style={styles.resultScore}>Bạn đạt {score} Điểm</Text>
            <TouchableOpacity style={[styles.backBtn, { backgroundColor: Colors.primary }]} onPress={() => navigation.goBack()}>
              <Text style={styles.backBtnText}>Về Góc Thử Thách</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={32} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.scoreText}>Điểm: {score}</Text>
        <Text style={styles.progressText}>{currentIndex + 1}/{cards.length}</Text>
      </View>

      <View style={styles.cardContainer}>
        {/* Render Card */}
        {currentCard && (
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              { transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }] },
              styles.cardWrapper
            ]}
          >
            {/* Front Card */}
            <Animated.View style={[styles.card, styles.frontCard, { transform: [{ rotateY: frontInterpolate }] }]}>
              <Animated.View style={[styles.likeLabel, { opacity: likeOpacity }]}>
                <Text style={styles.likeText}>BIẾT RỒI</Text>
              </Animated.View>
              <Animated.View style={[styles.nopeLabel, { opacity: nopeOpacity }]}>
                <Text style={styles.nopeText}>ĐÃ QUÊN</Text>
              </Animated.View>
              
              <Text style={styles.wordTitle}>{(currentCard.target_word || '').split(/[=/]/)[0].trim()}</Text>
              {(currentCard.word_type || currentCard.type) && <Text style={styles.wordType}>({currentCard.word_type || currentCard.type})</Text>}
              {currentCard.pronunciation && <Text style={styles.wordPronunciation}>{currentCard.pronunciation}</Text>}
              
              <TouchableOpacity style={styles.flipBtn} onPress={handleFlip}>
                <Ionicons name="repeat" size={24} color="#FFF" />
                <Text style={styles.flipBtnText}>Lật xem nghĩa</Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Back Card */}
            <Animated.View style={[styles.card, styles.backCard, { transform: [{ rotateY: backInterpolate }] }]}>
              <TouchableOpacity 
                style={styles.speakerBtn} 
                onPress={() => Speech.speak((currentCard.target_word || '').split(/[=/]/)[0].trim(), { language: 'en' })}
              >
                <Ionicons name="volume-high" size={28} color={Colors.primary} />
              </TouchableOpacity>
              
              <Text style={styles.meaningTitle}>{currentCard.native_meaning}</Text>
              
              {currentCard.synonym ? (
                <View style={{ 
                  flexDirection: 'row', 
                  flexWrap: 'wrap', 
                  justifyContent: 'center', 
                  gap: 6, 
                  marginBottom: 15,
                  paddingHorizontal: 20
                }}>
                  {currentCard.synonym.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean).map((s: string, i: number) => (
                    <View key={i} style={{ backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: '#FCD34D' }}>
                      <Text style={{ fontSize: 13, color: '#92400E', fontWeight: '700' }}>≈ {s}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              
              {currentCard.description ? (
                <View style={styles.noteBox}>
                  <Ionicons name="document-text-outline" size={16} color="#6B7280" />
                  <Text style={styles.noteText}>{currentCard.description}</Text>
                </View>
              ) : null}

              {currentCard.example && (
                <View style={styles.exampleBox}>
                  <Text style={styles.exampleText}>"{currentCard.example}"</Text>
                </View>
              )}
              
              <TouchableOpacity style={styles.flipBtnLine} onPress={handleFlip}>
                <Ionicons name="arrow-undo" size={24} color="#FFA000" />
                <Text style={styles.flipBtnLineText}>Quay lại</Text>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  scoreText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFB300',
  },
  progressText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#9CA3AF',
  },
  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrapper: {
    width: width * 0.85,
    height: width * 1.25,
  },
  card: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
    backfaceVisibility: 'hidden',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 10 }, default: { elevation: 8, shadowColor: '#000' } }),
    padding: 20,
  },
  frontCard: {
    backgroundColor: '#FFF',
  },
  backCard: {
    backgroundColor: '#F9FAFB',
  },
  wordTitle: {
    fontSize: 42,
    fontWeight: '900',
    color: '#1F2937',
    textAlign: 'center',
  },
  wordType: {
    fontSize: 20,
    fontWeight: '800',
    color: '#4B5563',
    marginTop: 8,
    fontStyle: 'italic',
  },
  wordPronunciation: {
    fontSize: 20,
    color: '#9CA3AF',
    marginTop: 8,
  },
  meaningTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#10B981',
    textAlign: 'center',
    marginVertical: 20,
  },
  exampleBox: {
    backgroundColor: '#EEF2FF',
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    width: '100%',
  },
  exampleText: {
    fontSize: 16,
    color: '#4F46E5',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 24,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F3F4F6',
    padding: 10,
    borderRadius: 10,
    marginTop: 8,
    width: '100%',
    justifyContent: 'center',
  },
  noteText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  flipBtn: {
    position: 'absolute',
    bottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFA000',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    gap: 8,
  },
  flipBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  flipBtnLine: {
    position: 'absolute',
    bottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#FFA000',
    gap: 8,
  },
  flipBtnLineText: {
    color: '#FFA000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  speakerBtn: {
    position: 'absolute',
    top: 20,
    right: 20,
    padding: 10,
    backgroundColor: '#E0E7FF',
    borderRadius: 20,
  },
  likeLabel: {
    position: 'absolute',
    top: 40,
    right: 40,
    transform: [{ rotate: '15deg' }],
    borderColor: '#10B981',
    borderWidth: 4,
    borderRadius: 8,
    padding: 10,
  },
  likeText: {
    color: '#10B981',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 2,
  },
  nopeLabel: {
    position: 'absolute',
    top: 40,
    left: 40,
    transform: [{ rotate: '-15deg' }],
    borderColor: '#EF4444',
    borderWidth: 4,
    borderRadius: 8,
    padding: 10,
  },
  nopeText: {
    color: '#EF4444',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 2,
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  resultTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1F2937',
    marginTop: 20,
  },
  resultScore: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10B981',
    marginVertical: 15,
  },
  backBtn: {
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 25,
    marginTop: 30,
  },
  backBtnText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  }
});
