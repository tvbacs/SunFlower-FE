import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, ScrollView,
  KeyboardAvoidingView, Platform, Image
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { useAlert } from '../contexts/AlertContext';
import { ENDPOINTS } from '../constants/endpoints';
import { useSettingsStore } from '../store/settingsStore';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../contexts/ThemeContext';

export const SaveVocabModal = ({ visible, onClose, initialData, isEditMode = false, vocabId, onSuccess }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const token = useAuthStore(state => state.token);
  
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  
  const [targetWord, setWordEn] = useState('');
  const [nativeMeaning, setWordVi] = useState('');
  const [type, setType] = useState('noun');
  const [pronunciation, setPronunciation] = useState('');
  const [exampleTarget, setExampleEn] = useState('');
  const [exampleNative, setExampleVi] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { learningLanguage } = useSettingsStore();

  useEffect(() => {
    if (visible && token) {
      if (!isEditMode) fetchTopics();
      
      if (initialData) {
        setWordEn(initialData.targetWord + (initialData.synonym ? ` = ${initialData.synonym}` : ''));
        setWordVi(initialData.nativeMeaning || '');
        setType(initialData.type || 'noun');
        setPronunciation(initialData.pronunciation || '');
        setExampleEn(initialData.exampleTarget || '');
        setExampleVi(initialData.exampleNative || '');
        setImageUri(initialData.imageUrl || null);
      } else {
        setWordEn(''); setWordVi(''); setType('noun'); 
        setPronunciation(''); setExampleEn(''); setExampleVi('');
        setImageUri(null);
      }
    }
  }, [visible, token, initialData, isEditMode]);

  const fetchTopics = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/topics`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { lang: learningLanguage }
      });
      if (data.success) {
        setTopics(data.data);
        if (data.data.length > 0 && !selectedTopicId) {
          setSelectedTopicId(data.data[0]._id);
        }
      }
    } catch (err) {
      console.log('Error fetching topics', err);
    }
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      showAlert('Lỗi', 'Không thể chọn ảnh, vui lòng thử lại', 'error');
    }
  };

  const handleAIGenerate = async () => {
    if (!targetWord.trim()) return showAlert('Chú ý', 'Vui lòng nhập từ tiếng Anh trước khi dùng AI.', 'error');
    setIsGeneratingAI(true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/ai-generate`, {
        target_word: targetWord
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        const aiData = res.data.data;
        if (aiData.error) {
          showAlert('Từ vựng không hợp lệ', aiData.error, 'error');
          return;
        }
        if (aiData.native_meaning) setWordVi(aiData.native_meaning);
        if (aiData.type) setType(aiData.type);
        if (aiData.pronunciation) setPronunciation(aiData.pronunciation);
        if (aiData.example_target) setExampleEn(aiData.example_target);
        if (aiData.example_native) setExampleVi(aiData.example_native);
      }
    } catch (err: any) {
      showAlert('Lỗi', 'Không thể tạo dữ liệu AI', 'error');
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleSave = async () => {
    if (!isEditMode && !selectedTopicId) return showAlert('Lỗi', 'Vui lòng chọn 1 Topic để lưu', 'error');
    if (!targetWord.trim() || !nativeMeaning.trim()) return showAlert('Lỗi', 'Vui lòng nhập từ gốc và nghĩa', 'error');
    
    setIsSaving(true);
    try {
      const formData = new FormData();
      if (!isEditMode && selectedTopicId) {
        formData.append('topic_id', selectedTopicId);
      }
      formData.append('target_word', targetWord);
      formData.append('native_meaning', nativeMeaning);
      formData.append('type', type);
      formData.append('pronunciation', pronunciation);
      formData.append('example_target', exampleTarget);
      formData.append('example_native', exampleNative);

      if (imageUri && !imageUri.startsWith('http')) {
        const filename = imageUri.split('/').pop() || 'image.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const typeMatch = match ? `image/${match[1]}` : `image/jpeg`;
        
        formData.append('image', {
          uri: Platform.OS === 'android' ? imageUri : imageUri.replace('file://', ''),
          name: filename,
          type: typeMatch,
        } as any);
      }
      
      const res = isEditMode
        ? await axios.patch(`${ENDPOINTS.API_URL}/vocabulary/${vocabId}`, formData, {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            }
          })
        : await axios.post(`${ENDPOINTS.API_URL}/vocabulary`, formData, {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            }
          });

      if (res.data.success) {
        showAlert('Thành công', isEditMode ? 'Đã cập nhật từ vựng!' : 'Đã lưu từ vựng vào Topic!', 'success');
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể lưu từ', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>{isEditMode ? "Sửa Từ Vựng" : "Lưu Từ Vựng"}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formContent} showsVerticalScrollIndicator={false}>
            {!isEditMode && (
              <>
                <Text style={styles.label}>Lưu vào Topic nào?</Text>
                {topics.length === 0 ? (
                  <Text style={styles.warningText}>Bạn chưa có Topic nào. Hãy tạo Topic trước nhé!</Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topicScroll}>
                    {topics.map(t => (
                      <TouchableOpacity 
                        key={t._id} 
                        style={[styles.topicPill, selectedTopicId === t._id && styles.topicPillActive]}
                        onPress={() => setSelectedTopicId(t._id)}
                      >
                        <Text style={[styles.topicPillText, selectedTopicId === t._id && styles.topicPillTextActive]}>
                          {t.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </>
            )}

            <Text style={styles.label}>Ảnh minh hoạ</Text>
            <TouchableOpacity style={styles.imageUploadBtn} onPress={handlePickImage}>
              {imageUri ? (
                <>
                  <Image source={{ uri: imageUri }} style={styles.uploadedImage} />
                  <View style={styles.changeImageOverlay}>
                    <Ionicons name="camera" size={20} color="#fff" />
                    <Text style={{color: "#fff", fontSize: 12, fontWeight: '600'}}>Đổi ảnh</Text>
                  </View>
                </>
              ) : (
                <>
                  <Ionicons name="image-outline" size={32} color="#B0BEC5" />
                  <Text style={styles.imageUploadText}>Chọn ảnh từ thư viện</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 8, marginTop: 12 }}>
              <Text style={[styles.label, { marginBottom: 0, marginTop: 0 }]}>Từ gốc (Tiếng Anh)</Text>
              <Text style={{ fontSize: 12, color: '#888', fontStyle: 'italic' }}>Mẹo: car = auto (từ đồng nghĩa)</Text>
            </View>
            
            <TextInput
              style={[styles.input, { width: '100%', marginBottom: 12 }]}
              placeholder="VD: Environment = Setting"
              placeholderTextColor="#B0BEC5"
              value={targetWord}
              onChangeText={setWordEn}
            />
            
            <TouchableOpacity style={[styles.aiBtn, { width: '100%', justifyContent: 'center' }]} onPress={handleAIGenerate} disabled={isGeneratingAI}>
              {isGeneratingAI ? <ActivityIndicator color="#fff" size="small" /> : (
                <>
                  <Ionicons name="sparkles" size={16} color="#fff" />
                  <Text style={styles.aiBtnText}>Điền tự động</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 6 }}>
                <Text style={styles.label}>Nghĩa (Tiếng Việt)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="VD: Môi trường"
                  placeholderTextColor="#B0BEC5"
                  value={nativeMeaning}
                  onChangeText={setWordVi}
                />
              </View>
              <View style={{ flex: 1, paddingLeft: 6 }}>
                <Text style={styles.label}>Từ loại</Text>
                <TextInput
                  style={styles.input}
                  placeholder="VD: noun"
                  placeholderTextColor="#B0BEC5"
                  value={type}
                  onChangeText={setType}
                />
              </View>
            </View>

            <Text style={styles.label}>Cách đọc (Pronunciation)</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: /ɪnˈvaɪrənmənt/"
              placeholderTextColor="#B0BEC5"
              value={pronunciation}
              onChangeText={setPronunciation}
            />

            <Text style={styles.label}>Câu ví dụ (Vi / En)</Text>
            <TextInput
              style={[styles.input, { minHeight: 60, marginBottom: 8 }]}
              placeholder="Tiếng Anh..."
              placeholderTextColor="#B0BEC5"
              multiline
              value={exampleTarget}
              onChangeText={setExampleEn}
            />
            <TextInput
              style={[styles.input, { minHeight: 60 }]}
              placeholder="Tiếng Việt..."
              placeholderTextColor="#B0BEC5"
              multiline
              value={exampleNative}
              onChangeText={setExampleVi}
            />

            <TouchableOpacity 
              style={[styles.primaryBtn, (!isEditMode && (!selectedTopicId || topics.length === 0)) && styles.disabledBtn]} 
              onPress={handleSave}
              disabled={isSaving || (!isEditMode && (!selectedTopicId || topics.length === 0))}
            >
              {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>{isEditMode ? "Cập nhật" : "Lưu Từ Vựng"}</Text>}
            </TouchableOpacity>
            
            <View style={{ height: 30 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  closeBtn: {
    padding: 4,
  },
  formContent: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
    marginTop: 12,
  },
  warningText: {
    color: '#FF9800',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  topicScroll: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  topicPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  topicPillActive: {
    backgroundColor: '#E3F2FD',
    borderColor: Colors.primary,
  },
  topicPillText: {
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  topicPillTextActive: {
    color: Colors.primary,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    marginBottom: 4,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  aiBtn: {
    backgroundColor: '#000',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 12,
    gap: 6,
  },
  aiBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  disabledBtn: {
    backgroundColor: '#ccc',
  },
  imageUploadBtn: {
    height: 120,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    overflow: 'hidden',
  },
  imageUploadText: {
    marginTop: 8,
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  changeImageOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  }
});
