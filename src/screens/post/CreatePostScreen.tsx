import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { Text, TextInput } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, StatusBar, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Keyboard } from 'react-native';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import { FillBlankForm } from './components/FillBlankForm';
import { OrderWordsForm } from './components/OrderWordsForm';
import { TranslateForm } from './components/TranslateForm';
import { ImageGuessForm } from './components/ImageGuessForm';
import { useAlert } from '../../contexts/AlertContext';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

type PostType = 'fill_blank' | 'order_words' | 'translate' | 'image_guess';

export const CreatePostScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const [activeTab, setActiveTab] = useState<PostType>('fill_blank');
  const [content, setContent] = useState('');

  // States cho Điền khuyết thiếu
  const [fbQuestion, setFbQuestion] = useState('');
  const [fbOptions, setFbOptions] = useState(['', '', '', '']);
  const [fbCorrectIndex, setFbCorrectIndex] = useState(0);

  // States cho Sắp xếp từ
  const [owQuestion, setOwQuestion] = useState('');
  const [owWords, setOwWords] = useState<string[]>([]);
  const [owOptions, setOwOptions] = useState<string[]>(['', '', '', '']);
  const [owCorrectIndex, setOwCorrectIndex] = useState(0);

  // States cho Dịch câu
  const [tlSource, setTlSource] = useState('');
  const [tlTarget, setTlTarget] = useState('');

  // States cho Hình ảnh
  const [igImageUri, setIgImageUri] = useState<string | null>(null);
  const [igAnswer, setIgAnswer] = useState('');

  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const generateWrongOrders = (correctOrder: string) => {
    const parts = correctOrder.split('-');
    const options = [correctOrder];
    let attempts = 0;
    
    // Fisher-Yates helper
    const shuffleArray = (arr: any[]) => {
      const newArr = [...arr];
      for (let i = newArr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
      }
      return newArr;
    };

    while (options.length < 4 && attempts < 20) {
      attempts++;
      const shuffled = shuffleArray(parts).join('-');
      if (!options.includes(shuffled)) {
        options.push(shuffled);
      }
    }
    while (options.length < 4) options.push(correctOrder); // Fallback

    const finalOptions = shuffleArray(options);
    const correctIdx = finalOptions.indexOf(correctOrder);
    return { finalOptions, correctIdx };
  };

  const handleAiSplit = async () => {
    if (!owQuestion.trim()) return showAlert('Thông báo', 'Vui lòng nhập câu tiếng Anh cần tách trước khi bấm nút AI.', 'warning' as any);
    const token = useAuthStore.getState().token;
    if (!token) return showAlert('Lỗi', 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại', 'error');

    setIsAiLoading(true);
    try {
      const { data } = await axios.post(
        `${ENDPOINTS.API_URL}/posts/split-sentence`,
        { sentence: owQuestion },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (data.success && data.chunks) {
        let newChunks = data.chunks;
        let newOrder = data.order || "1-2-3-4";

        if (data.chunks.length > 0 && data.order) {
          const parts = data.order.split('-');
          let mapped = data.chunks.map((text: string, i: number) => ({ text, oldIndex: (i + 1).toString() }));
          
          // Fisher-Yates shuffle directly on mapped
          for (let i = mapped.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = mapped[i];
            mapped[i] = mapped[j];
            mapped[j] = temp;
          }
          
          newChunks = mapped.map((m: any) => m.text);
          // Re-calculate the correct final order based on where the chunks moved
          newOrder = parts.map((p: string) => {
            const newIndex = mapped.findIndex((m: any) => m.oldIndex === p) + 1;
            return newIndex.toString();
          }).join('-');
        }

        setOwWords(newChunks);
        if (newOrder) {
          const { finalOptions, correctIdx } = generateWrongOrders(newOrder);
          setOwOptions(finalOptions);
          setOwCorrectIndex(correctIdx);
        }
      } else {
        showAlert('Lỗi', 'AI xử lý thất bại, hãy thử lại', 'error');
      }
    } catch (error: any) {
      console.log('AI Split error:', error?.response?.data || error.message);
      showAlert('Lỗi AI', 'Lỗi kết nối với Server AI: ' + (error?.response?.data?.message || 'Vui lòng thử lại sau.'), 'error');
    } finally {
      setIsAiLoading(false);
    }
  };

  const renderTabs = () => (
    <View style={styles.tabsContainer}>
      <TouchableOpacity
        style={[styles.tabBtn, activeTab === 'fill_blank' && styles.tabActive]}
        onPress={() => setActiveTab('fill_blank')}
      >
        <Ionicons
          name="remove-circle-outline"
          size={20}
          color={activeTab === 'fill_blank' ? Colors.white : Colors.textSecondary}
        />
        <Text style={[styles.tabText, activeTab === 'fill_blank' && styles.tabTextActive]}>
          Điền chữ
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.tabBtn, activeTab === 'order_words' && styles.tabActive]}
        onPress={() => setActiveTab('order_words')}
      >
        <Ionicons
          name="reorder-four-outline"
          size={20}
          color={activeTab === 'order_words' ? Colors.white : Colors.textSecondary}
        />
        <Text style={[styles.tabText, activeTab === 'order_words' && styles.tabTextActive]}>
          Sắp xếp
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.tabBtn, activeTab === 'translate' && styles.tabActive]}
        onPress={() => setActiveTab('translate')}
      >
        <Ionicons
          name="language-outline"
          size={20}
          color={activeTab === 'translate' ? Colors.white : Colors.textSecondary}
        />
        <Text style={[styles.tabText, activeTab === 'translate' && styles.tabTextActive]}>
          Dịch câu
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.tabBtn, activeTab === 'image_guess' && styles.tabActive]}
        onPress={() => setActiveTab('image_guess')}
      >
        <Ionicons
          name="image-outline"
          size={20}
          color={activeTab === 'image_guess' ? Colors.white : Colors.textSecondary}
        />
        <Text style={[styles.tabText, activeTab === 'image_guess' && styles.tabTextActive]}>
          Đoán hình
        </Text>
      </TouchableOpacity>
    </View>
  );



  const handleCreatePost = async () => {
  const token = useAuthStore.getState().token;

  if (!content.trim()) return showAlert('Thông báo', 'Vui lòng nhập nội dung chia sẻ', 'error');
  
  if (!token) return showAlert('Lỗi', 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại', 'error');

  let exercise_data = {};

  if (activeTab === 'fill_blank') {
    if (!fbQuestion.trim()) return showAlert('Thông báo', 'Vui lòng nhập câu hỏi điền từ', 'error');
    exercise_data = {
      question: fbQuestion,
      options: fbOptions,
      correct_order: fbCorrectIndex.toString(),
    };
  } else if (activeTab === 'order_words') {
    if (!owOptions[owCorrectIndex]?.trim()) return showAlert('Thông báo', 'Vui lòng điền và chọn đáp án đúng cho phần sắp xếp', 'error');
    exercise_data = {
      question: owQuestion,
      words: owWords,
      options: owOptions,
      correct_order: owCorrectIndex.toString(),
    };
  } else if (activeTab === 'translate') {
    if (!tlSource.trim() || !tlTarget.trim()) return showAlert('Thông báo', 'Vui lòng nhập đủ câu gốc và câu dịch', 'error');
    exercise_data = {
      translation_source: tlSource,
      translation_target: tlTarget,
    };
  } else if (activeTab === 'image_guess') {
    if (!igImageUri) return showAlert('Thông báo', 'Vui lòng chọn 1 hình ảnh', 'error');
    if (!igAnswer.trim()) return showAlert('Thông báo', 'Vui lòng nhập đáp án cho hình ảnh', 'error');
    exercise_data = {
      image_answer: igAnswer,
    };
  }

  Keyboard.dismiss();
  setIsCreating(true);

  try {
    let response;
    
    if (activeTab === 'image_guess' && igImageUri) {
      // Use FormData if there is an image to upload
      const formData = new FormData();
      formData.append('content', content);
      formData.append('post_type', activeTab);
      formData.append('exercise_data', JSON.stringify(exercise_data));
      
      const fileName = igImageUri.split('/').pop() || 'photo.jpg';
      const fileType = fileName.split('.').pop() || 'jpeg';
      
      formData.append('image', {
        uri: Platform.OS === 'ios' ? igImageUri.replace('file://', '') : igImageUri,
        name: fileName,
        type: `image/${fileType}`,
      } as any);

      response = await axios.post(
        `${ENDPOINTS.API_URL}/posts`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`, 
            'Content-Type': 'multipart/form-data',
          },
        }
      );
    } else {
      // Normal JSON POST
      response = await axios.post(
        `${ENDPOINTS.API_URL}/posts`,
        {
          content,
          post_type: activeTab,
          exercise_data,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`, 
          },
        }
      );
    }

    if (response?.data?.success) {
      showAlert('Thành công!', 'Bạn đã tạo bài tập thành công! Những người dùng khác đã có thể vào feed để làm bài của bạn.', 'success', () => {
        navigation.navigate('Home', { refresh: Date.now() });
      });
    } else {
      showAlert('Lỗi', `Tạo bài tập thất bại: ${response?.data?.message || 'Có lỗi xảy ra'}`, 'error');
    }
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
        const serverMessage = error.response?.data?.message;
        console.log('Lỗi từ Server:', error.response?.data);
        showAlert('Lỗi', `Tạo bài tập thất bại: ${serverMessage || error.message}`, 'error');
    } else {
        console.log('Lỗi không xác định:', error);
        showAlert('Lỗi', 'Đã có lỗi xảy ra, vui lòng thử lại', 'error');
    }
  } finally {
    setIsCreating(false);
  }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.white} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tạo Post Bài Tập</Text>
        <TouchableOpacity style={[styles.postBtn, isCreating && { opacity: 0.7 }]} onPress={handleCreatePost} disabled={isCreating}>
          {isCreating ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <Text style={styles.postBtnText}>Đăng</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Post Description / Content */}
          <TextInput
            style={styles.descriptionInput}
            placeholder="Bạn muốn chia sẻ điều gì về bài tập này?"
            placeholderTextColor={Colors.textSecondary}
            multiline
            value={content}
            onChangeText={setContent}
          />

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Chọn dạng bài tập</Text>
          {renderTabs()}

          {/* Render Active Form */}
          <View style={styles.formContainer}>
            {activeTab === 'fill_blank' && (
              <FillBlankForm
                question={fbQuestion} setQuestion={setFbQuestion}
                options={fbOptions} setOptions={setFbOptions}
                correctIndex={fbCorrectIndex} setCorrectIndex={setFbCorrectIndex}
              />
            )}
            {activeTab === 'order_words' && (
              <OrderWordsForm
                question={owQuestion} setQuestion={setOwQuestion}
                words={owWords} setWords={setOwWords}
                options={owOptions} setOptions={setOwOptions}
                correctIndex={owCorrectIndex} setCorrectIndex={setOwCorrectIndex}
                handleAiSplit={handleAiSplit}
                isAiLoading={isAiLoading}
              />
            )}
            {activeTab === 'translate' && (
              <TranslateForm
                source={tlSource} setSource={setTlSource}
                target={tlTarget} setTarget={setTlTarget}
              />
            )}
            {activeTab === 'image_guess' && (
              <ImageGuessForm
                imageUri={igImageUri} setImageUri={setIgImageUri}
                answer={igAnswer} setAnswer={setIgAnswer}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  keyboardView: {
    flex: 1,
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
  postBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 15,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  descriptionInput: {
    fontSize: 16,
    color: Colors.text,
    minHeight: 120,
    textAlignVertical: 'top',
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 16,
  },
  tabsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 8,
  },
  tabBtn: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  tabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.white,
  },
  formContainer: {
    paddingBottom: 40,
  },
  formSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
    marginTop: 4,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
    fontSize: 15,
    color: Colors.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  radioBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 16, // To align better with input since input has marginBottom
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  radioActive: {
    backgroundColor: Colors.primary,
  },
  optionInput: {
    flex: 1,
    marginBottom: 0,
  },
  wordLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
    width: 30,
    marginBottom: 0,
  },
  aiInputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  aiBtn: {
    backgroundColor: '#8E24AA',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  aiBtnText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 14,
  },
});
