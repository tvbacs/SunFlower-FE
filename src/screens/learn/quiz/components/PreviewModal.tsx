import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, Animated, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PreviewModalProps {
  uniqueVocabs: any[];
  speak: (word: string) => void;
  onStart: () => void;
  onSkipVocab?: (vocabId: string) => Promise<void>;
  skippingVocabId?: string | null;
  insets: any;
  Colors: any;
  styles: any;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({
  uniqueVocabs,
  speak,
  onStart,
  onSkipVocab,
  skippingVocabId,
  insets,
  Colors,
  styles,
}) => {
  return (
    <View style={[styles.container, { backgroundColor: '#F8FAFC' }]}>
      <View style={[styles.header, { paddingBottom: 10, marginBottom: 8 }]}>
        <View style={styles.previewStepInfo}>
          <View style={styles.previewStepIcon}>
            <Ionicons name="book-outline" size={24} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.previewStepTitle}>Xem trước từ mới</Text>
            <Text style={styles.previewStepSub}>Tìm hiểu sơ qua {uniqueVocabs.length} từ vựng mới</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}>
        {uniqueVocabs.map((v, idx) => {
          const isSkipping = skippingVocabId === v.id;
          return (
            <Animated.View
              key={v.id}
              style={[styles.previewCard, { opacity: isSkipping ? 0.5 : 1 }]}
            >
              <View style={styles.previewCardLeft}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  {/* English word in amber/yellow */}
                  <Text style={[styles.previewWord, { color: '#F59E0B' }]}>
                    {v.word.replace(/[{}]/g, '')}
                  </Text>
                  {v.type ? (
                    <View style={styles.previewTypeBadge}>
                      <Text style={styles.previewTypeBadgeText}>{v.type}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.previewPronun}>{v.pronunciation || '/.../'}</Text>
                <Text style={styles.previewMeaning}>{v.meaning}</Text>

                {v.synonyms && v.synonyms.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    <Text style={{ fontSize: 13, color: '#D97706', fontWeight: 'bold' }}>≈</Text>
                    {v.synonyms.map((s: string, i: number) => (
                      <View key={i} style={{ backgroundColor: 'rgba(217,119,6,0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                        <Text style={{ fontSize: 11, color: '#B45309', fontWeight: '700' }}>{s}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Skip button */}
                {onSkipVocab && (
                  <TouchableOpacity
                    onPress={() => onSkipVocab(v.id)}
                    disabled={!!skippingVocabId}
                    style={{
                      marginTop: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      alignSelf: 'flex-start',
                      backgroundColor: '#FFFFFF',
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 12,
                      shadowColor: '#000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.08,
                      shadowRadius: 6,
                      elevation: 3,
                    }}
                    activeOpacity={0.7}
                  >
                    {isSkipping ? (
                      <ActivityIndicator size="small" color={Colors.primary} />
                    ) : (
                      <Ionicons name="refresh-outline" size={14} color={Colors.primary} />
                    )}
                    <Text style={{ fontSize: 12, color: Colors.primary, fontWeight: '700' }}>
                      {isSkipping ? 'Đang tải...' : 'Đã biết, bỏ qua'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={{ alignItems: 'center', gap: 8, flexDirection: 'row' }}>
                {v.image_url && v.image_url.startsWith('http') && (
                  <Image 
                    source={{ uri: v.image_url }} 
                    style={{ width: 60, height: 60, borderRadius: 14, backgroundColor: '#F1F5F9' }} 
                    resizeMode="cover" 
                  />
                )}
                <TouchableOpacity
                  style={styles.previewAudioBtn}
                  onPress={() => speak(v.word)}
                >
                  <Ionicons name="volume-medium" size={24} color={Colors.primary} />
                </TouchableOpacity>
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>

      <View style={[styles.previewFooter, { paddingBottom: (insets.bottom || 0) + 66 }]}>
        <TouchableOpacity
          style={styles.previewStartBtn}
          onPress={onStart}
          activeOpacity={0.8}
        >
          <Text style={styles.previewStartBtnText}>BẮT ĐẦU HỌC NGAY</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 10 }} />
        </TouchableOpacity>
      </View>
    </View>
  );
};
