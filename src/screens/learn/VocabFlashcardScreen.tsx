import React, { useState, useRef, useEffect } from 'react';
import {  View, StyleSheet, PanResponder, Animated, TouchableOpacity, Dimensions, Vibration, ScrollView, ActivityIndicator, Alert , Platform } from 'react-native';
import { Text } from "../../components/common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';
import { playCorrectSound, playFailSound, playApplauseSound } from '../../utils/sound';
import * as Speech from 'expo-speech';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { HeaderButton } from '../../components/common/HeaderButton';

const { width } = Dimensions.get('window');

export const VocabFlashcardScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const token = useAuthStore(state => state.token);
  const { vocabs, title, topicId } = route.params || {};

  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);

  // Tracks results for session submission
  const [results, setResults] = useState<{ vocab_id: string, is_correct_overall: boolean }[]>([]);

  // Gestures and Animation Config
  const position = useRef(new Animated.ValueXY()).current;
  const flipAnim = useRef(new Animated.Value(0)).current;

  // Deck State & Refs
  const [cards, setCards] = useState<any[]>([]);
  const cardsRef = useRef<any[]>([]);
  const currentIndexRef = useRef(0);
  const resultsRef = useRef<{ vocab_id: string, is_correct_overall: boolean }[]>([]);

  useEffect(() => {
    cardsRef.current = cards;
  }, [cards]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    if (vocabs && vocabs.length > 0) {
      // Shuffle only if not already initialized
      if (cards.length === 0) {
        const shuffled = [...vocabs].sort(() => Math.random() - 0.5);
        setCards(shuffled);
      }
    } else {
      navigation.goBack();
    }
  }, [vocabs]);

  const isSwiping = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (event, gesture) => {
        if (isSwiping.current || isFinished) return;
        position.setValue({ x: gesture.dx, y: gesture.dy });
      },
      onPanResponderRelease: (event, gesture) => {
        if (isSwiping.current || isFinished) return;

        if (gesture.dx < -110) {
          // Swipe Left (Nhớ)
          forceSwipe('left');
        } else if (gesture.dx > 110) {
          // Swipe Right (Quên)
          forceSwipe('right');
        } else {
          // Snap back
          resetPosition();
        }
      }
    })
  ).current;

  const forceSwipe = (direction: 'left' | 'right') => {
    isSwiping.current = true;
    const x = direction === 'right' ? width + 50 : -width - 50;
    Animated.timing(position, {
      toValue: { x, y: direction === 'right' ? 30 : -30 },
      duration: 250,
      useNativeDriver: false
    }).start(() => onSwipeComplete(direction));
  };

  const onSwipeComplete = (direction: 'left' | 'right') => {
    if (isFinished) return;
    Vibration.vibrate(10);

    const currentIdx = currentIndexRef.current;
    const currentCards = cardsRef.current;
    const card = currentCards[currentIdx];

    if (!card) {
      console.warn('No card found at index:', currentIdx);
      return;
    }
    
    // Save result
    const isKnown = direction === 'left';
    const newResult = { vocab_id: card._id, is_correct_overall: isKnown };
    resultsRef.current.push(newResult);
    setResults(prev => [...prev, newResult]);

    if (isKnown) {
      playCorrectSound();
      setScore(prev => prev + 1);
    } else {
      playFailSound();
    }
    
    setTimeout(() => {
      position.setValue({ x: 0, y: 0 });
      setIsFlipped(false);
      flipAnim.setValue(0);
      
      const nextIdx = currentIdx + 1;
      if (nextIdx >= currentCards.length) {
        handleFinishSession();
      } else {
        setCurrentIndex(nextIdx);
        isSwiping.current = false;
      }
    }, 100);
  };

  const handleFinishSession = async () => {
    setIsFinished(true);
    setIsSubmitting(true);
    
    const finalResults = resultsRef.current;
    
    try {
        const totalCorrect = finalResults.filter(r => r.is_correct_overall).length;
        const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/session/submit`, {
            topic_id: topicId,
            mode: 'flashcard',
            words: finalResults,
            total_correct: totalCorrect
        }, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 60000
        });

        if (res.data?.success) {
            setPointsEarned(res.data.data.points_earned || 0);
        }
        playApplauseSound();
    } catch (error: any) {
        console.error('Session submission failed:', error);
        Alert.alert('Lỗi lưu kết quả', 'Không thể lưu kết quả học. Lỗi: ' + (error.response?.data?.message || error.message));
    } finally {
        setIsSubmitting(false);
    }
  };

  // Re-syncing finalResults to handle the async state update delay
  useEffect(() => {
    if (isFinished && results.length === cards.length && isSubmitting) {
        // Results are ready
    }
  }, [results, isFinished]);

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

  if (isFinished) {
    return (
      <View style={[styles.container, { backgroundColor: Colors.primary }]}>
        <View style={styles.resultContainer}>
          {isSubmitting ? (
            <View style={{ alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#FFF" />
              <Text style={[styles.resultTitle, { marginTop: 20 }]}>Đang lưu tiến độ...</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center', width: '100%' }}>
              <View style={styles.glassCard}>
                <View style={styles.trophyIcon}>
                  <Ionicons name="trophy" size={80} color="#FFD700" />
                </View>
                
                <Text style={styles.resultTitle}>Hoàn thành!</Text>
                <Text style={styles.resultScore}>Bạn thuộc {score}/{cards.length} từ</Text>
                
                {pointsEarned > 0 && (
                  <View style={styles.pointsBadge}>
                    <Text style={styles.pointsText}>+{pointsEarned} XP</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity 
                style={styles.doneBtn} 
                onPress={() => {
                    navigation.popToTop();
                    navigation.navigate('Main', { screen: 'Home' });
                }}
              >
                <Text style={[styles.doneBtnText, { color: Colors.primary }]}>Xong</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HeaderButton type="close" onPress={() => navigation.goBack()} />
        <View style={styles.progressHeader}>
            <Text style={styles.scoreText}>Đúng: {score}</Text>
            <View style={styles.progressTrack}>
                 <View style={[styles.progressFill, { width: `${((currentIndex) / cards.length) * 100}%` }]} />
            </View>
            <Text style={styles.progressText}>{currentIndex + 1}/{cards.length}</Text>
        </View>
      </View>

      <View style={styles.cardContainer}>
        {/* Render Card */}
        {cards[currentIndex] && (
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
              
              <Text style={styles.wordTitle}>{cards[currentIndex].target_word.split(/[=/]/)[0].trim()}</Text>
              {cards[currentIndex].type && <Text style={styles.wordType}>({cards[currentIndex].type})</Text>}
              {cards[currentIndex].pronunciation && <Text style={styles.wordPronunciation}>{cards[currentIndex].pronunciation}</Text>}
              
              <TouchableOpacity style={styles.flipBtn} onPress={handleFlip}>
                <Ionicons name="repeat" size={24} color="#FFF" />
                <Text style={styles.flipBtnText}>Lật xem nghĩa</Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Back Card */}
            <Animated.View style={[styles.card, styles.backCard, { transform: [{ rotateY: backInterpolate }] }]}>
              <TouchableOpacity 
                style={styles.speakerBtn} 
                onPress={() => Speech.speak(cards[currentIndex].target_word.split(/[=/]/)[0].trim(), { language: 'en' })}
              >
                <Ionicons name="volume-high" size={28} color={Colors.primary} />
              </TouchableOpacity>
              
              <Text style={styles.meaningTitle}>{cards[currentIndex].native_meaning}</Text>
              
              {cards[currentIndex].synonym ? (
                <View style={styles.synonymRow}>
                  {cards[currentIndex].synonym.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean).map((s: string, i: number) => (
                    <View key={i} style={styles.synonymChip}>
                      <Text style={styles.synonymChipText}>≈ {s}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              
              {cards[currentIndex].example_target && (
                <View style={styles.exampleBox}>
                  <Text style={styles.exampleText}>"{cards[currentIndex].example_target}"</Text>
                  {cards[currentIndex].example_native ? <Text style={styles.exampleNative}>({cards[currentIndex].example_native})</Text> : null}
                </View>
              )}
              
              <TouchableOpacity style={styles.flipBtnLine} onPress={handleFlip}>
                <Ionicons name="arrow-undo" size={24} color="#F43F5E" />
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
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 15
  },
  progressHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  progressTrack: {
    flex: 1,
    height: 10,
    backgroundColor: '#E9ECEF',
    borderRadius: 5,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#F43F5E',
    borderRadius: 5
  },
  scoreText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#10B981',
  },
  progressText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#9CA3AF',
    minWidth: 40
  },
  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40
  },
  cardWrapper: {
    width: width * 0.88,
    height: width * 1.35,
  },
  card: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
    backfaceVisibility: 'hidden',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.15, shadowRadius: 20 }, default: { elevation: 10, shadowColor: '#000' } }),
    padding: 24,
  },
  frontCard: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#F1F5F9'
  },
  backCard: {
    backgroundColor: '#FDF2F2',
    borderWidth: 1,
    borderColor: '#FECDD3'
  },
  wordTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#1F2937',
    textAlign: 'center',
  },
  wordType: {
    fontSize: 18,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 8,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10
  },
  wordPronunciation: {
    fontSize: 20,
    color: '#94A3B8',
    marginTop: 10,
    fontWeight: '500'
  },
  meaningTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#E11D48',
    textAlign: 'center',
    marginVertical: 20,
  },
  synonymRow: {
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'center', 
    gap: 8, 
    marginBottom: 20,
    paddingHorizontal: 10
  },
  synonymChip: {
    backgroundColor: '#FFE4E6', 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 14, 
    borderWidth: 1, 
    borderColor: '#FDA4AF'
  },
  synonymChipText: {
    fontSize: 14, 
    color: '#9F1239', 
    fontWeight: '700'
  },
  exampleBox: {
    backgroundColor: '#FFF',
    padding: 18,
    borderRadius: 18,
    marginBottom: 10,
    width: '100%',
    borderWidth: 1,
    borderColor: '#FECDD3',
    ...Platform.select({ ios: { shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5 }, default: { elevation: 2
  }, shadowColor: '#F43F5E' } }),
  exampleText: {
    fontSize: 17,
    color: '#334155',
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '500'
  },
  exampleNative: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 6
  },
  flipBtn: {
    position: 'absolute',
    bottom: 40,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F43F5E',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 30,
    gap: 10,
    ...Platform.select({ ios: { shadowColor: '#F43F5E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }, default: { elevation: 6
  }, shadowColor: '#F43F5E' } }),
  flipBtnText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
  flipBtnLine: {
    position: 'absolute',
    bottom: 40,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#F43F5E',
    gap: 10,
  },
  flipBtnLineText: {
    color: '#F43F5E',
    fontSize: 17,
    fontWeight: 'bold',
  },
  speakerBtn: {
    position: 'absolute',
    top: 24,
    right: 24,
    padding: 12,
    backgroundColor: '#FFE4E6',
    borderRadius: 22,
  },
  likeLabel: {
    position: 'absolute',
    top: 50,
    right: 30,
    transform: [{ rotate: '15deg' }],
    borderColor: '#10B981',
    borderWidth: 5,
    borderRadius: 12,
    padding: 12,
    zIndex: 10
  },
  likeText: {
    color: '#10B981',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 2,
  },
  nopeLabel: {
    position: 'absolute',
    top: 50,
    left: 30,
    transform: [{ rotate: '-15deg' }],
    borderColor: '#EF4444',
    borderWidth: 5,
    borderRadius: 12,
    padding: 12,
    zIndex: 10
  },
  nopeText: {
    color: '#EF4444',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 2,
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  trophyIcon: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)', 
    padding: 20, 
    borderRadius: 50, 
    marginBottom: 20 
  },
  resultTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFF',
    marginBottom: 8
  },
  resultScore: {
    fontSize: 22,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 20
  },
  pointsBadge: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)', 
    paddingHorizontal: 28, 
    paddingVertical: 14, 
    borderRadius: 24, 
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)'
  },
  pointsText: {
    color: '#4ADE80', 
    fontWeight: '900', 
    fontSize: 22 
  },
  doneBtn: {
    backgroundColor: '#FFF', 
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 28,
    marginTop: 40,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10 }, default: { elevation: 8
  }, shadowColor: '#000' } }),
  doneBtnText: {
    fontSize: 18,
    fontWeight: '900',
  }
});
