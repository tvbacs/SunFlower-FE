import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated, Dimensions, Vibration, ScrollView, Alert } from 'react-native';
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

const { width } = Dimensions.get('window');

// Lấy 5 cặp từ cho mỗi lượt
const getRoundItems = (vocabs: any[]) => {
  const selected = vocabs.sort(() => Math.random() - 0.5).slice(0, 5);
  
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
    const { left, right } = getRoundItems(vocabs);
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
      try {
        await axios.post(`${ENDPOINTS.API_URL}/vocabulary/minigame`, { matches_count: scoreToSave }, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 30000
        });
      } catch (error: any) {
        console.log('Err save minigame', error);
        Alert.alert('Lỗi lưu điểm', 'Không thể lưu điểm minigame: ' + (error.response?.data?.message || error.message));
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
            <Ionicons name="trophy" size={100} color="#FFD700" />
            <Text style={styles.resultTitle}>HẾT GIỜ!</Text>
            <Text style={styles.scoreText}>Điểm của bạn: {score}</Text>
            <View style={styles.resultBtnRow}>
              <TouchableOpacity style={styles.retryBtn} onPress={startGame}>
                <Text style={styles.retryBtnText}>Chơi lại lần nữa</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quitBtn} onPress={() => navigation.goBack()}>
                <Text style={styles.quitBtnText}>Thoát</Text>
              </TouchableOpacity>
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
                {leftItems.map((item) => {
                  const isMatched = matchedIds.has(item.id);
                  const isSelected = selectedLeft === item.id;
                  
                  if (isMatched) return <View key={item.id} style={styles.cardEmpty} />;
                  
                  return (
                    <TouchableOpacity 
                      key={item.id} 
                      style={[styles.card, isSelected && styles.cardSelectedLeft]}
                      onPress={() => handleSelect(item, 'left')}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.cardText, isSelected && styles.cardTextSelected]}>
                        {item.text.split(/[=/]/)[0].trim()}
                      </Text>
                      {item.pos ? (
                        <Text style={[styles.cardText, {fontWeight: '900', color: Colors.primary, marginTop: 4}, isSelected && styles.cardTextSelected]}>
                          ({item.pos})
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={styles.column}>
                {rightItems.map((item) => {
                  const isMatched = matchedIds.has(item.id);
                  const isSelected = selectedRight === item.id;
                  
                  if (isMatched) return <View key={item.id} style={styles.cardEmpty} />;
                  
                  return (
                    <TouchableOpacity 
                      key={item.id} 
                      style={[styles.card, isSelected && styles.cardSelectedRight]}
                      onPress={() => handleSelect(item, 'right')}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.cardText, isSelected && styles.cardTextSelected]}>{item.text}</Text>
                    </TouchableOpacity>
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
    backgroundColor: '#F3F4F6', // Nền xám nhạt hiện đại
  },
  header: {
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },

  introContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  introTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFB800', // Chuyển sang màu Vàng SunFlower
    marginTop: 20,
    marginBottom: 10,
  },
  introDesc: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
  },
  subjectText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 40,
  },
  startBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 18,
    paddingHorizontal: 50,
    borderRadius: 30,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  startBtnText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',

    letterSpacing: 1,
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
    color: '#D32F2F',
    marginTop: 20,
    marginBottom: 10,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 40,
  },
  resultBtnRow: {
    flexDirection: 'row',
    gap: 15,
  },
  retryBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  retryBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },

  quitBtn: {
    backgroundColor: '#E0E0E0',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  quitBtnText: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  gameBoard: {
    flex: 1,
    padding: 20,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E53935',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  timerText: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '800',
    marginLeft: 6,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  scoreLabel: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginRight: 8,
    fontWeight: '600',
  },
  scoreValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.primary,
  },
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flex: 1,
  },
  column: {
    width: '47%',
    flexDirection: 'column',
    justifyContent: 'space-around',
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 10,
    marginVertical: 6,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 2,
    borderColor: 'transparent',
    minHeight: 70,
  },
  cardEmpty: {
    height: 70,
    marginVertical: 6,
  },
  cardSelectedLeft: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '15',
  },
  cardSelectedRight: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '15',
  },
  cardText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  cardTextSelected: {
    color: Colors.primary,
  },
});
