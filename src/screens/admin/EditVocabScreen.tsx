import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, StatusBar, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from 'react-native';
import { Text } from "../../components/common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import { VocabForm } from '../../components/VocabForm';
import { useTheme } from '../../contexts/ThemeContext';
import { useAlert } from '../../contexts/AlertContext';
import { useAuthStore } from '../../store/authStore';
import { useVocabEditStore } from '../../store/vocabEditStore';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';

export const EditVocabScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const { showAlert } = useAlert();
  const { token, user } = useAuthStore();
  const removeFlaggedVocab = useVocabEditStore((state: any) => state.removeFlaggedVocab);
  const { vocabId, initialData, topicId } = route.params;

  const [formData, setFormData] = useState({
    targetWord: initialData?.targetWord || '',
    nativeMeaning: initialData?.nativeMeaning || '',
    type: initialData?.type || 'noun',
    pronunciation: initialData?.pronunciation || '',
    exampleTarget: initialData?.exampleTarget || '',
    exampleNative: initialData?.exampleNative || '',
    imageUri: initialData?.imageUrl || null,
    description: initialData?.description || '',
  });

  const [isSaving, setIsSaving] = useState(false);

  const handleFieldChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDelete = async () => {
    Alert.alert(
      'Xác nhận',
      'Bạn có chắc chắn muốn xóa từ vựng này khỏi topic không?',
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Xóa', 
          style: 'destructive',
          onPress: async () => {
            setIsSaving(true);
            try {
              const res = await axios.delete(`${ENDPOINTS.API_URL}/vocabulary/${vocabId}`, {
                headers: { Authorization: `Bearer ${token}` }
              });

              if (res.data.success) {
                showAlert('Thành công', 'Đã xóa từ vựng!', 'success', () => {
                  navigation.goBack();
                });
              }
            } catch (err: any) {
              showAlert('Lỗi', err.response?.data?.message || 'Không thể xóa từ vựng lúc này.', 'error');
              setIsSaving(false);
            }
          }
        }
      ]
    );
  };

  const handleSave = async () => {
    if (!formData.targetWord.trim()) return showAlert('Lỗi', 'Tên từ vựng không được để trống', 'error');
    
    setIsSaving(true);
    try {
      const data = new FormData();
      data.append('target_word', formData.targetWord.trim());

      data.append('native_meaning', formData.nativeMeaning);
      data.append('type', formData.type);
      data.append('pronunciation', formData.pronunciation);
      data.append('example_target', formData.exampleTarget);
      data.append('example_native', formData.exampleNative);
      data.append('description', formData.description || '');

      if (formData.imageUri && formData.imageUri !== initialData?.imageUrl) {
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

      const res = await axios.patch(`${ENDPOINTS.API_URL}/vocabulary/${vocabId}`, data, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        }
      });

      if (res.data.success) {
        removeFlaggedVocab(vocabId, user?._id);
        showAlert('Thành công', 'Đã cập nhật từ vựng!', 'success', () => {
          navigation.goBack();
        });
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể cập nhật từ vựng lúc này.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors.white }]}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sửa từ vựng</Text>
        <TouchableOpacity style={styles.saveHeaderBtn} onPress={handleSave} disabled={isSaving}>
            {isSaving ? <ActivityIndicator size="small" color={Colors.primary} /> : <Text style={[styles.saveHeaderText, { color: Colors.primary }]}>Lưu</Text>}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView 
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
          <View style={styles.infoBanner}>
             <Ionicons name="information-circle-outline" size={20} color="#64748B" />
             <Text style={styles.infoText}>Chỉnh sửa thông tin từ vựng và sử dụng AI để hoàn thiện tự động.</Text>
          </View>

          <VocabForm 
            data={formData} 
            onChange={handleFieldChange} 
            onSave={handleSave}
            onDelete={handleDelete}
            isSaving={isSaving}
            showSaveButton={true}
          />
          
          
          <View style={{ height: 160 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
  },
  saveHeaderBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  saveHeaderText: {
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    padding: 20,
  },
  infoBanner: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    paddingVertical: 12,
    gap: 8,
  },
  deleteBtnText: {
    color: '#F44336',
    fontSize: 15,
    fontWeight: '600',
  },
});
