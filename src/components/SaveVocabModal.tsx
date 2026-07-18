import React, { useState, useEffect } from 'react';
import {
  Modal, View, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView,
  KeyboardAvoidingView, Platform
} from 'react-native';
import { Text } from "./common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { useAlert } from '../contexts/AlertContext';
import { ENDPOINTS } from '../constants/endpoints';
import { useSettingsStore } from '../store/settingsStore';
import { useTheme } from '../contexts/ThemeContext';
import { VocabForm } from './VocabForm';

export const SaveVocabModal = ({ visible, onClose, initialData, isEditMode = false, vocabId, onSuccess }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const token = useAuthStore(state => state.token);
  
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    targetWord: '',
    nativeMeaning: '',
    type: 'noun',
    pronunciation: '',
    exampleTarget: '',
    exampleNative: '',
    relatedForms: '',
    imageUri: null as string | null,
  });
  
  const [isSaving, setIsSaving] = useState(false);
  const { learningLanguage } = useSettingsStore();

  useEffect(() => {
    if (visible && token) {
      if (!isEditMode) fetchTopics();
      
      if (initialData) {
        setFormData({
            targetWord: initialData.targetWord + (initialData.synonym ? ` = ${initialData.synonym}` : ''),
            nativeMeaning: initialData.nativeMeaning || '',
            type: initialData.type || 'noun',
            pronunciation: initialData.pronunciation || '',
            exampleTarget: initialData.exampleTarget || initialData.example_target || '',
            exampleNative: initialData.exampleNative || initialData.example_native || '',
            relatedForms: initialData.relatedForms || initialData.related_forms || '',
            imageUri: initialData.imageUrl || initialData.image_url || null,
        });
      } else {
        setFormData({
            targetWord: '', nativeMeaning: '', type: 'noun', 
            pronunciation: '', exampleTarget: '', exampleNative: '',
            relatedForms: '',
            imageUri: null,
        });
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

  const handleFieldChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!formData.targetWord.trim()) return showAlert('Chú ý', 'Vui lòng nhập từ mới.', 'error');
    if (!isEditMode && !selectedTopicId) return showAlert('Chú ý', 'Vui lòng chọn hoặc tạo Topic để lưu.', 'error');

    setIsSaving(true);
    try {
      const data = new FormData();
      if (!isEditMode) data.append('topic_id', selectedTopicId as string);
      
      const wordParts = formData.targetWord.split(/[=/]/).map(p => p.trim());
      data.append('target_word', wordParts[0]);
      if (wordParts.length > 1) {
          data.append('synonym', wordParts.slice(1).join(', '));
      }

      data.append('native_meaning', formData.nativeMeaning);
      data.append('type', formData.type);
      data.append('pronunciation', formData.pronunciation);
      data.append('example_target', formData.exampleTarget);
      data.append('example_native', formData.exampleNative);
      data.append('related_forms', formData.relatedForms);

      if (formData.imageUri && (!initialData || formData.imageUri !== initialData.imageUrl)) {
        if (formData.imageUri.startsWith('http')) {
          // If it's a remote URL from AI/Web, send it as a string field
          data.append('image_url', formData.imageUri);
        } else {
          // If it's a local file from internal picker, send it as a file object
          const fileName = formData.imageUri.split('/').pop() || 'vocab.jpg';
          const fileType = fileName.split('.').pop() || 'jpeg';
          data.append('image', {
            uri: Platform.OS === 'ios' ? formData.imageUri.replace('file://', '') : formData.imageUri,
            name: fileName,
            type: `image/${fileType}`
          } as any);
        }
      }

      const res = isEditMode
        ? await axios.patch(`${ENDPOINTS.API_URL}/vocabulary/${vocabId}`, data, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
          })
        : await axios.post(`${ENDPOINTS.API_URL}/vocabulary`, data, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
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
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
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
              <View style={{ marginBottom: 20 }}>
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
              </View>
            )}

            <VocabForm 
                data={formData}
                onChange={handleFieldChange}
                onSave={handleSave}
                isSaving={isSaving}
                showSaveButton={true}
            />
            
            <View style={{ height: 40 }} />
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
    maxHeight: '90%',
    minHeight: '60%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
  },
  closeBtn: {
    padding: 4,
  },
  formContent: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  topicScroll: {
    paddingVertical: 4,
  },
  topicPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  topicPillActive: {
    backgroundColor: '#FFDE38',
    borderColor: '#FFDE38',
  },
  topicPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  topicPillTextActive: {
    color: '#000',
  },
  warningText: {
    color: '#F44336',
    fontSize: 13,
    fontStyle: 'italic',
  }
});
