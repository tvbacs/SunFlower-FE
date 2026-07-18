import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Dimensions, Vibration, ScrollView, Alert, Platform, Image, ActivityIndicator } from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderButton } from '../../components/common/HeaderButton';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAlert } from '../../contexts/AlertContext';
import { useTheme } from '../../contexts/ThemeContext';
import { playCorrectSound, playFailSound } from '../../utils/sound';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { FadeInView } from '../../components/common/FadeInView';

const { width } = Dimensions.get('window');

// Lấy các cặp từ cho mỗi lượt
const getRoundItems = (vocabs: any[], isReinforcement: boolean) => {
  // Nếu là reinforcement (cuối quiz), lấy hết tất cả các từ. Nếu không, chỉ lấy 5 từ.
  const selected = isReinforcement ? vocabs.sort(() => Math.random() - 0.5) : vocabs.sort(() => Math.random() - 0.5).slice(0, 5);
  
  const leftCards = selected.map(v => ({ id: v._id, text: (v.target_word || '').split(/[=/]/)[0].trim(), type: 'en', pos: v.type }));
  const rightCards = selected.map(v => ({ id: v._id, text: v.native_meaning, type: 'vi' }));
  
  return {
    left: leftCards.sort(() => Math.random() - 0.5),
    right: rightCards.sort(() => Math.random() - 0.5),
  };
};

export const MatchingGameScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { title, vocabs, duration = 60, mode, topicId } = route.params || {};
  const { showAlert } = useAlert();
  const token = useAuthStore(state => state.token);

  const [timeLeft, setTimeLeft] = useState(duration);
  const [score, setScore] = useState(0);
  const [isPlaying, setIsPlaying] = useState(mode === 'reinforcement');
  const [isGameOver, setIsGameOver] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [leftItems, setLeftItems] = useState<any[]>([]);
  const [rightItems, setRightItems] = useState<any[]>([]);
  
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // Initialize early
  useEffect(() => {
    if (vocabs && vocabs.length > 0) {
      startNewRound();
    } else {
      showAlert('Lỗi', 'Không có đủ từ vựng để chơi!', 'error');
      navigation.goBack();
    }
  }, []);

  const startNewRound = () => {
    const { left, right } = getRoundItems(vocabs, mode === 'reinforcement');
    setLeftItems(left);
    setRightItems(right);
    setMatchedIds(new Set());
    setSelectedLeft(null);
    setSelectedRight(null);
  };

  const startGame = () => {
    setIsPlaying(true);
    setIsGameOver(false);
    setScore(0);
    setTimeLeft(duration);
    setPointsEarned(0);
    startNewRound();
  };

  useEffect(() => {
    let timer: any;
    if (isPlaying && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev: number) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isPlaying) {
      handleGameOver();
    }
    return () => clearInterval(timer);
  }, [isPlaying, timeLeft]);

  const handleGameOver = async (finalScore?: number) => {
    setIsPlaying(false);
    
    const scoreToSave = finalScore !== undefined ? finalScore : score;
    
    if (scoreToSave > 0) {
      setIsSubmitting(true);
      try {
        const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/minigame`, { matches_count: scoreToSave }, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 30000
        });
        if (res.data?.success && typeof res.data?.data?.points_earned === 'number') {
          setPointsEarned(res.data.data.points_earned);
        }
      } catch (error: any) {
        console.log('Err save minigame', error);
        Alert.alert('Lỗi lưu điểm', 'Không thể lưu điểm minigame: ' + (error.response?.data?.message || error.message));
      } finally {
        setIsSubmitting(false);
      }
    }

    if (mode === 'reinforcement') {
      navigation.goBack();
    } else {
      setIsGameOver(true);
    }
  };

  const shakeNodes = () => {
    Vibration.vibrate();
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true })
    ]).start();
  };

  const handleSelect = (item: any, side: 'left' | 'right') => {
    if (!isPlaying) return;
    
    let newLeft = selectedLeft;
    let newRight = selectedRight;
    
    if (side === 'left') {
      if (selectedLeft === item.id) newLeft = null;
      else newLeft = item.id;
    } else {
      if (selectedRight === item.id) newRight = null;
      else newRight = item.id;
    }

    setSelectedLeft(newLeft);
    setSelectedRight(newRight);

    if (newLeft && newRight) {
      if (newLeft === newRight) {
        // Match!
        playCorrectSound();
        const newMatched = new Set(matchedIds);
        newMatched.add(newLeft);
        setMatchedIds(newMatched);
        setScore(prev => prev + 1);
        setSelectedLeft(null);
        setSelectedRight(null);
        
        // Nếu đã ghép xong tất cả 5 cặp trong lượt này
        if (newMatched.size === leftItems.length) {
          setTimeout(() => {
            if (mode === 'reinforcement') {
              handleGameOver(score + 1);
            } else {
              startNewRound();
            }
          }, 300); // Đợi xíu cho hiệu ứng biến mất
        }
      } else {
        // Mismatch!
        playFailSound();
        shakeNodes();
        setTimeout(() => {
          setSelectedLeft(null);
          setSelectedRight(null);
        }, 400);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* HEADER */}
      <View style={styles.header}>
        {mode === 'reinforcement' ? (
           <View style={{ width: 40 }} />
        ) : (
           <HeaderButton 
             type="back" 
             onPress={() => navigation.goBack()} 
             style={{ marginRight: 12 }}
           />
        )}
        <Text style={styles.headerTitle}>Matching Game</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 120 }} 
        showsVerticalScrollIndicator={true}
      >
        {!isPlaying && !isGameOver && mode !== 'reinforcement' ? (
          <View style={styles.introContainer}>
            <Ionicons name="game-controller" size={80} color="#FFB800" />
            <Text style={styles.introTitle}>Trò Chơi Nối Từ</Text>
            <Text style={styles.introDesc}>
              Ghép các từ tiếng Anh với nghĩa tiếng Việt tương ứng càng nhanh càng tốt trong {duration} giây!
            </Text>
            <Text style={styles.subjectText}>Chủ đề: {title || 'Ôn tập'}</Text>
            <TouchableOpacity style={styles.startBtn} onPress={startGame}>
              <Text style={styles.startBtnText}>BẮT ĐẦU</Text>
            </TouchableOpacity>
          </View>
        ) : isGameOver ? (
          <View style={styles.resultContainer}>
            <View style={{ alignItems: 'center', width: '100%' }}>
              {/* Mascot Image */}
              <Image 
                source={require('../../../assets/avtcongratulation.png')} 
                style={{ width: 220, height: 220, marginBottom: -25 }} 
                resizeMode="contain" 
              />

              <View style={styles.glassCard}>
                <View style={{
                  backgroundColor: '#FFFBEB',
                  padding: 18,
                  borderRadius: 40,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#FEF3C7'
                }}>
                  <Ionicons name="trophy" size={50} color="#FFD700" />
                </View>

                <Text style={styles.resultTitle}>Hết giờ rồi!</Text>
                <Text style={styles.resultScore}>Bạn đã ghép đúng {score} cặp từ!</Text>

                {isSubmitting ? (
                  <View style={{ marginTop: 24 }}>
                    <ActivityIndicator size="small" color={Colors.primary} />
                  </View>
                ) : (
                  <View style={{ width: '100%', alignItems: 'center', marginTop: 24, gap: 12 }}>
                    <TouchableOpacity 
                      onPress={startGame}
                      style={{
                        backgroundColor: Colors.secondary || '#F59E0B',
                        paddingHorizontal: 36,
                        paddingVertical: 14,
                        borderRadius: 20,
                        borderWidth: 1,
                        borderBottomWidth: 5,
                        borderColor: '#D97706',
                        minWidth: 180,
                        alignItems: 'center'
                      }}
                    >
                      <Text style={{ color: '#1A1A1A', fontWeight: '900', fontSize: 20 }}>
                        {pointsEarned > 0 ? `+${pointsEarned} XP` : 'CHƠI LẠI'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      onPress={() => navigation.goBack()}
                      style={{
                        backgroundColor: '#F1F5F9',
                        paddingHorizontal: 36,
                        paddingVertical: 14,
                        borderRadius: 20,
                        minWidth: 180,
                        alignItems: 'center',
                        marginTop: 4
                      }}
                    >
                      <Text style={{ color: '#475569', fontWeight: '800', fontSize: 16 }}>
                        THOÁT
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.gameBoard}>
            <View style={styles.topBar}>
              <View style={styles.timerBadge}>
                <Ionicons name="time-outline" size={22} color="#FFF" />
                <Text style={styles.timerText}>{timeLeft}s</Text>
              </View>
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreLabel}>Điểm:</Text>
                <Text style={styles.scoreValue}>{score}</Text>
              </View>
            </View>

            <Animated.View style={[styles.cardsContainer, { transform: [{ translateX: shakeAnim }] }]}>
              <View style={styles.column}>
                {leftItems.map((item, index) => {
                  const isMatched = matchedIds.has(item.id);
                  const isSelected = selectedLeft === item.id;
                  
                  if (isMatched) return <View key={item.id} style={styles.cardEmpty} />;
                  
                  return (
                    <FadeInView key={item.id} delay={index * 100}>
                      <TouchableOpacity 
                        style={[styles.card, isSelected && styles.cardSelectedLeft]}
                        onPress={() => handleSelect(item, 'left')}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.cardText, isSelected && styles.cardTextSelected]}>
                          {item.text.split(/[=/]/)[0].trim()}
                        </Text>
                        {item.pos ? (
                          <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 6 }}>
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#3B82F6', textTransform: 'uppercase' }}>
                              {item.pos}
                            </Text>
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    </FadeInView>
                  );
                })}
              </View>
              <View style={styles.column}>
                {rightItems.map((item, index) => {
                  const isMatched = matchedIds.has(item.id);
                  const isSelected = selectedRight === item.id;
                  
                  if (isMatched) return <View key={item.id} style={styles.cardEmpty} />;
                  
                  return (
                    <FadeInView key={item.id} delay={index * 100 + 50}>
                      <TouchableOpacity 
                        style={[styles.card, isSelected && styles.cardSelectedRight]}
                        onPress={() => handleSelect(item, 'right')}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.cardText, isSelected && styles.cardTextSelected]}>{item.text}</Text>
                      </TouchableOpacity>
                    </FadeInView>
                  );
                })}
              </View>
            </Animated.View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC', 
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.05, shadowRadius: 15 }, default: { elevation: 5, shadowColor: '#000' } }),
    zIndex: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: 'NotoSans_900Black',
    color: '#1E293B',
  },

  introContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    marginTop: 40,
  },
  introTitle: {
    fontSize: 32,
    fontFamily: 'NotoSans_900Black',
    color: '#F59E0B',
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  introDesc: {
    fontSize: 17,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 26,
    fontFamily: 'NotoSans_500Medium',
  },
  subjectText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#3B82F6',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 50,
  },
  startBtn: {
    backgroundColor: '#F59E0B',
    paddingVertical: 20,
    paddingHorizontal: 60,
    borderRadius: 35,
    ...Platform.select({ ios: { shadowColor: '#F59E0B', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20 }, default: { elevation: 8, shadowColor: '#F59E0B' } }),
  },
  startBtnText: {
    color: '#FFF',
    fontSize: 22,
    fontFamily: 'NotoSans_900Black',
    letterSpacing: 2,
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 10,
    marginTop: 20,
    width: '100%',
  },
  resultTitle: {
    fontSize: 22,
    fontFamily: 'NotoSans_900Black',
    color: '#1E293B',
    marginTop: 10,
    marginBottom: 6,
    textAlign: 'center',
  },
  resultScore: {
    fontSize: 16,
    fontFamily: 'NotoSans_700Bold',
    color: '#64748B',
    marginBottom: 8,
    textAlign: 'center',
  },
  glassCard: {
    backgroundColor: '#FFF', 
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    padding: 24,
    elevation: 10,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    width: '100%',
  },
  gameBoard: {
    flex: 1,
    padding: 16,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 10,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    ...Platform.select({ ios: { shadowColor: '#EF4444', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 }, default: { elevation: 4, shadowColor: '#EF4444' } }),
  },
  timerText: {
    color: '#FFF',
    fontSize: 20,
    fontFamily: 'NotoSans_900Black',
    marginLeft: 8,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 }, default: { elevation: 3, shadowColor: '#000' } }),
  },
  scoreLabel: {
    fontSize: 15,
    color: '#64748B',
    marginRight: 6,
    fontFamily: 'NotoSans_700Bold',
  },
  scoreValue: {
    fontSize: 22,
    fontFamily: 'NotoSans_900Black',
    color: '#F59E0B',
  },
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flex: 1,
  },
  column: {
    width: '48.5%',
    flexDirection: 'column',
    gap: 12,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.04, shadowRadius: 10 }, default: { elevation: 2, shadowColor: '#000' } }),
    borderWidth: 2,
    borderColor: '#F1F5F9',
    minHeight: 85,
  },
  cardEmpty: {
    height: 85,
  },
  cardSelectedLeft: {
    borderColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.1,
    elevation: 4,
  },
  cardSelectedRight: {
    borderColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
    shadowColor: '#F59E0B',
    shadowOpacity: 0.1,
    elevation: 4,
  },
  cardText: {
    fontSize: 16,
    fontFamily: 'NotoSans_700Bold',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 20,
  },
  cardTextSelected: {
    color: '#1E293B',
  },
});
