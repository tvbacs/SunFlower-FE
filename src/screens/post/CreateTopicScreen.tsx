import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useRef, useEffect } from 'react';
import { Text, TextInput } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, StatusBar, ScrollView, ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Dimensions, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HeaderButton } from '../../components/common/HeaderButton';
import { useAuthStore } from '../../store/authStore';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';

import { VocabForm } from '../../components/VocabForm';

const { width } = Dimensions.get('window');

export const CreateTopicScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const token = useAuthStore(state => state.token);
  const { existingTopicId, existingTopicName, initialFolderId } = route?.params || {};
  
  // Step 1: Topic Info
  const [topicName, setTopicName] = useState(existingTopicName || '');
  const [topicDesc, setTopicDesc] = useState('');
  const [step, setStep] = useState(existingTopicId ? 2 : 1);
  const [isCreatingTopic, setIsCreatingTopic] = useState(false); // Can be reused for final save
  const [createdTopicId, setCreatedTopicId] = useState<string | null>(existingTopicId || null);
  const [folders, setFolders] = useState<any[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(initialFolderId || null);

  const scrollRef = useRef<ScrollView>(null);

  const initialForm = {
    targetWord: '', 
    nativeMeaning: '', 
    type: 'noun', 
    pronunciation: '', 
    exampleTarget: '', 
    exampleNative: '', 
    imageUri: null as string | null, 
    synonym: '',
    relatedForms: '',
    description: ''
  };
  const [forms, setForms] = useState([{...initialForm}]);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isQuickImportVisible, setQuickImportVisible] = useState(false);
  const [quickImportText, setQuickImportText] = useState('');
  const [isProcessingBulk, setIsProcessingBulk] = useState(false);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [saveProgress, setSaveProgress] = useState({ current: 0, total: 0 });
  const [topicVocabs, setTopicVocabs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');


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

  useEffect(() => {
    if (token) {
      fetchFolders();
    }
    if (createdTopicId && token) {
      fetchExistingVocabs();
    }
  }, [createdTopicId, token]);

  const fetchFolders = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/folders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setFolders(data.data);
      }
    } catch (err) {
      console.log('Error fetching folders', err);
    }
  };

  const fetchExistingVocabs = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/vocabulary?topic_id=${createdTopicId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setTopicVocabs(data.data);
      }
    } catch (err) {
      console.log('Error fetching existing vocabs', err);
    }
  };

  const updateForm = (idx: number, field: string, value: any) => {
    const newForms = [...forms];
    (newForms[idx] as any)[field] = value;
    setForms(newForms);
  };

  const handleFieldChange = (idx: number, field: string, value: any) => {
    updateForm(idx, field, value);
  };


  const handleQuickImport = async () => {
    const rawWords = quickImportText.split(',').map((w: any) => w.trim()).filter((w: any) => w.length > 0);
    if (rawWords.length === 0) return showAlert('Lỗi', 'Không tìm thấy từ vựng nào hợp lệ', 'error');
    if (rawWords.length > 20) return showAlert('Lỗi', 'Vui lòng nhập tối đa 20 từ mỗi lần để đảm bảo Hệ thống không bị quá tải', 'error');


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
            if (aiData.description) currentForms[globalIdx].description = aiData.description;
            
            // Handle synonyms and related forms in bulk
            if (aiData.synonyms_list && aiData.synonyms_list.length > 0) {
              currentForms[globalIdx].synonym = aiData.synonyms_list.join(', ');
            }
            if (aiData.related_forms_list && aiData.related_forms_list.length > 0) {
              currentForms[globalIdx].relatedForms = aiData.related_forms_list.join(', ');
            }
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
    showAlert('Thành công', `Hệ thống đã hoàn tất phân tích ${total} từ!`, 'success');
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
          language: learningLanguage,
          folder_id: selectedFolderId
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
        
        const wordParts = f.targetWord.split(/[=/]/).map(p => p.trim());
        formData.append('target_word', wordParts[0]);
        if (wordParts.length > 1) {
            formData.append('synonym', wordParts.slice(1).join(', '));
        }

        formData.append('native_meaning', f.nativeMeaning);
        formData.append('type', f.type);
        formData.append('pronunciation', f.pronunciation);
        formData.append('example_target', f.exampleTarget);
        formData.append('example_native', f.exampleNative);
        formData.append('description', f.description || '');

        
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
    const newForms = [...forms, {...initialForm}];
    setForms(newForms);
    
    // Tự động vuốt sang phải
    setTimeout(() => {
      scrollRef.current?.scrollTo({ x: (newForms.length - 1) * (width - 40), animated: true });
    }, 100);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <HeaderButton type="close" onPress={() => navigation.goBack()} />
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

              {folders.length > 0 && (
                <>
                  <Text style={styles.label}>Thêm vào Thư mục (Tùy chọn)</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    <TouchableOpacity 
                      style={[
                        styles.folderChip, 
                        !selectedFolderId && { backgroundColor: Colors.primary, borderColor: Colors.primary }
                      ]}
                      onPress={() => setSelectedFolderId(null)}
                    >
                      <Text style={[styles.folderChipText, !selectedFolderId && { color: '#FFF' }]}>Không nhóm</Text>
                    </TouchableOpacity>
                    {folders.map(f => (
                      <TouchableOpacity 
                        key={f._id}
                        style={[
                          styles.folderChip, 
                          selectedFolderId === f._id && { backgroundColor: Colors.primary, borderColor: Colors.primary }
                        ]}
                        onPress={() => setSelectedFolderId(f._id)}
                      >
                        <Text style={[styles.folderChipText, selectedFolderId === f._id && { color: '#FFF' }]}>{f.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}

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
            <View style={stepContainerStyles.stepContainer}>
              <View style={stepContainerStyles.stepHeader}>
                <View style={stepContainerStyles.stepBadge}><Text style={stepContainerStyles.stepBadgeText}>2</Text></View>
                <Text style={stepContainerStyles.stepTitle}>Thêm từ vựng</Text>
              </View>

              <Text style={{ fontSize: 16, fontWeight: '600', color: Colors.text, marginBottom: 16 }}>
                Topic:  <Text style={{ color: Colors.primary }}>{topicName}</Text>
              </Text>

              {/* TÌM KIẾM TỪ HIỆN CÓ */}
              <View style={{ marginBottom: 20 }}>
                <View style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  backgroundColor: '#F1F5F9', 
                  borderRadius: 20, 
                  paddingHorizontal: 15,
                  borderWidth: 1,
                  borderColor: searchQuery ? Colors.primary : '#E2E8F0'
                }}>
                  <Ionicons name="search" size={20} color="#64748B" />
                  <TextInput
                    style={{ flex: 1, height: 50, paddingLeft: 10, fontSize: 15 }}
                    placeholder="Tìm kiếm từ trong Topic này..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery !== '' && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={20} color="#64748B" />
                    </TouchableOpacity>
                  )}
                </View>

                {searchQuery !== '' && (
                  <View style={{ 
                    marginTop: 8, 
                    backgroundColor: '#FFF', 
                    borderRadius: 16, 
                    padding: 8,
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    maxHeight: 200,
                    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 }, default: { elevation: 2
                  }}>
                    {topicVocabs.filter(v => 
                      v.target_word.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      v.native_meaning.toLowerCase().includes(searchQuery.toLowerCase())
                    ).length > 0 ? (
                      topicVocabs
                        .filter(v => 
                          v.target_word.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          v.native_meaning.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .slice(0, shadowColor: '#000' } }), 5)
                        .map((v, i) => (
                          <View key={i} style={{ 
                            padding: 12,
                            borderBottomWidth: i === 4 ? 0 : 1,
                            borderBottomColor: '#F1F5F9'
                          }}>
                            <Text style={{ fontWeight: '700', color: '#1E293B', fontSize: 16 }}>{v.target_word}</Text>
                            <Text style={{ color: '#64748B', marginTop: 4, fontSize: 14 }}>{v.native_meaning}</Text>
                          </View>
                        ))
                    ) : (
                      <Text style={{ textAlign: 'center', padding: 10, color: '#94A3B8', fontStyle: 'italic' }}>Không tìm thấy từ này trong Topic.</Text>
                    )}
                  </View>
                )}
              </View>

              {isProcessingBulk && (
                <View style={{ backgroundColor: '#E3F2FD', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                  <Text style={{ color: '#1E88E5', fontWeight: '700', marginBottom: 8 }}>Hệ thống đang phân tích hàng loạt ({bulkProgress}%)...</Text>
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
                  ref={scrollRef}
                  horizontal 
                  pagingEnabled 
                  showsHorizontalScrollIndicator={false}
                  onScroll={handleScroll}
                  scrollEventThrottle={16}
                >
                  {forms.map((form, idx) => (
                    <View key={idx} style={{ width: width - 40 }}>
                      <VocabForm 
                        data={form as any} 
                        onChange={(field, val) => handleFieldChange(idx, field, val)} 
                        existingVocabs={topicVocabs}
                      />
                    </View>
                  ))}

                </ScrollView>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12, marginBottom: 8 }}>
                {forms.map((_, i) => (
                  <View 
                    key={i} 
                    style={{ 
                      width: 8, height: 8, borderRadius: 4, 
                      backgroundColor: i === activeIndex ? Colors.primary : '#DDD',
                      marginHorizontal: 4
                    }} 
                  />
                ))}
              </View>

              {/* Removed swipe hint */}

              <TouchableOpacity style={styles.addMoreBtn} onPress={handleAddMore}>
                <Ionicons name="add-circle" size={24} color="#1E88E5" />
                <Text style={styles.addMoreBtnText}>Thêm 1 từ nữa (Hiện: {forms.length} từ)</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.addMoreBtn, { flexDirection: 'row', backgroundColor: '#FFF3E0', borderColor: '#FF9800', marginTop: 12, justifyContent: 'center', alignItems: 'center' }]} onPress={() => setQuickImportVisible(true)} disabled={isProcessingBulk || isSavingAll}>
                  <Ionicons name="add-circle" size={24} color="#FF9800" style={{ marginRight: 8 }} />
                  <Text style={[styles.addMoreBtnText, { color: '#FF9800', textAlign: 'center' }]}>Thêm nhiều từ 1 lần</Text>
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
              <View style={{ height: 100 }} />
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      {/* QUICK IMPORT MODAL */}
      <Modal visible={isQuickImportVisible} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 60, minHeight: 400 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: Colors.text }}>Thêm Nhiều Từ</Text>
              <TouchableOpacity onPress={() => setQuickImportVisible(false)}>
                <Ionicons name="close" size={28} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={{ color: Colors.textSecondary, marginBottom: 12 }}>Dán danh sách các từ mới cần học, cách nhau bằng dấu phẩy (,). Hệ thống sẽ tự động phân tích và điền tối đa 20 từ mỗi lần!</Text>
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
              <Text style={{ color: '#000', fontSize: 16, fontWeight: '700' }}>Phân Tích</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const stepContainerStyles = StyleSheet.create({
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
    backgroundColor: '#3B82F6', // Dummy color, will be overridden or used as base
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
    color: '#1E293B',
  },
});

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
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    marginBottom: 4,
  },
  folderChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  folderChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 24,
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
    height: 56,
    borderRadius: 24,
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
    borderRadius: 24,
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
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5 }, default: { elevation: 2, shadowColor: '#000' } }),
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
    paddingVertical: 16,
    borderRadius: 24,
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
    height: 60,
    borderRadius: 24,
    alignItems: 'center',
  },
  doneBtnText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 16,
  },
});
