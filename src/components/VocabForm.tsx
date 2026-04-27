import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Image, Platform, Dimensions } from 'react-native';
import { Text, TextInput } from "./common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../contexts/ThemeContext';
import { useSettingsStore } from '../store/settingsStore';
import { useAlert } from '../contexts/AlertContext';
import { ENDPOINTS } from '../constants/endpoints';
import { Radius, Shadows } from '../constants/designTokens';


const { width } = Dimensions.get('window');

interface VocabFormData {
  targetWord: string;
  nativeMeaning: string;
  type: string;
  pronunciation: string;
  exampleTarget: string;
  exampleNative: string;
  imageUri: string | null;
  synonym?: string;
  relatedForms?: string;
  description?: string;
}

interface VocabFormProps {
  data: VocabFormData;
  onChange: (field: keyof VocabFormData, value: any) => void;
  onSave?: () => void;
  onDelete?: () => void;
  isSaving?: boolean;
  showSaveButton?: boolean;
  existingVocabs?: any[];
}

export const VocabForm = ({ data, onChange, onSave, onDelete, isSaving, showSaveButton = false, existingVocabs }: VocabFormProps) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const { token } = useAuthStore();
  const { learningLanguage } = useSettingsStore();
  const { showAlert } = useAlert();
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isCheckingSynonym, setIsCheckingSynonym] = useState(false);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [synonymError, setSynonymError] = useState('');
  const [synonymSuggestions, setSynonymSuggestions] = useState<string[]>([]);
  const [relatedFormsSuggestions, setRelatedFormsSuggestions] = useState<string[]>([]);
  const [spellingWarning, setSpellingWarning] = useState('');
  
  const isDuplicate = React.useMemo(() => {
    if (!existingVocabs || !data.targetWord.trim()) return false;
    const currentWord = data.targetWord.split(/[=/;,]+/)[0].trim().toLowerCase();
    return existingVocabs.some(v => v.target_word.toLowerCase() === currentWord);
  }, [data.targetWord, existingVocabs]);
  const prevImageUri = useRef<string | null>(data.imageUri);

  useEffect(() => {
    if (data.imageUri !== prevImageUri.current) {
      if (data.imageUri) {
        setIsImageLoading(true);
      }
      prevImageUri.current = data.imageUri;
    }
  }, [data.imageUri]);

  // Auto-merge synonyms into targetWord with '=' if they exist separately (on mount/edit)
  // Also normalize '/' to '=' if found
  useEffect(() => {
    if (data.synonym && !(data.targetWord.includes('=') || data.targetWord.includes('/'))) {
      const merged = `${data.targetWord} = ${data.synonym.replace(/, /g, ' = ').replace(/\//g, ' = ')}`;
      onChange('targetWord', merged);
    }
  }, []); // Only run once on mount to avoid infinite loops

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        onChange('imageUri', result.assets[0].uri);
      }
    } catch (error) {
      showAlert('Lỗi', 'Không thể chọn ảnh, vui lòng thử lại', 'error');
    }
  };

  const handleCheckSynonymInput = async (text: string) => {
    onChange('targetWord', text);
    setSynonymError('');
    setSpellingWarning('');

    const parts = text.split(/[=/;,]+/).map(p => p.trim()).filter(p => p);
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      // Don't clear all suggestions, just clear validation error and related forms
      setRelatedFormsSuggestions([]);
      return;
    }

    const word1 = parts[0];
    const word2 = parts[1];

    setIsCheckingSynonym(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/validate-synonym`, {
        word1, word2, lang: learningLanguage
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success && res.data.data) {
        const { is_synonym, suggestions, related_forms } = res.data.data;
        if (!is_synonym) {
          setSynonymError(`'${word1}' và '${word2}' không phải từ đồng nghĩa trực tiếp.`);
        }
        setSynonymSuggestions(suggestions || []);
        setRelatedFormsSuggestions(related_forms || []);
      }
    } catch (err) {
      console.log('Error validating synonym', err);
    } finally {
      setIsCheckingSynonym(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!data.targetWord.trim()) return showAlert('Chú ý', 'Vui lòng nhập từ mới trước khi sử dụng tính năng điền tự động.', 'error');
    
    setIsGeneratingAI(true);
    try {
      const wordOnly = data.targetWord.split(/[=/;,]+/)[0].trim();
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/ai-generate`, {
        target_word: wordOnly,
        native_meaning: data.nativeMeaning // Pass current meaning if exists to help AI
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        const aiData = res.data.data;
        
        // Simple Spelling Validation
        const returnedWord = aiData.target_word || wordOnly;
        if (wordOnly.toLowerCase() !== returnedWord.toLowerCase()) {
          setSpellingWarning(returnedWord);
        } else {
          setSpellingWarning('');
        }

        // ONLY fill if the user hasn't typed anything yet to avoid overwriting
        if (!data.nativeMeaning.trim()) onChange('nativeMeaning', aiData.native_meaning || '');
        if (!data.type.trim() || data.type === 'noun') onChange('type', aiData.type || 'noun');
        if (!data.pronunciation.trim()) onChange('pronunciation', aiData.pronunciation || '');
        
        // For examples: only fill if BOTH are empty to keep them in sync, or fill the missing one
        if (!data.exampleTarget.trim()) onChange('exampleTarget', aiData.example_target || '');
        if (!data.exampleNative.trim()) onChange('exampleNative', aiData.example_native || '');

        // Cập nhật các gợi ý để user chọn nhanh (Synonyms lists should always update)
        if (aiData.synonyms_list && aiData.synonyms_list.length > 0) {
          setSynonymSuggestions(aiData.synonyms_list);
        }
        if (aiData.related_forms_list) setRelatedFormsSuggestions(aiData.related_forms_list);
        
        if (aiData.image_url && !data.imageUri) onChange('imageUri', aiData.image_url);
      }
    } catch (err) {
      setSpellingWarning('Không tìm thấy từ này. Vui lòng kiểm tra lại chính tả.');
      showAlert('Lỗi', 'Không thể điền tự động lúc này. Hãy thử nhập tay nhé!', 'error');
    } finally {
      setIsGeneratingAI(false);
    }
  };


  const renderImageArea = () => {
    if (data.imageUri) {
      return (
        <View style={{ position: 'relative', width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}>
          {isImageLoading && (
            <View style={[StyleSheet.absoluteFill, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC', zIndex: 10 }]}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={[styles.imagePlaceholderText, { marginTop: 10 }]}>Đang tải ảnh...</Text>
            </View>
          )}
          <Image
            key={data.imageUri}
            source={{ uri: data.imageUri }}
            style={[styles.imagePreview, isImageLoading && { opacity: 0 }]}
            resizeMode="cover"
            onLoad={() => setIsImageLoading(false)}
            onLoadEnd={() => setIsImageLoading(false)}
            onError={() => setIsImageLoading(false)}
          />
          {!isImageLoading && (
            <TouchableOpacity
              style={styles.removeImageBtn}
              onPress={() => onChange('imageUri', null)}
            >
              <Ionicons name="close-circle" size={24} color="#F44336" />
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return (
      <View style={styles.imagePlaceholder}>
        <Ionicons name="image-outline" size={32} color="#94A3B8" />
        <Text style={styles.imagePlaceholderText}>Chọn ảnh từ máy</Text>
      </View>
    );
  };

  return (
    <View style={styles.formCard}>
      <View style={styles.instructionBanner}>
        <Ionicons name="bulb-outline" size={18} color="#D97706" />
        <View style={{ flex: 1 }}>
          <Text style={styles.instructionText}>
            • Dùng <Text style={{ fontWeight: 'bold', color: Colors.primary }}>=</Text> hoặc <Text style={{ fontWeight: 'bold', color: Colors.primary }}>/</Text> cho từ đồng nghĩa (car = auto)
          </Text>
        </View>
      </View>

      <View style={styles.headerRow}>
        <Text style={styles.label}>Từ vựng</Text>
      </View>

      <TextInput
        style={[styles.input, (!!synonymError || isDuplicate) && { borderColor: '#F44336' }]}
        placeholder="VD: Environment = Setting"
        placeholderTextColor="#B0BEC5"
        value={data.targetWord}
        onChangeText={(text) => handleCheckSynonymInput(text.replace(/\//g, ' = '))}
      />

      {spellingWarning ? (
        <TouchableOpacity 
          style={styles.warningContainer}
          onPress={() => {
            onChange('targetWord', spellingWarning);
            setSpellingWarning('');
          }}
        >
          <Ionicons name="warning" size={16} color="#F44336" />
          <Text style={styles.warningText}>
            Có vẻ bạn viết sai chính tả? Ý bạn là <Text style={{ textDecorationLine: 'underline', color: Colors.primary }}>{spellingWarning}</Text>? (Nhấn để sửa)
          </Text>
        </TouchableOpacity>
      ) : null}

      {isDuplicate && (
        <Text style={[styles.errorText, { color: '#DC2626' }]}>⚠️ Từ này đã tồn tại trong Topic này!</Text>
      )}

      {isCheckingSynonym && (
        <View style={styles.actionRow}>
          <ActivityIndicator size="small" color="#3B82F6" />
          <Text style={styles.actionText}>Đang kiểm tra đồng nghĩa...</Text>
        </View>
      )}

      {synonymError ? (
        <Text style={styles.errorText}>⚠️ {synonymError}</Text>
      ) : null}

      {/* Synonym Suggestions */}
      {synonymSuggestions.length > 0 && (
        <View style={styles.suggestionBlock}>
          <Text style={styles.suggestionTitle}>📌 Từ đồng nghĩa gợi ý (nhấn để thêm)</Text>
          <View style={styles.chipCloud}>
            {synonymSuggestions.map((s, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.chip}
                onPress={() => {
                  const parts = data.targetWord.split(/[=/;,]+/).map(p => p.trim()).filter(p => p);
                  const baseWord = parts[0];
                  let currentSyns = parts.slice(1);

                  // Strip (Nghĩa) before adding to input
                  const cleanWord = s.split('(')[0].trim();

                  if (!currentSyns.includes(cleanWord)) currentSyns.push(cleanWord);
                  else currentSyns = currentSyns.filter(item => item !== cleanWord);

                  onChange('targetWord', currentSyns.length > 0 ? `${baseWord} = ${currentSyns.join(' = ')}` : baseWord);
                }}
              >
                <Text style={styles.chipText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Word Family Suggestions */}
      {relatedFormsSuggestions.length > 0 && (
        <View style={styles.suggestionBlock}>
          <Text style={styles.suggestionTitle}>🌿 Họ từ (Tham khảo)</Text>
          <View style={styles.chipCloud}>
            {relatedFormsSuggestions.map((rf, idx) => (
              <View key={idx} style={[styles.chip, { backgroundColor: '#FFF3E0', borderColor: '#FFE0B2' }]}>
                <Text style={[styles.chipText, { color: '#E65100' }]}>{rf}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.aiBtn, (!data.targetWord.trim() || !data.nativeMeaning.trim() || !!synonymError) && { opacity: 0.5 }]}
        onPress={handleAIGenerate}
        disabled={isGeneratingAI || !data.targetWord.trim() || !data.nativeMeaning.trim() || !!synonymError}
      >
        {isGeneratingAI ? <ActivityIndicator color="#fff" size="small" /> : (
          <Text style={styles.aiBtnText}>Điền tự động</Text>
        )}
      </TouchableOpacity>

      <View style={styles.row}>
        <View style={{ flex: 3, paddingRight: 6 }}>
          <Text style={styles.label}>Nghĩa</Text>
          <TextInput
            style={styles.input}
            placeholder="VD: Môi trường"
            placeholderTextColor="#B0BEC5"
            value={data.nativeMeaning}
            onChangeText={(v) => onChange('nativeMeaning', v)}
          />
        </View>
        <View style={{ flex: 1, paddingLeft: 6 }}>
          <Text style={styles.label}>Loại</Text>
          <TextInput
            style={styles.input}
            placeholder="N, V..."
            placeholderTextColor="#B0BEC5"
            value={data.type}
            onChangeText={(v) => onChange('type', v)}
          />
        </View>
      </View>

      <Text style={styles.label}>Cách đọc (Pronunciation)</Text>
      <TextInput
        style={styles.input}
        placeholder="VD: /ɪnˈvaɪrənmənt/"
        placeholderTextColor="#B0BEC5"
        value={data.pronunciation}
        onChangeText={(v) => onChange('pronunciation', v)}
      />

      <Text style={styles.label}>Câu ví dụ</Text>
      <TextInput
        style={[styles.input, { minHeight: 60 }]}
        placeholder="VD: Environment is important..."
        placeholderTextColor="#B0BEC5"
        multiline
        value={data.exampleTarget}
        onChangeText={(v) => onChange('exampleTarget', v)}
      />

      <Text style={styles.label}>Dịch nghĩa câu</Text>
      <TextInput
        style={[styles.input, { minHeight: 60 }]}
        placeholder="VD: Môi trường thì quan trọng..."
        placeholderTextColor="#B0BEC5"
        multiline
        value={data.exampleNative}
        onChangeText={(v) => onChange('exampleNative', v)}
      />
      
      <Text style={styles.label}>Họ từ (Word Family)</Text>
      <TextInput
        style={styles.input}
        placeholder="VD: Environmentally, Environmentalist (N, V, Adj...)"
        placeholderTextColor="#B0BEC5"
        value={data.relatedForms}
        onChangeText={(v) => onChange('relatedForms', v)}
      />

      <Text style={styles.label}>Ghi chú / Mô tả</Text>
      <TextInput
        style={[styles.input, { minHeight: 80 }]}
        placeholder="VD: Nhấn trọng âm ở âm tiết 2..."
        placeholderTextColor="#B0BEC5"
        multiline
        value={data.description}
        onChangeText={(v) => onChange('description', v)}
      />

      <Text style={styles.label}>Ảnh minh họa</Text>
      <View style={styles.imageSection}>
        <TouchableOpacity
          style={styles.imagePicker}
          onPress={handlePickImage}
          activeOpacity={0.8}
        >
          {renderImageArea()}
        </TouchableOpacity>
      </View>

      {showSaveButton && onSave && (
        <View style={onDelete ? styles.buttonRow : null}>
          {onDelete && (
            <TouchableOpacity
              style={[styles.deleteBtnAlt, isSaving && { opacity: 0.5 }]}
              onPress={onDelete}
              disabled={isSaving}
            >
              <Ionicons name="trash-outline" size={20} color="#F44336" />
              <Text style={styles.deleteBtnTextAlt}>Xóa</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.saveBtn, onDelete && { flex: 2, marginTop: 0 }]}
            onPress={onSave}
            disabled={isSaving}
          >
            {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{onDelete ? 'Lưu từ' : 'Lưu thay đổi'}</Text>}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  formCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Shadows.standard,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
    marginBottom: 6,
  },
  hint: {
    fontSize: 11,
    color: '#64748B',
    fontStyle: 'italic',
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: Radius.input,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 15,
    color: '#1E293B',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#3B82F6',
    marginLeft: 8,
  },
  errorText: {
    color: '#F44336',
    fontSize: 13,
    marginVertical: 8,
    fontWeight: '600',
  },
  instructionBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FEF3C7',
    marginBottom: 10,
    gap: 8,
  },
  instructionText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 18,
    fontWeight: '500',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 10,
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    gap: 6,
  },
  warningText: {
    color: '#F44336',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  suggestionBlock: {
    marginVertical: 10,
  },
  suggestionTitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
    fontWeight: '600',
  },
  chipCloud: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  chipText: {
    color: '#15803D',
    fontSize: 13,
    fontWeight: '600',
  },
  aiBtn: {
    backgroundColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: Radius.button,
    marginVertical: 16,
    gap: 8,
    ...Shadows.standard,
  },
  aiBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
  },
  imagePicker: {
    borderRadius: 24,
    height: 180,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    flex: 1,
    marginTop: 6,
  },
  imageSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 15,
  },
  imagePlaceholder: {
    alignItems: 'center',
  },
  imagePlaceholderText: {
    color: '#94A3B8',
    marginTop: 6,
    fontSize: 13,
    fontWeight: '500',
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    height: 60,
    borderRadius: Radius.button,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    ...Shadows.standard,
  },
  saveBtnText: {
    color: '#fff',
    fontWeight: '800',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    alignItems: 'center',
  },
  deleteBtnAlt: {
    flex: 1,
    height: 60,
    borderRadius: Radius.button,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    ...Shadows.standard,
  },
  deleteBtnTextAlt: {
    color: '#F44336',
    fontWeight: '700',
    fontSize: 15,
  },
});
