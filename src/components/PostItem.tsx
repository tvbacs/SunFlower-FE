import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAlert } from '../contexts/AlertContext';
import { playCorrectSound } from '../utils/sound';
import { ENDPOINTS } from '../constants/endpoints';
import { SHOP_ITEMS_MAP } from '../constants/shopItems';
import { useTheme } from '../contexts/ThemeContext';

export const PostItem = ({ item, token, currentUserId, onAnswerSuccess, onOpenOptions, onPressUser }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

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
      {/* Header bài viết */}
      <View style={styles.postHeader}>
        <TouchableOpacity onPress={() => onPressUser && onPressUser(item.user_id?._id)} style={{ position: 'relative' }}>
          <Image source={{ uri: item.user_id?.avatar_url || 'https://i.pravatar.cc/150?img=12' }} style={styles.avatar} />
          {item.user_id?.equipped_avatar_frame && SHOP_ITEMS_MAP[item.user_id.equipped_avatar_frame] && (
            <Image 
              source={SHOP_ITEMS_MAP[item.user_id.equipped_avatar_frame].image} 
              style={{ width: 56, height: 56, position: 'absolute', top: -6, left: -6, zIndex: 10 }} 
              resizeMode="contain"
            />
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.userInfo} onPress={() => onPressUser && onPressUser(item.user_id?._id)}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {item.user_id?.equipped_badge && SHOP_ITEMS_MAP[item.user_id.equipped_badge] && (
              <Image 
                source={SHOP_ITEMS_MAP[item.user_id.equipped_badge].image} 
                style={{ width: 16, height: 16, marginRight: 4 }} 
                resizeMode="contain" 
              />
            )}
            <Text style={styles.username}>{item.user_id?.username || 'Người dùng ẩn danh'}</Text>
          </View>
          <Text style={styles.time}>{timeString}</Text>
        </TouchableOpacity>

        {(item.user_id?.streak_days > 0) ? (
          <View style={styles.streakContainer}>
            <Ionicons name="flame" size={18} color="#FF9800" />
            <Text style={styles.streakText}>{item.user_id.streak_days}</Text>
          </View>
        ) : null}

        <TouchableOpacity style={{ marginLeft: 12, padding: 4 }} onPress={() => onOpenOptions(item)}>
          <Ionicons name="ellipsis-horizontal" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Nội dung */}
      <Text style={styles.content}>{item.content}</Text>

      {/* INTERACTIVE EXERCISE BLOCK */}
      {item.post_type && item.post_type !== 'normal' && item.exercise_data && (
        <View style={styles.exerciseBlock}>
          <Text style={styles.exerciseTitle}>
            {item.post_type === 'fill_blank' && 'Chọn từ điền vào chỗ trống'}
            {item.post_type === 'order_words' && 'Sắp xếp các cụm từ sau'}
            {item.post_type === 'translate' && 'Dịch câu sau'}
            {item.post_type === 'image_guess' && 'Đoán chữ qua hình ảnh'}
          </Text>
          
          {item.post_type === 'order_words' ? (
            <View style={styles.orderWordsPreview}>
              <View style={styles.chunksWrapper}>
                {item.exercise_data.words?.map((word: string, idx: number) => (
                  <View key={idx} style={styles.chunkItem}>
                    <Text style={styles.chunkNum}>{idx + 1}</Text>
                    <Text style={styles.chunkText}>{word}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : item.post_type === 'image_guess' ? (
             <Text style={styles.exerciseQuestion}>Dựa vào bức ảnh bên dưới, hãy đoán xem đây là chữ/từ gì nhé!</Text>
          ) : (
            <Text style={styles.exerciseQuestion}>
              {item.post_type === 'fill_blank' ? item.exercise_data.question : item.exercise_data.translation_source}
            </Text>
          )}

          {/* Dành cho dạng Điền chữ & Sắp xếp */}
          {(item.post_type === 'fill_blank' || item.post_type === 'order_words') && item.exercise_data.options && (
            <View style={styles.optionsContainer}>
              {item.exercise_data.options.map((opt: string, idx: number) => {
                const isSelected = selectedOption === idx;
                const isCorrectAns = hasAnswered && idx.toString() === item.exercise_data.correct_order;
                const isWrongSelected = hasAnswered && myAnswer?.answer_text === idx.toString() && !myAnswer?.is_correct;

                return (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.7}
                    disabled={hasAnswered || isAnswering}
                    style={[
                      styles.optionBtn,
                      isSelected && styles.optionSelected,
                      isCorrectAns && styles.optionCorrect,
                      isWrongSelected && styles.optionError
                    ]}
                    onPress={() => handleAnswerMultiChoice(idx)}
                  >
                    <Text style={[
                      styles.optionText, 
                      (isSelected || isCorrectAns || isWrongSelected) && styles.optionTextWhite
                    ]}>
                      {['A', 'B', 'C', 'D'][idx]}. {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Dành cho dạng Dịch câu */}
          {item.post_type === 'translate' && (
            <View style={styles.translateContainer}>
              <TextInput
                style={[styles.translateInput, hasAnswered && styles.translateInputDisabled]}
                placeholder="Nhập câu dịch của bạn..."
                placeholderTextColor="#999"
                value={hasAnswered ? myAnswer?.answer_text : answerText}
                onChangeText={setAnswerText}
                editable={!hasAnswered && !isAnswering}
                multiline
              />
              {!hasAnswered && (
                <TouchableOpacity style={styles.submitBtn} onPress={handleAnswerTranslate} disabled={isAnswering}>
                  {isAnswering ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.submitBtnText}>Gửi đáp án</Text>}
                </TouchableOpacity>
              )}
              {hasAnswered && (
                <View style={styles.feedbackContainer}>
                  <Text style={[styles.feedbackText, myAnswer?.is_correct ? styles.textSuccess : styles.textDanger]}>
                    {myAnswer?.is_correct ? '✅ Đã trả lời đúng!' : '❌ Trả lời chưa chính xác'}
                  </Text>
                  <Text style={styles.correctAnswerLabel}>
                    Đáp án chuẩn: <Text style={styles.correctAnswerText}>{item.exercise_data?.translation_target}</Text>
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Dành cho dạng Đoán Hình */}
          {item.post_type === 'image_guess' && (
            <View style={styles.translateContainer}>
              <TextInput
                style={[styles.translateInput, hasAnswered && styles.translateInputDisabled, { minHeight: 50 }]}
                placeholder="Nhập đáp án của bạn..."
                placeholderTextColor="#999"
                value={hasAnswered ? myAnswer?.answer_text : answerText}
                onChangeText={setAnswerText}
                editable={!hasAnswered && !isAnswering}
              />
              {!hasAnswered && (
                <TouchableOpacity style={styles.submitBtn} onPress={handleAnswerImageGuess} disabled={isAnswering}>
                  {isAnswering ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.submitBtnText}>Gửi đáp án</Text>}
                </TouchableOpacity>
              )}
              {hasAnswered && (
                <View style={styles.feedbackContainer}>
                  <Text style={[styles.feedbackText, myAnswer?.is_correct ? styles.textSuccess : styles.textDanger]}>
                    {myAnswer?.is_correct ? '✅ Chính xác!' : '❌ Sai rồi!'}
                  </Text>
                  <Text style={styles.correctAnswerLabel}>
                    Đáp án đúng: <Text style={styles.correctAnswerText}>{item.exercise_data?.image_answer}</Text>
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
      )}

      {/* Ảnh bài viết */}
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.postImage} resizeMode="cover" />
      ) : null}

    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  postCard: {
    backgroundColor: Colors.white,
    padding: 16,
    paddingBottom: 20,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  time: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  streakContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FF9800',
    marginLeft: 4,
  },
  content: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.text,
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 280,
    borderRadius: 12,
    marginTop: 8,
  },
  exerciseBlock: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  exerciseTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  exerciseQuestion: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
    lineHeight: 24,
  },
  orderWordsPreview: {
    marginBottom: 16,
  },
  chunksWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chunkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  chunkNum: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    marginRight: 6,
  },
  chunkText: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
  },
  optionsContainer: {
    gap: 10,
  },
  optionBtn: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  optionText: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
  },
  optionSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#E3F2FD',
  },
  optionCorrect: {
    borderColor: '#4CAF50',
    backgroundColor: '#4CAF50',
  },
  optionError: {
    borderColor: '#F44336',
    backgroundColor: '#F44336',
  },
  optionTextWhite: {
    color: Colors.white,
  },
  translateContainer: {
    marginTop: 4,
  },
  translateInput: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  translateInputDisabled: {
    backgroundColor: '#F5F5F5',
    color: '#666',
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitBtnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  feedbackContainer: {
    marginTop: 8,
  },
  feedbackText: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  textSuccess: {
    color: '#4CAF50',
  },
  textDanger: {
    color: '#F44336',
  },
  correctAnswerLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  correctAnswerText: {
    fontWeight: '700',
    color: Colors.text,
  },
});
