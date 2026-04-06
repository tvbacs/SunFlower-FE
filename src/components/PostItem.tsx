import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Text, TextInput } from "./common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAlert } from '../contexts/AlertContext';
import { playCorrectSound } from '../utils/sound';
import { ENDPOINTS } from '../constants/endpoints';
import { SHOP_ITEMS_MAP } from '../constants/shopItems';
import { useTheme } from '../contexts/ThemeContext';
import { AnimatedFrame } from './common/AnimatedFrame';

// Custom Animated Button for Multiple Choice
const AnimatedOptionBtn = ({ label, isSelected, isCorrect, isError, disabled, onPress }: any) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  };

  // Determine Colors based on state
  let bgColor = '#FFF';
  let borderColor = '#E5E7EB';
  let shadowColor = '#D1D5DB';
  let textColor = '#4B5563';

  if (isCorrect) {
    bgColor = '#10B981';
    borderColor = '#059669';
    shadowColor = '#047857';
    textColor = '#FFF';
  } else if (isError) {
    bgColor = '#EF4444';
    borderColor = '#DC2626';
    shadowColor = '#B91C1C';
    textColor = '#FFF';
  } else if (isSelected) {
    bgColor = '#DBEAFE';
    borderColor = '#3B82F6';
    shadowColor = '#2563EB';
    textColor = '#1D4ED8';
  }

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      disabled={disabled}
      style={{ marginBottom: 12 }}
    >
      <Animated.View style={[styles.optionContainer, { transform: [{ scale }] }]}>
        {/* The 3D Shadow Layer */}
        <View style={[styles.optionShadow, { backgroundColor: shadowColor }]} />
        {/* The Front Button Layer */}
        <View style={[styles.optionFront, { backgroundColor: bgColor, borderColor }]}>
          <Text style={[styles.optionTextPremium, { color: textColor }]}>{label}</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

export const PostItem = ({ item, token, currentUserId, onAnswerSuccess, onOpenOptions, onPressUser }: any) => {
  const { Colors } = useTheme();

  const { showAlert } = useAlert();
  const [answerText, setAnswerText] = useState('');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswering, setIsAnswering] = useState(false);

  const hasAnswered = item.answers?.some((a: any) => a.user_id === currentUserId || a.user_id?._id === currentUserId);
  const myAnswer = item.answers?.find((a: any) => a.user_id === currentUserId || a.user_id?._id === currentUserId);

  const handleAnswerMultiChoice = async (index: number) => {
    if (hasAnswered) return;
    if (!token) return showAlert('Lỗi', 'Vui lòng đăng nhập lại', 'error');
    setIsAnswering(true);
    setSelectedOption(index);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/posts/${item._id}/answer`, {
        answer_text: index.toString(),
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      if (res.data.success) {
        if (res.data.data.is_correct) {
          showAlert('Kết quả', `Chính xác! Bạn được cộng ${res.data.data.points_earned} điểm 🏆`, 'success');
          playCorrectSound();
        } else {
          showAlert('Kết quả', 'Chưa chính xác rồi. Hãy thử lại sau nhé!', 'error');
        }
        onAnswerSuccess(item._id);
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể trả lời', 'error');
    } finally {
      setIsAnswering(false);
    }
  };

  const handleAnswerTranslate = async () => {
    if (hasAnswered || !answerText.trim()) return;
    if (!token) return showAlert('Lỗi', 'Vui lòng đăng nhập lại', 'error');
    setIsAnswering(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/posts/${item._id}/answer`, {
        answer_text: answerText,
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      if (res.data.success) {
        if (res.data.data.is_correct) {
          showAlert('Kết quả', `Chính xác! Bạn được cộng ${res.data.data.points_earned} điểm 🏆`, 'success');
          playCorrectSound();
        } else {
          showAlert('Kết quả', 'Chưa chính xác rồi. Câu dịch của bạn có vẻ chưa sát nghĩa lắm!', 'error');
        }
        onAnswerSuccess(item._id);
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể trả lời', 'error');
    } finally {
      setIsAnswering(false);
    }
  };

  const handleAnswerImageGuess = async () => {
    if (hasAnswered || !answerText.trim()) return;
    if (!token) return showAlert('Lỗi', 'Vui lòng đăng nhập lại', 'error');
    setIsAnswering(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/posts/${item._id}/answer`, {
        answer_text: answerText,
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      if (res.data.success) {
        if (res.data.data.is_correct) {
          showAlert('Kết quả', `Chính xác! Bạn được cộng ${res.data.data.points_earned} điểm 🏆`, 'success');
          playCorrectSound();
        } else {
          showAlert('Kết quả', 'Rất tiếc, đáp án chưa chính xác!', 'error');
        }
        onAnswerSuccess(item._id);
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể trả lời', 'error');
    } finally {
      setIsAnswering(false);
    }
  };

  const date = new Date(item.createdAt);
  const timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')} ${date.getDate()}/${date.getMonth() + 1}`;

  return (
    <View style={styles.postCard}>
      {/* Premium Header */}
      <View style={styles.postHeader}>
        <TouchableOpacity onPress={() => onPressUser && onPressUser(item.user_id?._id)} style={styles.avatarWrapper}>
          <Image 
            source={{ uri: item.user_id?.avatar_url || 'https://i.pravatar.cc/150?img=12' }} 
            style={[
              styles.avatar, 
              item.user_id?.equipped_avatar_frame && SHOP_ITEMS_MAP[item.user_id.equipped_avatar_frame]?.color 
                ? { borderWidth: 3, borderColor: SHOP_ITEMS_MAP[item.user_id.equipped_avatar_frame].color } 
                : null
            ]} 
          />
          {item.user_id?.equipped_avatar_frame && SHOP_ITEMS_MAP[item.user_id.equipped_avatar_frame] && (
            <AnimatedFrame 
              source={SHOP_ITEMS_MAP[item.user_id.equipped_avatar_frame].image} 
              style={styles.frameDecoration} 
              frameId={item.user_id.equipped_avatar_frame}
            />
          )}
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.userInfo} onPress={() => onPressUser && onPressUser(item.user_id?._id)}>
          <View style={styles.nameRow}>
            {item.user_id?.equipped_badge && SHOP_ITEMS_MAP[item.user_id.equipped_badge] && (
              <Image 
                source={SHOP_ITEMS_MAP[item.user_id.equipped_badge].image} 
                style={styles.badgeIcon} 
                resizeMode="contain" 
              />
            )}
            <Text style={styles.username} numberOfLines={1} ellipsizeMode="tail">{item.user_id?.username || 'Người dùng ẩn danh'}</Text>
          </View>
          <Text style={styles.time}>{timeString}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.optionsDotBtn} onPress={() => onOpenOptions(item)}>
          <Ionicons name="ellipsis-vertical" size={20} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      {/* Post Content */}
      <Text style={styles.content}>{item.content}</Text>

      {/* Post Image - hiển thị trước exercise để người dùng nhìn ảnh rồi mới đoán */}
      {item.image_url ? (
        <View style={styles.imageWrapper}>
          <Image source={{ uri: item.image_url }} style={styles.postImagePremium} resizeMode="cover" />
        </View>
      ) : null}

      {/* Premium Interactive Exercise Block */}
      {item.post_type && item.post_type !== 'normal' && item.exercise_data && (
        <View style={styles.exerciseCard}>
          <View style={[styles.exerciseHeader, { backgroundColor: Colors.primary }]}>
            <Ionicons name="game-controller" size={18} color="#000" />
            <Text style={[styles.exerciseTitle, { color: '#000' }]}>
              {item.post_type === 'fill_blank' && 'ĐIỀN TỪ CÒN THIẾU'}
              {item.post_type === 'order_words' && 'SẮP XẾP CÂU'}
              {item.post_type === 'translate' && 'THỬ TÀI DỊCH THUẬT'}
              {item.post_type === 'image_guess' && 'ĐOÁN CHỮ QUA ẢNH'}
            </Text>
          </View>
          
          <View style={styles.exerciseBody}>
            {item.post_type === 'order_words' ? (
              <View style={styles.orderWordsPreview}>
                <View style={styles.chunksWrapper}>
                  {item.exercise_data.words?.map((word: string, idx: number) => (
                    <View key={idx} style={styles.chunkItemPremium}>
                      <Text style={styles.chunkTextBtn}>{word}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : item.post_type === 'image_guess' ? (
                null
            ) : (
              <Text style={styles.exerciseQuestion}>
                {item.post_type === 'fill_blank' ? item.exercise_data.question : item.exercise_data.translation_source}
              </Text>
            )}

            {/* Premium Multi-choice Block */}
            {(item.post_type === 'fill_blank' || item.post_type === 'order_words') && item.exercise_data.options && (
              <View style={styles.optionsContainer}>
                {item.exercise_data.options.map((opt: string, idx: number) => {
                  const isSelected = selectedOption === idx;
                  const isCorrectAns = hasAnswered && idx.toString() === item.exercise_data.correct_order;
                  const isWrongSelected = hasAnswered && myAnswer?.answer_text === idx.toString() && !myAnswer?.is_correct;

                  return (
                    <AnimatedOptionBtn
                      key={idx}
                      label={`${['A', 'B', 'C', 'D'][idx]}. ${opt}`}
                      isSelected={isSelected}
                      isCorrect={isCorrectAns}
                      isError={isWrongSelected}
                      disabled={hasAnswered || isAnswering}
                      onPress={() => handleAnswerMultiChoice(idx)}
                    />
                  );
                })}
              </View>
            )}

            {/* Premium Translation/Input Block */}
            {item.post_type === 'translate' && (
              <View style={styles.translateContainer}>
                <TextInput
                  style={[styles.translateInputPremium, hasAnswered && styles.translateInputDisabled]}
                  placeholder="Nhập câu dịch hoặc đáp án của bạn..."
                  placeholderTextColor="#9CA3AF"
                  value={hasAnswered ? myAnswer?.answer_text : answerText}
                  onChangeText={setAnswerText}
                  editable={!hasAnswered && !isAnswering}
                  multiline
                />
                {!hasAnswered && (
                  <TouchableOpacity 
                    style={[
                      styles.submitBtnPremium,
                      (!hasAnswered && answerText.length > 0) && { borderColor: Colors.primary, borderWidth: 2 }
                    ]} 
                    onPress={handleAnswerTranslate} 
                    disabled={isAnswering}
                  >
                    {isAnswering ? <ActivityIndicator color="#000" size="small" /> : <Text style={styles.submitBtnText}>KIỂM TRA ĐÁP ÁN</Text>}
                  </TouchableOpacity>
                )}
                {hasAnswered && (
                  <View style={[styles.feedbackCard, myAnswer?.is_correct ? styles.feedbackSuccessBg : styles.feedbackErrorBg]}>
                    <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 4}}>
                      <Ionicons name={myAnswer?.is_correct ? "checkmark-circle" : "close-circle"} size={22} color={myAnswer?.is_correct ? '#059669' : '#DC2626'} style={{marginRight: 6}} />
                      <Text style={[styles.feedbackHeading, { color: myAnswer?.is_correct ? '#059669' : '#DC2626' }]}>
                        {myAnswer?.is_correct ? 'Tuyệt vời!' : 'Chưa chính xác!'}
                      </Text>
                    </View>
                    <Text style={styles.correctAnswerLabel}>
                      Đáp án đúng: <Text style={styles.correctAnswerText}>{item.exercise_data?.translation_target}</Text>
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Premium Guess Word Input Block */}
            {item.post_type === 'image_guess' && (
              <View style={styles.translateContainer}>
                <TextInput
                  style={[styles.translateInputPremium, hasAnswered && styles.translateInputDisabled, { minHeight: 55 }]}

                  placeholder="Gõ từ bạn đoán được..."
                  placeholderTextColor="#9CA3AF"
                  value={hasAnswered ? myAnswer?.answer_text : answerText}
                  onChangeText={setAnswerText}
                  editable={!hasAnswered && !isAnswering}
                />
                {!hasAnswered && (
                  <TouchableOpacity 
                    style={[
                      styles.submitBtnPremium, 
                      (!hasAnswered && answerText.length > 0) && { borderColor: Colors.primary, borderWidth: 2 }
                    ]} 
                    onPress={handleAnswerImageGuess} 
                    disabled={isAnswering}
                  >
                    {isAnswering ? <ActivityIndicator color="#000" size="small" /> : <Text style={styles.submitBtnText}>ĐOÁN TỪ NÀY!</Text>}
                  </TouchableOpacity>
                )}
                {hasAnswered && (
                  <View style={[styles.feedbackCard, myAnswer?.is_correct ? styles.feedbackSuccessBg : styles.feedbackErrorBg]}>
                    <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 4}}>
                      <Ionicons name={myAnswer?.is_correct ? "checkmark-circle" : "close-circle"} size={22} color={myAnswer?.is_correct ? '#059669' : '#DC2626'} style={{marginRight: 6}} />
                      <Text style={[styles.feedbackHeading, { color: myAnswer?.is_correct ? '#059669' : '#DC2626' }]}>
                        {myAnswer?.is_correct ? 'Chính Xoác!' : 'Trật lất rồi!'}
                      </Text>
                    </View>
                    <Text style={styles.correctAnswerLabel}>
                      Kết quả: <Text style={styles.correctAnswerText}>{item.exercise_data?.image_answer}</Text>
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  postCard: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 0,
    marginHorizontal: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 18,
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
  },
  frameDecoration: {
    width: 22,
    height: 22,
    position: 'absolute',
    bottom: -2,
    right: -2,
    zIndex: 10,
    borderRadius: 11,
    backgroundColor: '#FFF',
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  badgeIcon: {
    width: 16,
    height: 16,
    marginRight: 6,
  },
  username: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    flexShrink: 1,
  },
  time: {
    fontSize: 13,
    color: '#9CA3AF',
    fontWeight: '500',
  },
  premiumStreakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED', // Orange tiny tint
    borderWidth: 1,
    borderColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
  },
  streakIconCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F97316',
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakTextPremium: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F97316',
    marginLeft: 6,
  },
  optionsDotBtn: {
    marginLeft: 12,
    padding: 6,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
  },
  content: {
    fontSize: 15,
    lineHeight: 24,
    color: '#374151',
    marginBottom: 16,
    paddingHorizontal: 18,
  },
  imageWrapper: {
    overflow: 'hidden',
    marginTop: 8,
  },
  postImagePremium: {
    width: '100%',
    height: 300,
  },
  // Exercise Section Premium
  exerciseCard: {
    backgroundColor: '#FFF',
    borderTopWidth: 0,
    borderBottomWidth: 0, // Removed thick border as requested
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 0,
  },
  exerciseHeader: {
    backgroundColor: '#EEF2FF',
    paddingVertical: 10,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 0,
  },
  exerciseTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#4F46E5',
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  exerciseBody: {
    padding: 18,
  },
  exerciseQuestion: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 10,
    lineHeight: 26,
    textAlign: 'left',
  },
  orderWordsPreview: {
    marginBottom: 20,
  },
  chunksWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center'
  },
  chunkItemPremium: {
    backgroundColor: '#FFF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  chunkTextBtn: {
    fontSize: 15,
    color: '#334155',
    fontWeight: '700',
  },
  optionsContainer: {
    marginTop: 5,
  },
  // Animated Option Btn styles
  optionContainer: {
    width: '100%',
    height: 58,
  },
  optionShadow: {
    position: 'absolute',
    top: 2,
    left: 0,
    right: 0,
    bottom: -2,
    borderRadius: 16,
  },
  optionFront: {
    borderRadius: 16,
    height: '100%',
    borderWidth: 2,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  optionTextPremium: {
    fontSize: 16,
    fontWeight: '700',
  },
  // Translate Inputs
  translateContainer: {
    marginTop: 2,
  },
  translateInputPremium: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 14,
    fontSize: 14,
    fontWeight: '400',
    color: '#1E293B',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    minHeight: 100,

    textAlignVertical: 'top',
  },
  translateInputDisabled: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    color: '#64748B',
  },
  submitBtnPremium: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  submitBtnText: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  feedbackCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  feedbackSuccessBg: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  feedbackErrorBg: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  feedbackHeading: {
    fontSize: 17,
    fontWeight: '900',
  },
  correctAnswerLabel: {
    fontSize: 14,
    color: '#475569',
    marginTop: 4,
  },
  correctAnswerText: {
    fontWeight: '800',
    color: '#1E293B',
    fontSize: 15,
  },
});
