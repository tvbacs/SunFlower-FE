import React, { useState } from 'react';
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
}

interface VocabFormProps {
  data: VocabFormData;
  onChange: (field: keyof VocabFormData, value: any) => void;
  onSave?: () => void;
  isSaving?: boolean;
  showSaveButton?: boolean;
}

export const VocabForm = ({ data, onChange, onSave, isSaving, showSaveButton = false }: VocabFormProps) => {
  const { Colors } = useTheme();
  const { token } = useAuthStore();
  const { learningLanguage } = useSettingsStore();
  const { showAlert } = useAlert();
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isCheckingSynonym, setIsCheckingSynonym] = useState(false);
  const [synonymError, setSynonymError] = useState('');
  const [synonymSuggestions, setSynonymSuggestions] = useState<string[]>([]);
  const [relatedFormsSuggestions, setRelatedFormsSuggestions] = useState<string[]>([]);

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

    const parts = text.split('=').map(p => p.trim());
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      setSynonymSuggestions([]);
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

      if (res.data.success) {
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
      const wordOnly = data.targetWord.includes('=') ? data.targetWord.split('=')[0].trim() : data.targetWord;
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/ai-generate`, {
        target_word: wordOnly
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        const aiData = res.data.data;
        onChange('nativeMeaning', aiData.native_meaning || '');
        onChange('type', aiData.type || 'noun');
        onChange('pronunciation', aiData.pronunciation || '');
        onChange('exampleTarget', aiData.example_target || '');
        onChange('exampleNative', aiData.example_native || '');
        
        // Cập nhật các gợi ý để user chọn nhanh
        if (aiData.synonyms_list) setSynonymSuggestions(aiData.synonyms_list);
        if (aiData.related_forms_list) setRelatedFormsSuggestions(aiData.related_forms_list);
        
        if (aiData.image_url) onChange('imageUri', aiData.image_url);
      }
    } catch (err) {
      showAlert('Lỗi', 'Không thể điền tự động lúc này. Hãy thử nhập tay nhé!', 'error');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  return (
    <View style={styles.formCard}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Từ vựng</Text>
        <Text style={styles.hint}>Mẹo: car = auto (đồng nghĩa)</Text>
      </View>
      
      <TextInput
        style={[styles.input, !!synonymError && { borderColor: '#F44336' }]}
        placeholder="VD: Environment = Setting"
        placeholderTextColor="#B0BEC5"
        value={data.targetWord}
        onChangeText={handleCheckSynonymInput}
      />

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
                  const parts = data.targetWord.split('=').map(p => p.trim()).filter(p => p);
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
        style={[styles.aiBtn, (!data.targetWord.trim() || !!synonymError) && { opacity: 0.5 }]} 
        onPress={handleAIGenerate} 
        disabled={isGeneratingAI || !data.targetWord.trim() || !!synonymError}
      >
        {isGeneratingAI ? <ActivityIndicator color="#fff" size="small" /> : (
          <>
            <Ionicons name="sparkles" size={16} color="#fff" />
            <Text style={styles.aiBtnText}>Điền tự động bằng Hệ thống</Text>
          </>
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

      <Text style={styles.label}>Ảnh minh hoạ</Text>
      <TouchableOpacity style={styles.imagePicker} onPress={handlePickImage}>
        {data.imageUri ? (
          <View style={{ position: 'relative', width: '100%', height: '100%' }}>
            <Image source={{ uri: data.imageUri }} style={styles.imagePreview} resizeMode="cover" />
            <TouchableOpacity 
              style={styles.removeImageBtn} 
              onPress={() => onChange('imageUri', null)}
            >
              <Ionicons name="close-circle" size={24} color="#F44336" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={32} color="#94A3B8" />
            <Text style={styles.imagePlaceholderText}>Chạm để chọn ảnh</Text>
          </View>
        )}
      </TouchableOpacity>

      {showSaveButton && onSave && (
        <TouchableOpacity 
          style={styles.saveBtn} 
          onPress={onSave}
          disabled={isSaving}
        >
          {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Lưu thay đổi</Text>}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  formCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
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
    height: 48,
    borderRadius: 12,
    marginVertical: 16,
    gap: 8,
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
    width: '100%',
    height: 140,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    overflow: 'hidden',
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
    backgroundColor: '#FFDE38',
    height: 54,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    shadowColor: '#FFDE38',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '800',
  },
});
