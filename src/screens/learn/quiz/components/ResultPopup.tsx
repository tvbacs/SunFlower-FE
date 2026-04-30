import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, Modal, Platform, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { useVocabEditStore } from '../../../../store/vocabEditStore';
import { Ionicons } from '@expo/vector-icons';
import { speak } from '../../../../utils/speech';
import axios from 'axios';
import { ENDPOINTS } from '../../../../constants/endpoints';
import { useAuthStore } from '../../../../store/authStore';
import { scheduleWordReviewNotification } from '../../../../utils/notifications';

interface ResultPopupProps {
  visible: boolean;
  isLastAnswerCorrect: boolean;
  isSkipped: boolean;
  currentQ: any;
  lastUserAnswerText?: string;
  expectedAnswerText?: string;
  wrongCount: number;
  handleNextQuestion: () => void;
  onDismiss: () => void;
  styles: any;
  navigation: any;
}

export const ResultPopup: React.FC<ResultPopupProps> = ({
  visible,
  isLastAnswerCorrect,
  isSkipped,
  currentQ,
  lastUserAnswerText,
  expectedAnswerText,
  wrongCount,
  handleNextQuestion,
  onDismiss,
  styles,
  navigation,
}) => {
  const [showDescription, setShowDescription] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const flaggedVocabs = useVocabEditStore((state: any) => state.flaggedVocabs);
  const addFlaggedVocab = useVocabEditStore((state: any) => state.addFlaggedVocab);
  const removeFlaggedVocab = useVocabEditStore((state: any) => state.removeFlaggedVocab);
  const user = useAuthStore((state: any) => state.user) as any;
  const currentUserId = user?._id;

  const currentId = currentQ?.vocab_id || currentQ?._id || currentQ?.id;
  const isFlagged = Array.isArray(flaggedVocabs) && flaggedVocabs.some(v => v._id === currentId && v.user_id === currentUserId);

  const handleToggleFlag = () => {
    if (!currentId) return;
    if (isFlagged) {
      removeFlaggedVocab(currentId, currentUserId);
    } else {
      addFlaggedVocab(currentQ, currentUserId);
    }
  };

  const [localMnemonic, setLocalMnemonic] = useState('');
  const [isGeneratingMnemonic, setIsGeneratingMnemonic] = useState(false);

  useEffect(() => {
    setShowDescription(false);
    setIsScheduled(false);
    setLocalMnemonic(''); // Always start empty to force API fetch if needed
  }, [currentQ]);

  const token = useAuthStore((state: any) => state.token);

  const fetchMnemonic = async () => {
    if (!currentQ || isGeneratingMnemonic) return;
    try {
      setIsGeneratingMnemonic(true);
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/get-mnemonic`, {
        word: targetWordClean,
        meaning: currentQ.native_meaning,
        language: 'en'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setLocalMnemonic(res.data.mnemonic);
      }
    } catch (e) {
      console.error('Lỗi fetch mnemonic:', e);
    } finally {
      setIsGeneratingMnemonic(false);
    }
  };

  const handleScheduleReview = async () => {
    if (isScheduled) return;
    try {
      await scheduleWordReviewNotification(targetWordClean, currentQ.native_meaning, 2);
      setIsScheduled(true);
    } catch (e) {
      console.error('Lỗi cài thông báo:', e);
      Alert.alert('Lỗi', 'Không thể cài thông báo. Vui lòng kiểm tra quyền thông báo trong cài đặt máy.');
    }
  };

  if (!currentQ) return null;

  const getHeaderBgColor = () => {
    if (isLastAnswerCorrect) return '#E8F5FF';
    if (isSkipped) return '#E3F2FD';
    return '#FFEBEE';
  };

  const getHeaderText = () => {
    if (isLastAnswerCorrect) return 'Xuất sắc!';
    if (isSkipped) return 'Bỏ qua';
    return 'Chưa đúng';
  };

  const getHeaderIconName = () => {
    if (isLastAnswerCorrect) return 'checkmark-circle';
    if (isSkipped) return 'help-circle';
    return 'close-circle';
  };

  const getHeaderIconColor = () => {
    if (isLastAnswerCorrect) return '#2196F3';
    if (isSkipped) return '#1976D2';
    return '#F44336';
  };

  const getButtonColor = () => {
    if (isLastAnswerCorrect) return '#2196F3';
    if (isSkipped) return '#1976D2';
    return '#F44336';
  };

  const targetWordClean = (currentQ.root_word || currentQ.target_word || currentQ.answer || '').replace(/[{}]/g, '');
  const accentColor = getHeaderIconColor();

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
        <View style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 28,
          overflow: 'hidden',
          paddingBottom: Platform.OS === 'ios' ? 34 : 20,
          maxHeight: '90%',
          width: '100%'
        }}>
          {/* Header with icon + label */}
          <View style={{
            paddingVertical: 16,
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            borderBottomWidth: 1,
            borderBottomColor: '#F1F5F9'
          }}>
            <View style={{
              width: 38, height: 38, borderRadius: 19,
              backgroundColor: accentColor + '18',
              justifyContent: 'center', alignItems: 'center',
              marginRight: 12
            }}>
              <Ionicons name={getHeaderIconName()} size={22} color={accentColor} />
            </View>
            <Text style={{ fontSize: 17, fontWeight: '800', color: accentColor }}>{getHeaderText()}</Text>
          </View>

          <ScrollView
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: Platform.OS === 'ios' ? 34 : 24 }}
            showsVerticalScrollIndicator={false}
          >

            {/* Wrong answer comparison */}
            {!isLastAnswerCorrect && !isSkipped && lastUserAnswerText ? (
                <View style={{
                  flexDirection: 'row',
                  marginBottom: 16,
                  backgroundColor: '#FFF5F5',
                  borderRadius: 12,
                  padding: 12,
                  borderLeftWidth: 3,
                  borderLeftColor: '#F44336'
                }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#94A3B8', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 2 }}>Bạn trả lời</Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#F44336' }}>{lastUserAnswerText}</Text>
                  </View>
                  <View style={{ width: 1, backgroundColor: '#FECACA', marginHorizontal: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: '#94A3B8', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 2 }}>Đáp án</Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#16A34A' }}>{expectedAnswerText || targetWordClean}</Text>
                  </View>
                </View>
            ) : null}

        {/* Target Word */}
        <Text style={{ fontSize: 28, fontWeight: '900', color: '#1E293B', marginBottom: 4, letterSpacing: -0.5 }}>
          {targetWordClean}
        </Text>

        {/* Vietnamese meaning right below */}
        <Text style={{ fontSize: 16, color: '#64748B', fontWeight: '500', marginBottom: 12 }}>
          {currentQ.native_meaning}
        </Text>

        {/* Type + Pronunciation as one row (like quiz card) */}
        {(currentQ.type || currentQ.pronunciation || true) ? (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 16,
            paddingVertical: 10,
            paddingHorizontal: 14,
            backgroundColor: '#F8FAFC',
            borderRadius: 14,
            alignSelf: 'flex-start'
          }}>
            {currentQ.type ? (
              <Text style={{
                fontSize: 13, color: '#475569', fontStyle: 'italic', fontWeight: '700',
                paddingHorizontal: 8, paddingVertical: 2,
                backgroundColor: '#E2E8F0', borderRadius: 6
              }}>{currentQ.type}</Text>
            ) : null}
            <TouchableOpacity
              onPress={() => speak(targetWordClean)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
            >
              <Ionicons name="volume-medium-outline" size={18} color={accentColor} />
              {currentQ.pronunciation ? (
                <Text style={{ fontSize: 14, color: '#475569', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' }}>
                  /{currentQ.pronunciation.split('=')[0].trim().replace(/\//g, '')}/
                </Text>
              ) : (
                <Text style={{ fontSize: 14, color: '#475569', fontWeight: '600' }}>
                  Nghe
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : null}



        {/* Image */}
        {currentQ.image_url && currentQ.image_url.startsWith('http') ? (
          <Image
            source={{ uri: currentQ.image_url }}
            style={{ width: '100%', height: 180, borderRadius: 24, backgroundColor: '#F8FAFC', marginBottom: 16 }}
            resizeMode="cover"
          />
        ) : (
          <View style={{ height: 4 }} />
        )}

        {/* Example sentences */}
        {(currentQ.example_target || currentQ.sentence || currentQ.example_native || currentQ.sentence_vi) ? (
          <View style={{
            backgroundColor: '#F8FAFC', borderRadius: 14,
            padding: 14, marginBottom: 18
          }}>
            {(currentQ.example_target || currentQ.sentence) ? (
              <Text style={{ fontSize: 14, color: '#334155', fontStyle: 'italic', lineHeight: 21, marginBottom: 6 }}>
                "{currentQ.example_target || currentQ.sentence}"
              </Text>
            ) : null}
            {(currentQ.example_native || currentQ.sentence_vi) ? (
              <Text style={{ fontSize: 13, color: '#94A3B8', lineHeight: 20 }}>
                {currentQ.example_native || currentQ.sentence_vi}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Description toggle */}
        {/* Action Buttons Row: Description + Notification */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          {currentQ.description ? (
            <TouchableOpacity
              onPress={() => setShowDescription(v => !v)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingVertical: 10,
                paddingHorizontal: 14,
                backgroundColor: showDescription ? '#E0E7FF' : '#EEF2FF',
                borderRadius: 12,
                borderWidth: 1.5,
                borderColor: showDescription ? '#818CF8' : '#C7D2FE',
              }}
              activeOpacity={0.75}
            >
              <Ionicons
                name={showDescription ? 'book' : 'book-outline'}
                size={16}
                color={showDescription ? '#3730A3' : '#4F46E5'}
              />
              <Text style={{
                fontSize: 13,
                fontWeight: '700',
                color: showDescription ? '#3730A3' : '#4F46E5',
              }}>
                {showDescription ? 'Ẩn mô tả' : 'Xem mô tả từ'}
              </Text>
              <Ionicons
                name={showDescription ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={showDescription ? '#3730A3' : '#818CF8'}
              />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={handleScheduleReview}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingVertical: 10,
              paddingHorizontal: 14,
              backgroundColor: isScheduled ? '#DCFCE7' : '#F0FDF4',
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: isScheduled ? '#86EFAC' : '#BBF7D0',
            }}
            activeOpacity={0.75}
          >
            <Ionicons
              name={isScheduled ? 'notifications' : 'notifications-outline'}
              size={16}
              color={isScheduled ? '#15803D' : '#16A34A'}
            />
            <Text style={{
              fontSize: 13,
              fontWeight: '700',
              color: isScheduled ? '#15803D' : '#16A34A',
            }}>
              {isScheduled ? 'Đã hẹn nhắc' : 'Ôn qua TB'}
            </Text>
          </TouchableOpacity>
        </View>

        {showDescription && (
          <View style={{
            backgroundColor: '#EEF2FF',
            borderRadius: 12,
            padding: 14,
            marginBottom: 14,
            borderLeftWidth: 3,
            borderLeftColor: '#4F46E5',
          }}>
            <Text style={{ fontSize: 14, color: '#1E3A5F', lineHeight: 21 }}>
              {currentQ.description}
            </Text>
          </View>
        )}

        {/* Manual Mnemonic Trigger Button */}
        {!isLastAnswerCorrect && !isSkipped && !localMnemonic && !isGeneratingMnemonic && wrongCount >= 2 ? (
          <TouchableOpacity
            onPress={fetchMnemonic}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingVertical: 12,
              paddingHorizontal: 16,
              backgroundColor: '#FFFBEB',
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#FEF3C7',
              marginBottom: 18,
              alignSelf: 'flex-start'
            }}
          >
            <Ionicons name="bulb-outline" size={18} color="#D97706" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#D97706' }}>Giúp nhớ từ ✨</Text>
          </TouchableOpacity>
        ) : null}

            {/* AI Mnemonic Display - Simple Look */}
            {!isLastAnswerCorrect && !isSkipped && (localMnemonic || isGeneratingMnemonic) ? (
              <View style={{ 
                backgroundColor: '#FFFBEB', 
                borderRadius: 16, 
                padding: 14, 
                marginBottom: 18,
                borderWidth: 1,
                borderColor: '#FEF3C7',
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 10
              }}>
                <View style={{ backgroundColor: '#FDE68A', padding: 6, borderRadius: 10 }}>
                  <Ionicons name="bulb" size={20} color="#D97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#D97706', textTransform: 'uppercase', marginBottom: 4 }}>Mẹo ghi nhớ AI</Text>
                    {isGeneratingMnemonic && <ActivityIndicator size="small" color="#D97706" />}
                  </View>
                  {isGeneratingMnemonic ? (
                    <Text style={{ fontSize: 13, color: '#92400E', fontStyle: 'italic' }}>AI đang sáng tạo mẹo cho bạn...</Text>
                  ) : (
                    <Text style={{ fontSize: 14, color: '#92400E', fontWeight: '500', lineHeight: 20 }}>
                      {localMnemonic}
                    </Text>
                  )}
                </View>
              </View>
            ) : null}

        {/* Usage Tip (Idea 4) - Show when correct */}
        {isLastAnswerCorrect && currentQ.usage_tip ? (
          <View style={{
            backgroundColor: '#ECFDF5',
            borderRadius: 16,
            padding: 14,
            marginBottom: 18,
            borderWidth: 1,
            borderColor: '#D1FAE5',
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 10
          }}>
            <View style={{ backgroundColor: '#A7F3D0', padding: 6, borderRadius: 10 }}>
              <Ionicons name="sparkles" size={20} color="#059669" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#059669', textTransform: 'uppercase', marginBottom: 4 }}>Cách dùng hay</Text>
              <Text style={{ fontSize: 14, color: '#065F46', fontWeight: '500', lineHeight: 20 }}>
                {currentQ.usage_tip}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Footer actions */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }}>
          <TouchableOpacity
            onPress={handleToggleFlag}
            style={{
              height: 56,
              paddingHorizontal: 20,
              borderRadius: 28,
              borderWidth: 1.5,
              borderColor: isFlagged ? '#EF4444' : '#FECACA',
              backgroundColor: isFlagged ? '#FEE2E2' : '#FEF2F2',
              justifyContent: 'center',
              alignItems: 'center',
              flexDirection: 'row',
              gap: 8
            }}
          >
            <Ionicons
              name={isFlagged ? "flag" : "flag-outline"}
              size={18}
              color={isFlagged ? "#B91C1C" : "#DC2626"}
            />
            <Text style={{
              color: isFlagged ? "#B91C1C" : "#DC2626",
              fontSize: 13,
              fontWeight: '700'
            }}>
              {isFlagged ? "Đã đánh dấu sửa" : "Nhắc sửa từ"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: accentColor,
              height: 56,
              borderRadius: 28,
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: accentColor,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 5
            }}
            onPress={handleNextQuestion}
            activeOpacity={0.85}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.5 }}>TIẾP TỤC →</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  </View>
</Modal>
  );
};

