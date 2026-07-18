import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  ScrollView, 
  Platform, 
  Dimensions, 
  ActivityIndicator,
  KeyboardAvoidingView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../../constants/colors';
import { VocabForm } from '../../../../components/VocabForm';
import axios from 'axios';
import { ENDPOINTS } from '../../../../constants/endpoints';
import { useAuthStore } from '../../../../store/authStore';
import { useAlert } from '../../../../contexts/AlertContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radius, Shadows } from '../../../../constants/designTokens';


const { width, height } = Dimensions.get('window');
const MODAL_WIDTH = width * 0.95;

interface EditReminderModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  flaggedVocabs: any[];
  onEditVocab: (vocab: any) => void;
}

export const EditReminderModal: React.FC<EditReminderModalProps> = ({
  visible,
  onClose,
  onConfirm,
  flaggedVocabs,
}) => {
  const token = useAuthStore(state => state.token);
  const { showAlert } = useAlert();
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [vocabStates, setVocabStates] = useState<any[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [savedIndices, setSavedIndices] = useState<Set<number>>(new Set());
  const scrollRef = useRef<ScrollView>(null);

  // Initialize internal form states when modal becomes visible or flaggedVocabs change
  useEffect(() => {
    if (visible && flaggedVocabs.length > 0) {
      const initialStates = flaggedVocabs.map(v => ({
        targetWord: v.target_word || '',
        nativeMeaning: v.native_meaning || '',
        type: v.type || 'noun',
        pronunciation: v.pronunciation || '',
        exampleTarget: v.example_target || '',
        exampleNative: v.example_native || '',
        imageUri: v.image_url || null,
        description: v.description || '',
      }));
      setVocabStates(initialStates);
      setCurrentIndex(0);
      setSavedIndices(new Set());
      // Reset scroll position
      setTimeout(() => {
        scrollRef.current?.scrollTo({ x: 0, animated: false });
      }, 50);
    }
  }, [visible, flaggedVocabs]);

  const handleFieldChange = (idx: number, field: string, value: any) => {
    const newStates = [...vocabStates];
    newStates[idx] = { ...newStates[idx], [field]: value };
    setVocabStates(newStates);
  };

  const handleSaveVocab = async (idx: number) => {
    const vocab = flaggedVocabs[idx];
    const formData = vocabStates[idx];
    
    setIsSaving(true);
    try {
      const data = new FormData();
      data.append('target_word', formData.targetWord);
      data.append('native_meaning', formData.nativeMeaning);
      data.append('type', formData.type);
      data.append('pronunciation', formData.pronunciation);
      data.append('example_target', formData.exampleTarget);
      data.append('example_native', formData.exampleNative);
      data.append('description', formData.description || '');

      if (formData.imageUri && formData.imageUri !== vocab.image_url) {
        if (formData.imageUri.startsWith('http')) {
          data.append('image_url', formData.imageUri);
        } else {
          const fileName = formData.imageUri.split('/').pop() || 'vocab.jpg';
          const fileType = fileName.split('.').pop() || 'jpeg';
          data.append('image', {
            uri: Platform.OS === 'ios' ? formData.imageUri.replace('file://', '') : formData.imageUri,
            name: fileName,
            type: `image/${fileType}`
          } as any);
        }
      }

      const res = await axios.patch(`${ENDPOINTS.API_URL}/vocabulary/${vocab.id}`, data, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        }
      });

      if (res.data.success) {
        setSavedIndices(prev => new Set(prev).add(idx));
        // If not the last one, scroll to next
        if (idx < flaggedVocabs.length - 1) {
          scrollRef.current?.scrollTo({ x: (idx + 1) * MODAL_WIDTH, animated: true });
        } else {
          // If last one, wait a bit then confirm
          setTimeout(() => {
            onConfirm();
          }, 800);
        }
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể cập nhật từ vựng.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleScroll = (e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const index = Math.round(x / MODAL_WIDTH);
    if (index !== currentIndex && index >= 0 && index < flaggedVocabs.length) {
      setCurrentIndex(index);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Ionicons name="sparkles" size={24} color={Colors.primary} />
              <View>
                <Text style={styles.title}>Chỉnh sửa nhanh</Text>
                <Text style={styles.progressText}>Từ {currentIndex + 1} trên {flaggedVocabs.length}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={26} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.carouselContainer}>
            <ScrollView
              ref={scrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              contentContainerStyle={{ paddingHorizontal: 0 }}
            >
              {flaggedVocabs.map((vocab, idx) => (
                <View key={vocab.id || idx} style={styles.slide}>
                  <ScrollView showsVerticalScrollIndicator={false}>
                    {vocabStates[idx] ? (
                      <VocabForm
                        data={vocabStates[idx]}
                        onChange={(field, val) => handleFieldChange(idx, field, val)}
                        isSaving={isSaving && currentIndex === idx}
                        showSaveButton={false}
                      />
                    ) : (
                      <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
                    )}
                    <View style={{ height: 100 }} />
                  </ScrollView>
                </View>
              ))}
            </ScrollView>
          </View>

          {/* Stepper Dots */}
          <View style={styles.dotsContainer}>
            {flaggedVocabs.map((_, i) => (
              <View 
                key={i} 
                style={[
                  styles.dot, 
                  i === currentIndex && styles.activeDot,
                  savedIndices.has(i) && styles.savedDot
                ]} 
              />
            ))}
          </View>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) + 10 }]}>
            <TouchableOpacity 
              style={styles.skipBtn} 
              onPress={currentIndex === flaggedVocabs.length - 1 ? onConfirm : () => scrollRef.current?.scrollTo({ x: (currentIndex + 1) * MODAL_WIDTH, animated: true })}
            >
              <Text style={styles.skipBtnText}>
                {currentIndex === flaggedVocabs.length - 1 ? 'Để sau' : 'Từ tiếp theo'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.primaryBtn, isSaving && { opacity: 0.7 }]} 
              onPress={() => handleSaveVocab(currentIndex)}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>
                    {currentIndex === flaggedVocabs.length - 1 ? 'Lưu & Hoàn tất' : 'Lưu & Tiếp tục'}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 6 }} />
                </>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    width: '100%',
    height: height * 0.85,
    paddingTop: 20,
    paddingHorizontal: 20,
    ...Platform.select({ ios: { shadowColor: "#000", shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.1, shadowRadius: 20 }, default: { elevation: 20, shadowColor: "#000" } }),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
  },
  progressText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  carouselContainer: {
    flex: 1,
  },
  slide: {
    flex: 1,
    width: MODAL_WIDTH,
    paddingHorizontal: 5,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 15,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  activeDot: {
    width: 24,
    backgroundColor: Colors.primary,
  },
  savedDot: {
    backgroundColor: '#10B981',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  skipBtn: {
    flex: 1,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 24,
    backgroundColor: '#F1F5F9',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8 }, default: { elevation: 2, shadowColor: '#000' } }),
  },
  skipBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#64748B',
  },
  primaryBtn: {
    flex: 2,
    height: 60,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 24,
    backgroundColor: Colors.primary,
    ...Platform.select({ ios: { shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10 }, default: { elevation: 4, shadowColor: Colors.primary } }),
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
  }
});
