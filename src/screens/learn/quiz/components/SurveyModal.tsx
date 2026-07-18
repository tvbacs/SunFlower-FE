import React from 'react';
import { View, Text, TouchableOpacity, TextInput, Image, Animated, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SurveyModalProps {
  uniqueVocabs: any[];
  surveyIndex: number;
  surveyTypedAnswer: string;
  setSurveyTypedAnswer: (text: string) => void;
  surveyHint: string;
  surveyShakeAnim: any;
  surveySlideAnim: any;
  handleSurveySubmit: () => void;
  handleShowSurveyHint: () => void;
  isSurveyAnimating: boolean;
  Colors: any;
  styles: any;
}

export const SurveyModal: React.FC<SurveyModalProps> = ({
  uniqueVocabs,
  surveyIndex,
  surveyTypedAnswer,
  setSurveyTypedAnswer,
  surveyHint,
  surveyShakeAnim,
  surveySlideAnim,
  handleSurveySubmit,
  handleShowSurveyHint,
  isSurveyAnimating,
  Colors,
  styles,
}) => {
  const currentV = uniqueVocabs[surveyIndex];
  if (!currentV) return null;

  return (
  <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.headerHalfPill}>
         <Text style={{ fontSize: 16, fontWeight: '900', color: '#F97316' }}>Khảo sát ôn tập</Text>
         <View style={{ marginLeft: 15, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: Colors.primary + '15', borderRadius: 12 }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: Colors.primary }}>{surveyIndex + 1} / {uniqueVocabs.length}</Text>
         </View>
      </View>

      <Animated.ScrollView contentContainerStyle={{ padding: 16, alignItems: 'center' }}>
        <Animated.View style={{ 
          width: '100%', 
          alignItems: 'center',
          transform: [
            { translateX: surveyShakeAnim },
            { translateX: surveySlideAnim }
          ]
        }}>
          <View style={{ width: '100%', alignItems: 'center', marginBottom: (currentV.image_url && currentV.image_url.startsWith('http')) ? 15 : 0 }}>
            {currentV.image_url && currentV.image_url.startsWith('http') ? (
              <Image source={{ uri: currentV.image_url }} style={{ width: '100%', height: 180, borderRadius: 24, backgroundColor: '#F8FAFC' }} resizeMode="cover" />
            ) : (
              <View style={{ height: 20 }} />
            )}
          </View>

          <View style={{ 
            backgroundColor: '#fff', 
            padding: 20, 
            borderRadius: 24, 
            width: '100%', 
            alignItems: 'center', 
            ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 18 }, default: { elevation: 8, shadowColor: '#000' } }),
            borderWidth: 1,
            borderColor: '#F1F5F9',
          }}>
             <Text style={{ fontSize: 12, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Từ tiếng Anh tương ứng là:</Text>
             <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: '#1E293B', textAlign: 'center' }}>{currentV.meaning}</Text>
                {currentV.type ? (
                  <View style={{ backgroundColor: Colors.primary + '15', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
                    <Text style={{ color: Colors.primary, fontSize: 14, fontWeight: '800', fontStyle: 'italic' }}>{currentV.type}</Text>
                  </View>
                ) : null}
             </View>
          </View>

          <View style={{ width: '100%', marginTop: 20 }}>
            {surveyHint ? (
              <View style={{ marginBottom: 16, alignItems: 'center' }}>
                <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.primary, letterSpacing: 4 }}>
                  {surveyHint}
                </Text>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={[styles.inputWrapper, { flex: 1 }]}>
                <TextInput
                  style={styles.typingInput}
                  placeholder="Đoán từ tiếng Anh..."
                  placeholderTextColor="#94A3B8"
                  value={surveyTypedAnswer}
                  onChangeText={setSurveyTypedAnswer}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleSurveySubmit}
                  autoFocus={true}
                />
              </View>

              <TouchableOpacity 
                onPress={handleShowSurveyHint}
                style={{ 
                  marginLeft: 12, 
                  width: 60, 
                  height: 60, 
                  borderRadius: 16, 
                  backgroundColor: !surveyHint ? '#FFFBEB' : '#FEF3C7', 
                  justifyContent: 'center', 
                  alignItems: 'center',
                  borderWidth: 1.5,
                  borderColor: !surveyHint ? '#FEF3C7' : '#FDE68A'
                }}
              >
                <Ionicons 
                  name={!surveyHint ? "bulb-outline" : "eye-outline"} 
                  size={28} 
                  color={!surveyHint ? "#D97706" : "#B45309"} 
                />
              </TouchableOpacity>
            </View>

            <Text style={{ marginTop: 12, fontSize: 13, color: '#94A3B8', textAlign: 'center', fontStyle: 'italic' }}>
              Gợi ý: Bạn có thể nhập từ gốc hoặc từ đồng nghĩa
            </Text>
          </View>
        </Animated.View>

        <TouchableOpacity 
          style={[styles.submitTypingBtn, !surveyTypedAnswer.trim() && styles.submitTypingBtnDisabled, { marginTop: 20 }]}
          onPress={handleSurveySubmit}
          disabled={!surveyTypedAnswer.trim() || isSurveyAnimating}
        >
          {isSurveyAnimating ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitTypingText}>Kiểm tra</Text>}
        </TouchableOpacity>
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
};
