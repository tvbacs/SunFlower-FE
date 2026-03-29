import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, TextInput, ScrollView, ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Dimensions, Modal } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';

const { width } = Dimensions.get('window');

export const CreateTopicScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const token = useAuthStore(state => state.token);
  const { existingTopicId, existingTopicName } = route?.params || {};
  
  // Step 1: Topic Info
  const [topicName, setTopicName] = useState(existingTopicName || '');
  const [topicDesc, setTopicDesc] = useState('');
  const [step, setStep] = useState(existingTopicId ? 2 : 1);
  const [isCreatingTopic, setIsCreatingTopic] = useState(false); // Can be reused for final save
  const [createdTopicId, setCreatedTopicId] = useState<string | null>(existingTopicId || null);

  // Step 2: Add Vocab (Array of forms)
  const initialForm = {
    targetWord: '', nativeMeaning: '', type: 'noun', pronunciation: '', exampleTarget: '', exampleNative: '', imageUri: null as string | null, isGeneratingAI: false, relatedForms: ''
  };
  const [forms, setForms] = useState([{...initialForm}]);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isQuickImportVisible, setQuickImportVisible] = useState(false);
  const [quickImportText, setQuickImportText] = useState('');
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [saveProgress, setSaveProgress] = useState({ current: 0, total: 0 });

  const handleScroll = (e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const index = Math.round(x / (width - 40));
    setActiveIndex(index);
  };
  
  const { learningLanguage } = useSettingsStore();

  const handleCreateTopic = async () => {
    if (!topicName.trim()) return showAlert('Lỗi', 'Vui lòng nhập tên Topic', 'error');
    setStep(2);
  };

  const updateForm = (idx: number, field: string, value: any) => {
    const newForms = [...forms];
    (newForms[idx] as any)[field] = value;
    setForms(newForms);
  };

  const handleAIGenerate = async (idx: number) => {
    const form = forms[idx];
    if (!form.targetWord.trim()) return showAlert('Chú ý', `Vui lòng nhập "Từ vựng (Từ mới)" cho Từ #${idx + 1}`, 'error');
    
    updateForm(idx, 'isGeneratingAI', true);
    try {
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/ai-generate`, {
        target_word: form.targetWord,
        lang: learningLanguage
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        const aiData = res.data.data;
        if (aiData.error) {
          showAlert('Từ vựng không hợp lệ', aiData.error, 'error');
          return;
        }
        const newForms = [...forms];
        if (aiData.native_meaning) newForms[idx].nativeMeaning = aiData.native_meaning;
        if (aiData.type) newForms[idx].type = aiData.type;
        if (aiData.pronunciation) newForms[idx].pronunciation = aiData.pronunciation;
        if (aiData.example_target) newForms[idx].exampleTarget = aiData.example_target;
        if (aiData.example_native) newForms[idx].exampleNative = aiData.example_native;
        if (aiData.related_forms) newForms[idx].relatedForms = aiData.related_forms;
        setForms(newForms);
      }
    } catch (err: any) {
      showAlert('Lỗi AI', err.response?.data?.message || 'Không thể tạo dữ liệu bằng AI', 'error');
    } finally {
      if (idx !== -1) updateForm(idx, 'isGeneratingAI', false);
    }
  };

  const handleQuickImport = async () => {
    const rawWords = quickImportText.split(',').map((w: any) => w.trim()).filter((w: any) => w.length > 0);
    if (rawWords.length === 0) return showAlert('Lỗi', 'Không tìm thấy từ vựng nào hợp lệ', 'error');
    if (rawWords.length > 30) return showAlert('Lỗi', 'Vui lòng nhập tối đa 30 từ mỗi lần để đảm bảo API không bị quá tải', 'error');

    const newForms = rawWords.map((w: any) => ({ ...initialForm, targetWord: w }));
    
    setQuickImportVisible(false);
    setBulkProgress(0);

    const total = rawWords.length;
    let completed = 0;
    
    // Batch processing: call AI for 5 words at a time to avoid overloading
    const batchSize = 5;
    const currentForms = [...newForms];

    for (let i = 0; i < total; i += batchSize) {
      const batch = rawWords.slice(i, i + batchSize);
      
      await Promise.all(batch.map(async (word, bIdx) => {
        const globalIdx = i + bIdx;
        try {
          const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/ai-generate`, {
            target_word: word,
            lang: learningLanguage
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (res.data.success) {
            const aiData = res.data.data;
            if (aiData.native_meaning) currentForms[globalIdx].nativeMeaning = aiData.native_meaning;
            if (aiData.type) currentForms[globalIdx].type = aiData.type;
            if (aiData.pronunciation) currentForms[globalIdx].pronunciation = aiData.pronunciation;
            if (aiData.example_target) currentForms[globalIdx].exampleTarget = aiData.example_target;
            if (aiData.example_native) currentForms[globalIdx].exampleNative = aiData.example_native;
            if (aiData.related_forms) currentForms[globalIdx].relatedForms = aiData.related_forms;
          }
        } catch (e) {
          console.log(`Lỗi AI từ ${word}`, e);
        } finally {
          completed++;
          setBulkProgress(Math.round((completed / total) * 100));
        }
      }));
      setForms([...currentForms]);
    }
    
    setIsProcessingBulk(false);
    setQuickImportText('');
    showAlert('Thành công', `AI đã hoàn tất phân tích ${total} từ!`, 'success');
  };

  const pickImage = async (idx: number) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert('Thông báo', 'Ứng dụng cần quyền truy cập ảnh!', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      updateForm(idx, 'imageUri', result.assets[0].uri);
    }
  };

  const handleSaveAllVocabs = async () => {
    // Validate
    const filledForms = forms.filter(f => f.targetWord.trim() || f.nativeMeaning.trim());
    
    if (filledForms.length === 0) {
      return showAlert('Lỗi', 'Vui lòng thêm ít nhất 1 từ vựng.', 'error');
    }

    const hasIncomplete = filledForms.some(f => !f.targetWord.trim() || !f.nativeMeaning.trim());
    if (hasIncomplete) {
      return showAlert('Lỗi', 'Vui lòng điền đầy đủ từ mới và nghĩa cho các từ đang nhập.', 'error');
    }

    setIsSavingAll(true);
    setSaveProgress({ current: 0, total: filledForms.length });

    try {
      let finalTopicId = createdTopicId;

      if (!finalTopicId) {
        const resTopic = await axios.post(`${ENDPOINTS.API_URL}/topics`, {
          name: topicName,
          description: topicDesc,
          order_index: 0,
          language: learningLanguage
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (resTopic.data.success) {
          finalTopicId = resTopic.data.data._id;
          setCreatedTopicId(finalTopicId);
        } else {
          throw new Error('Không thể tạo Topic trên máy chủ');
        }
      }

      let completedCount = 0;
      // Parallelize word creation for much faster speed
      // We use Promise.all to send all requests together
      await Promise.all(filledForms.map(async (f) => {
        const formData = new FormData();
        formData.append('topic_id', finalTopicId as string);
        formData.append('target_word', f.targetWord);
        formData.append('native_meaning', f.nativeMeaning);
        formData.append('type', f.type);
        formData.append('pronunciation', f.pronunciation);
        formData.append('example_target', f.exampleTarget);
        formData.append('example_native', f.exampleNative);
        
        if (f.imageUri) {
          const fileName = f.imageUri.split('/').pop() || 'photo.jpg';
          const fileType = fileName.split('.').pop() || 'jpeg';
          formData.append('image', {
            uri: Platform.OS === 'ios' ? f.imageUri.replace('file://', '') : f.imageUri,
            name: fileName,
            type: `image/${fileType}`
          } as any);
        }

        await axios.post(`${ENDPOINTS.API_URL}/vocabulary`, formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          }
        });
        
        completedCount++;
        setSaveProgress(prev => ({ ...prev, current: completedCount }));
      }));

      showAlert('Thành công', `Đã lưu thành công ${filledForms.length} từ vựng vào Topic!`, 'success', () => {
        navigation.goBack();
      });
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể lưu từ vựng. Vui lòng thử lại theo từng đợt nhỏ (5-10 từ).', 'error');
    } finally {
      setIsSavingAll(false);
    }
  };

  const handleAddMore = () => {
    setForms([...forms, {...initialForm}]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tạo Topic Học Tập</Text>
        <View style={{ width: 28 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          
          {/* BƯỚC 1: TẠO TOPIC */}
          {step === 1 ? (
            <View style={styles.stepContainer}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}><Text style={styles.stepBadgeText}>1</Text></View>
                <Text style={styles.stepTitle}>Thông tin Topic</Text>
              </View>

              <Text style={styles.label}>Tên Topic</Text>
              <TextInput
                style={styles.input}
                placeholder="Ví dụ: Từ vựng IELTS chủ đề Environment"
                placeholderTextColor="#B0BEC5"
                value={topicName}
                onChangeText={setTopicName}
              />

              <Text style={styles.label}>Mô tả chi tiết</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Mô tả ngắn gọn về những gì bạn sẽ chia sẻ..."
                placeholderTextColor="#B0BEC5"
                multiline
                value={topicDesc}
                onChangeText={setTopicDesc}
              />

              <TouchableOpacity 
                style={[styles.primaryBtn, { marginTop: 24 }]} 
                onPress={handleCreateTopic}
                disabled={isCreatingTopic}
              >
                {isCreatingTopic ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Tạo Topic & Tiếp tục</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            /* BƯỚC 2: THÊM TỪ VỰNG */
            <View style={styles.stepContainer}>
              <View style={styles.stepHeader}>
                <View style={styles.stepBadge}><Text style={styles.stepBadgeText}>2</Text></View>
                <Text style={styles.stepTitle}>Thêm từ vựng</Text>
              </View>

              <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 16 }}>
                Topic:  <Text style={{ color: Colors.primary }}>{topicName}</Text>
              </Text>

              {isProcessingBulk && (
                <View style={{ backgroundColor: '#E3F2FD', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                  <Text style={{ color: '#1E88E5', fontWeight: '700', marginBottom: 8 }}>AI đang phân tích hàng loạt ({bulkProgress}%)...</Text>
                  <View style={{ height: 6, backgroundColor: '#BBDEFB', borderRadius: 3, overflow: 'hidden' }}>
                    <View style={{ width: `${bulkProgress}%`, height: '100%', backgroundColor: '#1E88E5' }} />
                  </View>
                  <Text style={{ color: '#1E88E5', fontSize: 12, marginTop: 8 }}>Vui lòng đợi vài giây, thông tin sẽ từ từ hiện ra.</Text>
                </View>
              )}

              {/* Removed Progress Bar */}

              {/* Danh sách 5-10-15 forms trượt ngang */}
              <View style={{ width: width - 40 }}>
                <ScrollView 
                  horizontal 
                  pagingEnabled 
                  showsHorizontalScrollIndicator={false}
                  onScroll={handleScroll}
                  scrollEventThrottle={16}
                >
                  {forms.map((form, idx) => (
                    <View key={idx} style={[styles.formCard, { width: width - 40 }]}>
                      
                      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 8, marginTop: 12 }}>
                        <Text style={[styles.label, { marginBottom: 0, marginTop: 0 }]}>Từ vựng (Từ mới)</Text>
                        <Text style={{ fontSize: 12, color: '#888', fontStyle: 'italic' }}>Mẹo: car = auto (từ đồng nghĩa)</Text>
                      </View>
                      
                      <TextInput
                        style={[styles.input, { width: '100%', marginBottom: 12 }]}
                        placeholder="VD: Environment = Setting"
                        placeholderTextColor="#B0BEC5"
                        value={form.targetWord}
                        onChangeText={(v) => updateForm(idx, 'targetWord', v)}
                      />
                      
                      <TouchableOpacity style={[styles.aiBtn, { width: '100%', justifyContent: 'center' }]} onPress={() => handleAIGenerate(idx)} disabled={form.isGeneratingAI}>
                        {form.isGeneratingAI ? <ActivityIndicator color="#fff" size="small" /> : (
                          <>
                            <Ionicons name="sparkles" size={16} color="#fff" />
                            <Text style={styles.aiBtnText}>Điền tự động</Text>
                          </>
                        )}
                      </TouchableOpacity>

                      <View style={styles.row}>
                        <View style={{ flex: 1, paddingRight: 6 }}>
                          <Text style={styles.label}>Nghĩa (Bản ngữ)</Text>
                          <TextInput
                            style={styles.input}
                            placeholder="VD: Nghĩa của từ..."
                            placeholderTextColor="#B0BEC5"
                            value={form.nativeMeaning}
                            onChangeText={(v) => updateForm(idx, 'nativeMeaning', v)}
                          />
                        </View>
                        <View style={{ flex: 1, paddingLeft: 6 }}>
                          <Text style={styles.label}>Từ loại</Text>
                          <TextInput
                            style={styles.input}
                            placeholder="VD: noun"
                            placeholderTextColor="#B0BEC5"
                            value={form.type}
                            onChangeText={(v) => updateForm(idx, 'type', v)}
                          />
                        </View>
                      </View>

                      {form.relatedForms ? (
                        <Text style={{ fontSize: 13, color: '#2E7D32', marginTop: 4, fontStyle: 'italic' }}>
                          💡 Họ từ: {form.relatedForms}
                        </Text>
                      ) : null}

                      <Text style={styles.label}>Cách đọc (Pronunciation)</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="VD: /ɪnˈvaɪrənmənt/"
                        placeholderTextColor="#B0BEC5"
                        value={form.pronunciation}
                        onChangeText={(v) => updateForm(idx, 'pronunciation', v)}
                      />

                      <Text style={styles.label}>Câu ví dụ (Từ mới)</Text>
                      <TextInput
                        style={[styles.input, { minHeight: 60 }]}
                        placeholder="VD: Câu ví dụ chứa từ mới..."
                        placeholderTextColor="#B0BEC5"
                        multiline
                        value={form.exampleTarget}
                        onChangeText={(v) => updateForm(idx, 'exampleTarget', v)}
                      />

                      <Text style={styles.label}>Dịch câu ví dụ</Text>
                      <TextInput
                        style={[styles.input, { minHeight: 60 }]}
                        placeholder="VD: Chúng ta phải bảo vệ môi trường."
                        placeholderTextColor="#B0BEC5"
                        multiline
                        value={form.exampleNative}
                        onChangeText={(v) => updateForm(idx, 'exampleNative', v)}
                      />

                      <Text style={styles.label}>Ảnh minh hoạ (Tùy chọn)</Text>
                      <TouchableOpacity style={styles.imagePickerBtn} onPress={() => pickImage(idx)}>
                        {form.imageUri ? (
                          <Image source={{ uri: form.imageUri }} style={styles.previewImage} resizeMode="cover" />
                        ) : (
                          <View style={styles.placeholder}>
                            <Ionicons name="image-outline" size={32} color={Colors.textSecondary} />
                            <Text style={styles.placeholderText}>Chạm để chọn ảnh</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              </View>

              <Text style={{ textAlign: 'center', color: '#999', marginTop: 8 }}>
                Vuốt ngang để điền các từ tiếp theo 👉
              </Text>

              <TouchableOpacity style={styles.addMoreBtn} onPress={handleAddMore}>
                <Ionicons name="add-circle" size={24} color="#1E88E5" />
                <Text style={styles.addMoreBtnText}>Thêm 1 từ nữa (Hiện: {forms.length} từ)</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.addMoreBtn, { backgroundColor: '#FFF3E0', borderColor: '#FF9800', marginTop: 12 }]} onPress={() => setQuickImportVisible(true)} disabled={isProcessingBulk || isSavingAll}>
                <Ionicons name="flash" size={24} color="#FF9800" />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={[styles.addMoreBtnText, { color: '#FF9800', textAlign: 'left' }]}>Nhập nhanh (Dán danh sách)</Text>
                  <Text style={{ fontSize: 11, color: '#F57C00' }}>Mẹo: Thêm 5-10 từ mỗi lượt để tải nhanh nhất</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.doneBtn, { backgroundColor: Colors.primary, borderRadius: 12, marginTop: 40, height: 60, justifyContent: 'center' }]} 
                onPress={handleSaveAllVocabs}
                disabled={isSavingAll || isProcessingBulk}
              >
                {isSavingAll ? (
                  <View style={{ alignItems: 'center' }}>
                    <ActivityIndicator color="#fff" />
                    <Text style={{ color: '#fff', fontSize: 12, marginTop: 4 }}>
                      Đang lưu: {saveProgress.current}/{saveProgress.total} từ...
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.doneBtnText, {color: '#fff'}]}>Hoàn tất & Lưu {forms.length} Từ</Text>
                )}
              </TouchableOpacity>
              <View style={{ height: 40 }} />
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      {/* QUICK IMPORT MODAL */}
      <Modal visible={isQuickImportVisible} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, minHeight: 300 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: Colors.text }}>Nhập Nhanh Bằng AI</Text>
              <TouchableOpacity onPress={() => setQuickImportVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={{ color: Colors.textSecondary, marginBottom: 12 }}>Dán danh sách các từ mới cần học, cách nhau bằng dấu phẩy (,). AI sẽ tự động phân tích và điền toàn bộ!</Text>
            <TextInput
              style={[styles.input, styles.textArea, { marginBottom: 20, backgroundColor: '#F5F5F5' }]}
              placeholder="VD: từ mới 1, từ mới 2, từ mới 3..."
              placeholderTextColor="#B0BEC5"
              multiline
              value={quickImportText}
              onChangeText={setQuickImportText}
            />
            <TouchableOpacity 
              style={{ backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center' }} 
              onPress={handleQuickImport}
            >
              <Text style={{ color: Colors.white, fontSize: 16, fontWeight: '700' }}>Phân Tích Bằng AI</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  closeBtn: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stepContainer: {
    marginBottom: 40,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  stepBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
    marginTop: 12,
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
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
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
  imagePickerBtn: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
  },
  placeholderText: {
    color: Colors.textSecondary,
    marginTop: 6,
    fontSize: 13,
  },
  formCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  vocabBlockTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E88E5',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  addMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E3F2FD',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#90CAF9',
    borderStyle: 'dashed',
    marginTop: 10,
    gap: 8,
  },
  addMoreBtnText: {
    color: '#1E88E5',
    fontWeight: '700',
    fontSize: 16,
  },
  doneBtn: {
    marginTop: 20,
    paddingVertical: 14,
    alignItems: 'center',
  },
  doneBtnText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 16,
  },
});
