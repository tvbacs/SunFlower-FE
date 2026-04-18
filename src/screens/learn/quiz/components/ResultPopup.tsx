import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, Modal, Platform } from 'react-native';
import { useVocabEditStore } from '../../../../store/vocabEditStore';
import { Ionicons } from '@expo/vector-icons';
import { speak } from '../../../../utils/speech';

interface ResultPopupProps {
  visible: boolean;
  isLastAnswerCorrect: boolean;
  isSkipped: boolean;
  currentQ: any;
  lastUserAnswerText?: string;
  expectedAnswerText?: string;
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
  handleNextQuestion,
  onDismiss,
  styles,
  navigation,
}) => {
  const [showDescription, setShowDescription] = useState(false);
  const flaggedVocabs = useVocabEditStore((state: any) => state.flaggedVocabs);
  const addFlaggedVocab = useVocabEditStore((state: any) => state.addFlaggedVocab);
  const removeFlaggedVocab = useVocabEditStore((state: any) => state.removeFlaggedVocab);

  const currentId = currentQ?.vocab_id || currentQ?._id || currentQ?.id;
  const isFlagged = Array.isArray(flaggedVocabs) && flaggedVocabs.some(v => v._id === currentId);

  const handleToggleFlag = () => {
    if (!currentId) return;
    if (isFlagged) {
      removeFlaggedVocab(currentId);
    } else {
      addFlaggedVocab(currentQ);
    }
  };

  useEffect(() => {
    setShowDescription(false);
  }, [currentQ]);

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

          {/* Scrollable body */}
          <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>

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
            {currentQ.image_url ? (
              <Image 
                source={{ uri: currentQ.image_url }} 
                style={{ width: '100%', height: 160, borderRadius: 14, backgroundColor: '#f0f0f0', marginBottom: 14 }} 
                resizeMode="cover" 
              />
            ) : null}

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
            {currentQ.description ? (
              <View style={{ marginBottom: 14 }}>
                <TouchableOpacity
                  onPress={() => setShowDescription(v => !v)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    backgroundColor: showDescription ? '#EFF6FF' : '#F8FAFC',
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: showDescription ? '#93C5FD' : '#E2E8F0',
                    alignSelf: 'flex-start',
                  }}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name={showDescription ? 'book-outline' : 'book-outline'}
                    size={16}
                    color={showDescription ? '#2563EB' : '#64748B'}
                  />
                  <Text style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: showDescription ? '#2563EB' : '#64748B',
                  }}>
                    {showDescription ? 'Ẩn mô tả' : 'Xem mô tả từ'}
                  </Text>
                  <Ionicons
                    name={showDescription ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={showDescription ? '#2563EB' : '#94A3B8'}
                  />
                </TouchableOpacity>
                {showDescription && (
                  <View style={{
                    backgroundColor: '#EFF6FF',
                    borderRadius: 12,
                    padding: 14,
                    marginTop: 8,
                    borderLeftWidth: 3,
                    borderLeftColor: '#3B82F6',
                  }}>
                    <Text style={{ fontSize: 14, color: '#1E3A5F', lineHeight: 21 }}>
                      {currentQ.description}
                    </Text>
                  </View>
                )}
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
                  borderColor: isFlagged ? '#F59E0B' : '#E2E8F0',
                  backgroundColor: isFlagged ? '#FFFBEB' : 'transparent',
                  justifyContent: 'center',
                  alignItems: 'center',
                  flexDirection: 'row',
                  gap: 8
                }}
              >
                <Ionicons 
                  name={isFlagged ? "flag" : "flag-outline"} 
                  size={18} 
                  color={isFlagged ? "#D97706" : "#64748B"} 
                />
                <Text style={{ 
                  color: isFlagged ? "#D97706" : "#64748B", 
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
          </View>
        </View>
      </View>
    </Modal>
  );
};

