import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, Modal, Platform, ActivityIndicator, ScrollView, Alert } from 'react-native';
import { useVocabEditStore } from '../../../../store/vocabEditStore';
import { Ionicons } from '@expo/vector-icons';
import { speak } from '../../../../utils/speech';
import axios from 'axios';
import { ENDPOINTS } from '../../../../constants/endpoints';
import { useAuthStore } from '../../../../store/authStore';
import { scheduleWordReviewNotification, registerForPushNotificationsAsync } from '../../../../utils/notifications';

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
      // Yêu cầu quyền thông báo nếu chưa có
      await registerForPushNotificationsAsync();
      
      // Đặt lịch thông báo ôn tập sau 2 giờ
      await scheduleWordReviewNotification(targetWordClean, currentQ.native_meaning, 2);
      setIsScheduled(true);
      Alert.alert('Thành công', `SunFlower sẽ nhắc bạn ôn tập từ "${targetWordClean}" sau 2 giờ nữa!`);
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
    return 'Chưa đúng!';
  };

  const getHeaderIconName = () => {
    if (isLastAnswerCorrect) return 'checkmark-circle';
    if (isSkipped) return 'help-circle';
    return 'close-circle';
  };

  const getHeaderIconColor = () => {
    if (isLastAnswerCorrect) return '#F97316';
    if (isSkipped) return '#1976D2';
    return '#F44336';
  };

  const getButtonColor = () => {
    if (isLastAnswerCorrect) return '#F97316';
    if (isSkipped) return '#1976D2';
    return '#F44336';
  };

  const targetWordClean = (currentQ.root_word || currentQ.target_word || currentQ.answer || '').replace(/[{}]/g, '');
  const accentColor = getHeaderIconColor();

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }}>
        <View style={{ width: '100%', maxHeight: '90%' }}>
          
          {/* Overflowing Mascot Image */}
          {!isSkipped && (
            <Image 
              source={isLastAnswerCorrect ? require('../../../../../assets/avtcongratulation.png') : require('../../../../../assets/avtsad.png')}
              style={{ 
                position: 'absolute', 
                top: -45, 
                left: 10, 
                width: 110, 
                height: 110, 
                zIndex: 10 
              }}
              resizeMode="contain"
            />
          )}

          <View style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 28,
            overflow: 'hidden',
            paddingBottom: Platform.OS === 'ios' ? 34 : 20,
            width: '100%'
          }}>
            {/* Header with label only */}
            <View style={{
              paddingVertical: 16,
              paddingHorizontal: 20,
              flexDirection: 'row',
              alignItems: 'center',
              borderBottomWidth: 1,
              borderBottomColor: '#F1F5F9',
              paddingLeft: (!isSkipped) ? 110 : 20,
            }}>
              {isSkipped && (
                <View style={{
                  width: 38, height: 38, borderRadius: 19,
                  backgroundColor: accentColor + '18',
                  justifyContent: 'center', alignItems: 'center',
                  marginRight: 12
                }}>
                  <Ionicons name="help-circle" size={22} color={accentColor} />
                </View>
              )}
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
                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#2563EB' }}>{expectedAnswerText || targetWordClean}</Text>
                  </View>
                </View>
            ) : null}

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            {/* Target Word */}
            <Text style={{ fontSize: 28, fontWeight: '900', color: '#1E293B', marginBottom: 4, letterSpacing: -0.5 }}>
              {targetWordClean}
            </Text>

            {/* Vietnamese meaning right below */}
            <Text style={{ fontSize: 16, color: '#64748B', fontWeight: '500' }}>
              {currentQ.native_meaning}
            </Text>
          </View>

          {/* Image */}
          {currentQ.image_url && currentQ.image_url.startsWith('http') ? (
            <Image
              source={{ uri: currentQ.image_url }}
              style={{ width: 80, height: 80, borderRadius: 16, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' }}
              resizeMode="cover"
            />
          ) : null}
        </View>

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
                backgroundColor: '#FFFFFF',
                borderRadius: 14,
                borderWidth: 1.5,
                borderBottomWidth: 4,
                borderColor: showDescription ? '#94A3B8' : '#E2E8F0',
              }}
              activeOpacity={0.75}
            >
              <Ionicons
                name={showDescription ? 'book' : 'book-outline'}
                size={16}
                color={'#475569'}
              />
              <Text style={{
                fontSize: 13,
                fontWeight: '700',
                color: '#475569',
              }}>
                {showDescription ? 'Ẩn mô tả' : 'Xem mô tả'}
              </Text>
              <Ionicons
                name={showDescription ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={'#94A3B8'}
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
              backgroundColor: '#FFFFFF',
              borderRadius: 14,
              borderWidth: 1.5,
              borderBottomWidth: 4,
              borderColor: isScheduled ? '#94A3B8' : '#E2E8F0',
            }}
            activeOpacity={0.75}
          >
            <Ionicons
              name={isScheduled ? 'notifications' : 'notifications-outline'}
              size={16}
              color={'#475569'}
            />
            <Text style={{
              fontSize: 13,
              fontWeight: '700',
              color: '#475569',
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
              backgroundColor: '#FFFFFF',
              borderRadius: 14,
              borderWidth: 1.5,
              borderBottomWidth: 4,
              borderColor: '#E2E8F0',
              marginBottom: 18,
              alignSelf: 'flex-start'
            }}
          >
            <Ionicons name="bulb-outline" size={18} color="#475569" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#475569' }}>Giúp nhớ từ ✨</Text>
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
            backgroundColor: '#EFF6FF',
            borderRadius: 16,
            padding: 14,
            marginBottom: 18,
            borderWidth: 1,
            borderColor: '#DBEAFE',
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: 10
          }}>
            <View style={{ backgroundColor: '#DBEAFE', padding: 6, borderRadius: 10 }}>
              <Ionicons name="sparkles" size={20} color="#2563EB" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#2563EB', textTransform: 'uppercase', marginBottom: 4 }}>Cách dùng hay</Text>
              <Text style={{ fontSize: 14, color: '#1E40AF', fontWeight: '500', lineHeight: 20 }}>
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
              height: 60,
              paddingHorizontal: 20,
              borderRadius: 30,
              borderWidth: 1.5,
              borderBottomWidth: 4,
              borderColor: isFlagged ? '#EF4444' : '#E2E8F0',
              backgroundColor: '#FFFFFF',
              justifyContent: 'center',
              alignItems: 'center',
              flexDirection: 'row',
              gap: 8
            }}
          >
            <Ionicons
              name={isFlagged ? "flag" : "flag-outline"}
              size={16}
              color={isFlagged ? "#EF4444" : "#475569"}
            />
            <Text style={{
              color: isFlagged ? "#EF4444" : "#475569",
              fontSize: 12,
              fontWeight: '700'
            }}>
              {isFlagged ? "Đã đánh dấu" : "Nhắc sửa"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              flex: 1,
              backgroundColor: '#FFD600',
              height: 60,
              borderRadius: 30,
              justifyContent: 'center',
              alignItems: 'center',
              borderWidth: 1,
              borderBottomWidth: 5,
              borderColor: '#D97706',
            }}
            onPress={handleNextQuestion}
            activeOpacity={0.85}
          >
            <Text style={{ color: '#1A1A1A', fontSize: 14, fontWeight: '900', letterSpacing: 0.5 }}>TIẾP TỤC</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </View>
    </View>
  </View>
</Modal>
  );
};
