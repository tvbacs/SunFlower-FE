import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image, Alert, Platform, Modal, SafeAreaView, ScrollView } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { HeaderButton } from '../../components/common/HeaderButton';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { useFocusEffect } from '@react-navigation/native';
import { speak } from '../../utils/speech';

import { ENDPOINTS } from '../../constants/endpoints';

import { useTheme } from '../../contexts/ThemeContext';
import { Skeleton } from '../../components/common/Skeleton';
import { Radius, Shadows } from '../../constants/designTokens';
import { FadeInView } from '../../components/common/FadeInView';

const SearchInput = ({ value, onChange, Colors, styles }: any) => {
  return (
    <View style={[
      { 
        marginHorizontal: 0, 
        marginTop: 8,
        backgroundColor: '#F1F5F9',
        borderRadius: Radius.input,
        borderWidth: 1,
        borderColor: value ? Colors.primary : '#E2E8F0',
        paddingHorizontal: 15,
        flexDirection: 'row',
        alignItems: 'center',
        height: 54
      }
    ]}>
      <Ionicons name="search" size={20} color={value ? Colors.primary : "#64748B"} style={{ marginRight: 10 }} />
      <TextInput
        style={{ flex: 1, height: '100%', fontSize: 16, color: Colors.text }}
        placeholder="Tìm kiếm từ vựng..."
        placeholderTextColor="#94A3B8"
        value={value}
        onChangeText={onChange}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChange('')}>
          <Ionicons name="close-circle" size={20} color="#64748B" />
        </TouchableOpacity>
      )}
    </View>
  );
};

export const TopicDetailScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { topicId, title, desc } = route.params;
  const [vocabs, setVocabs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isPublic, setIsPublic] = useState<boolean>(route.params?.isPublic ?? false);
  const [isShareModalVisible, setShareModalVisible] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const token = useAuthStore(state => state.token);
  const { showAlert } = useAlert();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchModalVisible, setSearchModalVisible] = useState(false);
  const [modalSearchQuery, setModalSearchQuery] = useState('');

  const [filterType, setFilterType] = useState<'all'|'missing_image'|'missing_example'>('all');



  const [isEditOptionsVisible, setEditOptionsVisible] = useState(false);
  const [isEditTopicInfoVisible, setEditTopicInfoVisible] = useState(false);
  const [displayTitle, setDisplayTitle] = useState(title);
  const [displayDesc, setDisplayDesc] = useState(desc || '');
  const [displayImage, setDisplayImage] = useState(route.params?.imageUrl || null);
  
  const [editTopicName, setEditTopicName] = useState(title);
  const [editTopicDesc, setEditTopicDesc] = useState(desc || '');
  const [editTopicImage, setEditTopicImage] = useState<string | null>(route.params?.imageUrl || null);
  const [isUpdatingTopic, setIsUpdatingTopic] = useState(false);

  const [isMoveFolderVisible, setIsMoveFolderVisible] = useState(false);
  const [userFolders, setUserFolders] = useState<any[]>([]);
  const [isFetchingFolders, setIsFetchingFolders] = useState(false);
  const [isMovingTopic, setIsMovingTopic] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      fetchVocabs();
    }, [topicId, token])
  );

  const fetchVocabs = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/vocabulary?topic_id=${topicId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setVocabs(data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchVocabs();
    setRefreshing(false);
  };

  const handleShareCopyCode = async () => {
    await Clipboard.setStringAsync(topicId);
    setShareModalVisible(false);
    showAlert('Đã sao chép mã!', `Mã Topic: ${topicId}\nGửi mã này cho bạn bè để họ lưu về thư viện của họ nhé!`, 'success');
  };

  const handleTogglePublish = async () => {
    setIsPublishing(true);
    try {
      const res = await axios.patch(`${ENDPOINTS.API_URL}/topics/${topicId}/publish`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        const newIsPublic = res.data.data.is_public;
        setIsPublic(newIsPublic);
        setShareModalVisible(false);
        showAlert(
          newIsPublic ? '🌐 Đã chia sẻ!' : '🔒 Đã gỡ chia sẻ',
          newIsPublic
            ? 'Topic của bạn đã hiển thị trong mục Cộng đồng để mọi người lưu về dùng.'
            : 'Topic của bạn đã được đặt thành riêng tư.',
          'success'
        );
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể thay đổi trạng thái chia sẻ', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const fetchFolders = async () => {
    setIsFetchingFolders(true);
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/folders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setUserFolders(res.data.data);
      }
    } catch (err) {
      console.error('Lỗi lấy danh sách folder:', err);
    } finally {
      setIsFetchingFolders(false);
    }
  };

  const handleMoveToFolder = async (folderId: string | null) => {
    setIsMovingTopic(true);
    try {
      const res = await axios.patch(`${ENDPOINTS.API_URL}/topics/${topicId}`, { folder_id: folderId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setIsMoveFolderVisible(false);
        showAlert('Thành công', folderId ? 'Đã di chuyển Topic vào thư mục!' : 'Đã đưa Topic ra khỏi thư mục', 'success');
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể di chuyển Topic', 'error');
    } finally {
      setIsMovingTopic(false);
    }
  };

  const handleDeleteTopic = () => {
    showAlert(
      'Xác nhận xoá', 
      'Bạn có chắc chắn muốn xoá Topic này không? Toàn bộ từ vựng và tiến độ sẽ bị mất.', 
      'error',
      async () => {
        try {
          const res = await axios.delete(`${ENDPOINTS.API_URL}/topics/${topicId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data.success) {
            navigation.goBack();
          }
        } catch (err: any) {
          showAlert('Lỗi', err.response?.data?.message || 'Không thể xoá topic lúc này.', 'error');
        }
      },
      () => {} // Nút hủy
    );
  };

  const handleResetProgress = () => {
    showAlert(
      'Làm mới tiến độ', 
      'Bạn có chắc chắn muốn làm mới toàn bộ tiến độ học tập của Topic này? Việc này sẽ xoá lịch sử và không thể hoàn tác.', 
      'info',
      async () => {
        try {
          const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/reset-progress`, { topic_id: topicId }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data.success) {
            showAlert('Thành công', 'Đã làm mới tiến độ!', 'success');
            fetchVocabs();
          }
        } catch (err: any) {
          showAlert('Lỗi', err.response?.data?.message || 'Không thể làm mới tiến độ.', 'error');
        }
      },
      () => {}
    );
  };

  const handlePickTopicImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return showAlert('Thông báo', 'Cần quyền truy cập ảnh', 'error');

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (!result.canceled) {
      setEditTopicImage(result.assets[0].uri);
    }
  };

  const handleUpdateTopicMetadata = async () => {
    if (!editTopicName.trim()) return showAlert('Lỗi', 'Tên Topic không được để trống', 'error');

    setIsUpdatingTopic(true);
    try {
      const formData = new FormData();
      formData.append('name', editTopicName);
      formData.append('description', editTopicDesc);

      if (editTopicImage && editTopicImage !== displayImage) {
        const fileName = editTopicImage.split('/').pop() || 'topic.jpg';
        const fileType = fileName.split('.').pop() || 'jpeg';
        formData.append('image', {
          uri: Platform.OS === 'ios' ? editTopicImage.replace('file://', '') : editTopicImage,
          name: fileName,
          type: `image/${fileType}`
        } as any);
      }

      const res = await axios.patch(`${ENDPOINTS.API_URL}/topics/${topicId}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        }
      });

      if (res.data.success) {
        const updated = res.data.data;
        setDisplayTitle(updated.name);
        setDisplayDesc(updated.description);
        setDisplayImage(updated.image_url);
        setEditTopicInfoVisible(false);
        showAlert('Thành công', 'Đã cập nhật thông tin Topic!', 'success');
      }
    } catch (err: any) {
      showAlert('Lỗi', err.response?.data?.message || 'Không thể cập nhật Topic', 'error');
    } finally {
      setIsUpdatingTopic(false);
    }
  };

  const handleDeleteVocab = (vocabId: string, word: string) => {
    showAlert(
      'Xác nhận xóa',
      `Bạn có chắc chắn muốn xóa từ "${word}" khỏi chủ đề này không?`,
      'error',
      async () => {
        try {
          const res = await axios.delete(`${ENDPOINTS.API_URL}/vocabulary/${vocabId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.data.success) {
            showAlert('Thành công', 'Đã xóa từ vựng!', 'success');
            fetchVocabs();
          }
        } catch (err: any) {
          showAlert('Lỗi', err.response?.data?.message || 'Không thể xóa từ vựng lúc này.', 'error');
        }
      },
      () => {}
    );
  };

  const handleNavigateToQuiz = (mode: string, titleSuffix: string) => {
    showAlert(
      'Chú ý',
      <Text>
        Trong quá trình làm bài, hãy chú ý đến các <Text style={{ fontWeight: '900', color: '#111827' }}>Từ đồng nghĩa</Text> (nếu có) để trả lời chính xác nhất nhé!
      </Text>,
      'success',
      () => {
        navigation.navigate('Quiz', { topicId, mode, title: titleSuffix });
      }
    );
  };

  const headerComponent = React.useMemo(() => {
    const newCount      = vocabs.filter(v => (v.repetition || 0) < 1).length;
    const learnedCount  = vocabs.filter(v => (v.repetition || 0) >= 1).length;
    const wrongCount    = vocabs.filter(v => (v.wrong_count || 0) > 0).length;
    const dueCount      = vocabs.filter(v => 
      (v.repetition || 0) >= 1 && 
      v.next_review_at && 
      new Date(v.next_review_at) <= new Date()
    ).length;

    const isLearnNewDisabled = newCount === 0 || dueCount > 0;

    const masteredCount = vocabs.filter(v => (v.repetition || 0) >= 4).length;
    const progressPerc  = Math.round((masteredCount / (vocabs.length || 1)) * 100);

    return (
      <View style={styles.headerInfo}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{displayTitle}</Text>
        </View>
        {displayDesc ? <Text style={styles.desc}>{displayDesc}</Text> : null}

        {/* SUMMARY BANNER */}
        <View style={styles.summaryBanner}>
          <View style={styles.summaryLeft}>
            <Text style={styles.summaryLabel}>Tổng số từ</Text>
            <View style={styles.summaryCountLine}>
              <Text style={styles.summaryValue}>{vocabs.length}</Text>
              <Text style={styles.summaryUnit}>từ vựng</Text>
            </View>
          </View>
          
          <View style={styles.masteryCircle}>
            <Text style={styles.masteryValue}>{progressPerc}%</Text>
            <Text style={styles.masteryLabel}>Mastered</Text>
          </View>
        </View>

        {/* ACTION PILLS - OPTIMIZED GRID (1+2) */}
        <View style={styles.pillsRow}>
          {/* PRIMARY ACTION: Learn New or Golden Time Review */}
          <TouchableOpacity 
            style={[
              styles.pillBtn, 
              styles.primaryPill,
              dueCount > 0 
                ? { borderColor: '#FEE2E2', backgroundColor: '#FFF5F5' } 
                : { backgroundColor: '#FFD700', borderColor: '#EAB308', shadowColor: '#FFD700', shadowOpacity: 0.3 },
              (isLearnNewDisabled && dueCount === 0) && { opacity: 0.6 }
            ]}
            disabled={isLearnNewDisabled && dueCount === 0}
            onPress={() => {
              if (dueCount > 0) {
                handleNavigateToQuiz('golden_time', 'Cần ôn tập');
              } else {
                handleNavigateToQuiz('new', 'Học từ mới');
              }
            }}
          >
            <View style={[styles.pillIconContainer, { backgroundColor: dueCount > 0 ? '#FEE2E2' : 'rgba(0,0,0,0.05)' }]}>
              <Ionicons name={dueCount > 0 ? "time" : "star"} size={24} color={dueCount > 0 ? "#EF4444" : "#000"} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pillBtnText, { fontSize: 15 }, dueCount > 0 && { color: "#EF4444" }]} numberOfLines={1}>
                {dueCount > 0 ? `Ôn tập ngay bây giờ` : `Học thêm từ mới`}
              </Text>
              <Text style={{ fontSize: 12, color: dueCount > 0 ? "#EF4444" : "#64748B", fontWeight: '600', opacity: 0.8 }}>
                {dueCount > 0 ? `Bạn đang có ${dueCount} từ cần ôn` : `Còn ${newCount} từ chưa học trong bộ này`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={dueCount > 0 ? "#EF4444" : "#000"} opacity={0.3} />
          </TouchableOpacity>

          <View style={styles.secondaryRow}>
            {/* SECONDARY 1: Casual Review */}
            <TouchableOpacity 
              style={[styles.pillBtn, styles.secondaryPill, learnedCount === 0 && { opacity: 0.6 }]}
              disabled={learnedCount === 0}
              onPress={() => handleNavigateToQuiz('review', 'Review')}
            >
              <View style={[styles.pillIconContainer, { backgroundColor: '#F0FDF4', marginBottom: 4, marginRight: 0 }]}>
                <Ionicons name="repeat" size={22} color="#166534" />
              </View>
              <Text style={[styles.pillBtnText, { textAlign: 'center' }]} numberOfLines={1}>Review ({learnedCount})</Text>
              <Text style={{ fontSize: 10, color: '#94A3B8', textAlign: 'center', fontWeight: '500', marginTop: 2 }} numberOfLines={1}>Chỉ ôn, không học mới</Text>
            </TouchableOpacity>

            {/* SECONDARY 2: Flashcards */}
            <TouchableOpacity 
              style={[styles.pillBtn, styles.secondaryPill, vocabs.length === 0 && { opacity: 0.6 }]}
              disabled={vocabs.length === 0}
              onPress={() => {
                navigation.navigate('VocabFlashcard', { 
                  topicId, 
                  vocabs: vocabs.slice(0, 20).sort(() => Math.random() - 0.5), 
                  title: 'Học Flashcard' 
                });
              }}
            >
              <View style={[styles.pillIconContainer, { backgroundColor: '#FFF7ED', marginBottom: 4, marginRight: 0 }]}>
                <Ionicons name="layers-outline" size={22} color="#C2410C" />
              </View>
              <Text style={[styles.pillBtnText, { textAlign: 'center' }]} numberOfLines={1}>Flashcards</Text>
              <Text style={{ fontSize: 10, color: '#94A3B8', textAlign: 'center', fontWeight: '500', marginTop: 2 }} numberOfLines={1}>Chỉ ôn, không học mới</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.listTitle}>Danh sách từ vựng</Text>
        <TouchableOpacity 
          activeOpacity={0.7}
          onPress={() => {
            setModalSearchQuery('');
            setSearchModalVisible(true);
          }}
          style={{ 
            marginTop: 10,
            backgroundColor: '#F1F5F9',
            borderRadius:Radius.input,
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}
        >
          <View style={{
            width: 34, height: 34, borderRadius: 10,
            backgroundColor: Colors.primary + '15',
            justifyContent: 'center', alignItems: 'center',
            marginRight: 10,
          }}>
            <Ionicons name="search" size={18} color={Colors.primary} />
          </View>
          <Text style={{ flex: 1, fontSize: 15, color: '#64748B', fontWeight: '600' }}>Tìm kiếm từ vựng...</Text>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </TouchableOpacity>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, marginBottom: 4 }} contentContainerStyle={{ gap: 8 }}>
          <TouchableOpacity 
            onPress={() => setFilterType('all')}
            style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: filterType === 'all' ? Colors.primary : '#F1F5F9', borderWidth: 1, borderColor: filterType === 'all' ? Colors.primary : '#E2E8F0' }}
          >
            <Text style={{ color: filterType === 'all' ? '#FFF' : '#64748B', fontWeight: '600', fontSize: 13 }}>Tất cả</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setFilterType('missing_image')}
            style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: filterType === 'missing_image' ? Colors.primary : '#F1F5F9', borderWidth: 1, borderColor: filterType === 'missing_image' ? Colors.primary : '#E2E8F0' }}
          >
            <Text style={{ color: filterType === 'missing_image' ? '#FFF' : '#64748B', fontWeight: '600', fontSize: 13 }}>Thiếu ảnh</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setFilterType('missing_example')}
            style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: filterType === 'missing_example' ? Colors.primary : '#F1F5F9', borderWidth: 1, borderColor: filterType === 'missing_example' ? Colors.primary : '#E2E8F0' }}
          >
            <Text style={{ color: filterType === 'missing_example' ? '#FFF' : '#64748B', fontWeight: '600', fontSize: 13 }}>Thiếu ví dụ</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }, [vocabs, Colors, displayTitle, displayDesc, styles, filterType]);

  if (loading) {
    return (
      <View style={styles.container}>
        {/* Navigation Bar vẫn hiển thị khi đang load */}
        <View style={styles.navBar}>
          <HeaderButton type="back" onPress={() => navigation.goBack()} />
        </View>

        <View style={styles.headerInfo}>
          <Skeleton width={220} height={32} borderRadius={8} style={{ marginBottom: 12 }} />
          <Skeleton width="90%" height={16} borderRadius={4} style={{ marginBottom: 24 }} />
          
          <Skeleton width="100%" height={80} borderRadius={22} style={{ marginBottom: 16 }} />

          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 24 }}>
            <Skeleton width="48%" height={50} borderRadius={14} />
            <Skeleton width="48%" height={50} borderRadius={14} />
          </View>

        </View>

        <View style={{ paddingHorizontal: 20 }}>
          <Skeleton width={150} height={20} borderRadius={4} style={{ marginBottom: 16 }} />
          {[1, 2, 3, 4].map((_, i) => (
            <View key={i} style={[styles.vocabCard, { backgroundColor: '#F9FAFB', borderStyle: 'dashed', borderWidth: 1, borderColor: '#E5E7EB' }]}>
               <Skeleton width={60} height={60} borderRadius={12} />
               <View style={{ flex: 1, marginLeft: 12, gap: 8 }}>
                  <Skeleton width="60%" height={18} borderRadius={4} />
                  <Skeleton width="40%" height={14} borderRadius={4} />
               </View>
               <Skeleton width={40} height={20} borderRadius={10} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  const filteredVocabs = vocabs
    .filter(v => {
      const matchesSearch = v.target_word.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            v.native_meaning.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      if (filterType === 'missing_image') return !v.image_url;
      if (filterType === 'missing_example') return !v.example_target || !v.example_native;
      
      return true;
    })
    .sort((a, b) => {
      const wordA = a.target_word.replace(/[{}]/g, '').toLowerCase();
      const wordB = b.target_word.replace(/[{}]/g, '').toLowerCase();
      return wordA.localeCompare(wordB);
    });

  return (
    <View style={styles.mainWrapper}>
      {/* Decorative Background Elements */}
      <View style={[styles.bgCircle, { backgroundColor: Colors.primary, opacity: 0.05, top: -50, left: -50 }]} />
      <View style={styles.bgCircle2} />
      
      <View style={styles.container}>
      <View style={styles.navBar}>
        <HeaderButton type="back" onPress={() => navigation.goBack()} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity style={[styles.deleteBtn, {backgroundColor: '#F5F5F5'}]} onPress={handleResetProgress}>

            <Ionicons name="refresh" size={24} color="#3F51B5" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.shareBtn, isPublic && { backgroundColor: '#E8F5E9' }, !isPublic && { backgroundColor: '#F5F5F5' }]} onPress={() => setShareModalVisible(true)}>

            <Ionicons name={isPublic ? 'globe' : 'share-social'} size={24} color={isPublic ? '#4CAF50' : '#2196F3'} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteTopic}>
            <Ionicons name="trash" size={24} color="#F44336" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.deleteBtn, { backgroundColor: Colors.primary + '10' }]} onPress={() => setEditOptionsVisible(true)}>
            <Ionicons name="create" size={22} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.addBtn, { backgroundColor: Colors.primary + '10' }]} onPress={() => navigation.navigate('CreateTopic', { existingTopicId: topicId, existingTopicName: displayTitle })}>
            <Ionicons name="add" size={28} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredVocabs}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }} // Xóa paddingHorizontal ở đây để dùng margin ở card (Cho an toàn)
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={headerComponent}
        renderItem={({ item, index }) => {
          const count      = item.repetition || 0;
          const isMastered = count >= 4;
          const wrongCnt   = item.wrong_count || 0;
          return (
            <FadeInView delay={index * 50} duration={400} translateY={15}>
              <View style={[styles.vocabCard, isMastered && styles.masteredCard]}>
                {item.image_url ? (
                  <Image source={{ uri: item.image_url }} style={styles.vocabImg} />
                ) : (
                  <View style={[styles.vocabImgPlaceholder, { backgroundColor: Colors.primary + '10' }]}>
                    <Text style={[styles.vocabImgPlaceholderText, { color: Colors.primary }]}>{item.target_word.replace(/[{}]/g, '').charAt(0).toUpperCase()}</Text>
                  </View>
                )}

                <View style={styles.vocabContent}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <Text style={styles.targetWord}>{item.target_word.replace(/[{}]/g, '')}</Text>
                      <TouchableOpacity onPress={() => speak(item.target_word.replace(/[{}]/g, ''))}>
                         <Ionicons name="volume-medium-outline" size={18} color={Colors.primary} />
                      </TouchableOpacity>
                    </View>
                    
                    <Text style={styles.nativeMeaning} numberOfLines={1}>{item.native_meaning}</Text>
                    
                    {item.synonym && (
                      <Text style={styles.synonymText} numberOfLines={1}>
                        ≈ {item.synonym.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean).join(', ')}
                      </Text>
                    )}
                  </View>
                  
                  <View style={styles.actionColumn}>
                    <View style={styles.badgeRow}>
                      <View style={[styles.levelBadge, { backgroundColor: isMastered ? '#E8F5E9' : '#F1F5F9' }]}>
                        <Text style={[styles.levelText, { color: isMastered ? '#2E7D32' : '#64748B' }]}>
                          {count === 0 ? 'MỚI' : `LV${count}`}
                        </Text>
                      </View>
                      {wrongCnt > 0 && (
                        <View style={styles.wrongBadge}>
                          <Text style={styles.wrongText}>✕{wrongCnt}</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.vocabActions}>
                      <TouchableOpacity 
                        onPress={() => {
                          navigation.navigate('EditVocab', {
                            vocabId: item._id,
                            topicId: topicId,
                            initialData: {
                              targetWord: (() => {
                                // Lấy phần base (trước dấu = đầu tiên trong target_word)
                                const base = item.target_word?.split('=')?.[0]?.trim() || '';
                                // Lấy phần đồng nghĩa từ target_word (sau dấu =)
                                const fromTargetWord = item.target_word?.includes('=')
                                  ? item.target_word.split('=').slice(1).map((s: string) => s.trim()).filter(Boolean)
                                  : [];
                                // Lấy phần đồng nghĩa từ trường synonym
                                const fromSynonym = item.synonym
                                  ? item.synonym.split(/[,;]+/).map((s: string) => s.trim()).filter(Boolean)
                                  : [];
                                // Gộp và loại trùng
                                const allSynonyms = [...new Set([...fromTargetWord, ...fromSynonym])];
                                return allSynonyms.length > 0 ? `${base} = ${allSynonyms.join(' = ')}` : base;
                              })(),
                              nativeMeaning: item.native_meaning,
                              type: item.type,
                              pronunciation: item.pronunciation,
                              exampleTarget: item.example_target,
                              exampleNative: item.example_native,
                              imageUrl: item.image_url,
                              description: item.description
                            }
                          });
                        }}
                        style={styles.vocabIconBtn}
                      >
                        <Ionicons name="pencil" size={16} color="#64748B" />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={() => handleDeleteVocab(item._id, item.target_word)}
                        style={[styles.vocabIconBtn, { backgroundColor: '#FFF1F2' }]}
                      >
                        <Ionicons name="trash-outline" size={16} color="#F43F5E" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            </FadeInView>
          );
        }}
      />

      {/* REMOVED SaveVocabModal - NOW REDIRECTS TO FULL SCREEN */}


      {/* SHARE BOTTOM SHEET */}
      <Modal visible={isShareModalVisible} transparent animationType="slide">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setShareModalVisible(false)}
        >
          <View style={styles.shareSheet}>
            <View style={styles.shareSheetHandle} />
            <Text style={styles.shareSheetTitle}>Chia sẻ Topic</Text>

            {/* Option 1: Copy code */}
            <TouchableOpacity style={styles.shareOption} onPress={handleShareCopyCode}>
              <View style={[styles.shareOptionIcon, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="copy" size={24} color="#1E88E5" />
              </View>
              <View style={styles.shareOptionText}>
                <Text style={styles.shareOptionTitle}>Sao chép mã</Text>
                <Text style={styles.shareOptionSub}>Gửi mã Topic cho bạn bè để họ lưu về máy</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>

            {/* Option 2: Publish / unpublish */}
            <TouchableOpacity style={styles.shareOption} onPress={handleTogglePublish} disabled={isPublishing}>
              <View style={[styles.shareOptionIcon, { backgroundColor: isPublic ? '#E8F5E9' : '#F3E5F5' }]}>
                {isPublishing
                  ? <ActivityIndicator size="small" color={isPublic ? '#4CAF50' : '#8E24AA'} />
                  : <Ionicons name={isPublic ? 'globe' : 'globe-outline'} size={24} color={isPublic ? '#4CAF50' : '#8E24AA'} />}
              </View>
              <View style={styles.shareOptionText}>
                <Text style={styles.shareOptionTitle}>
                  {isPublic ? 'Gỡ chia sẻ cộng đồng' : 'Chia sẻ ra cộng đồng'}
                </Text>
                <Text style={styles.shareOptionSub}>
                  {isPublic
                    ? 'Topic đang hiển thị công khai — nhấn để đặt riêng tư'
                    : 'Hiển thị Topic trong mục Cộng đồng để mọi người lưu dùng'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* EDIT OPTIONS BOTTOM SHEET */}
      <Modal visible={isEditOptionsVisible} transparent animationType="slide">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setEditOptionsVisible(false)}
        >
          <View style={styles.shareSheet}>
            <View style={styles.shareSheetHandle} />
            <Text style={styles.shareSheetTitle}>Tuỳ chọn chỉnh sửa</Text>

            <TouchableOpacity 
              style={styles.shareOption} 
              onPress={() => {
                setEditOptionsVisible(false);
                setEditTopicInfoVisible(true);
              }}
            >
              <View style={[styles.shareOptionIcon, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="settings-outline" size={24} color="#1E88E5" />
              </View>
              <View style={styles.shareOptionText}>
                <Text style={styles.shareOptionTitle}>Sửa thông tin Topic</Text>
                <Text style={styles.shareOptionSub}>Đổi tên, mô tả và ảnh đại diện Topic</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.shareOption} 
              onPress={() => {
                setEditOptionsVisible(false);
                navigation.navigate('SynonymsEditor', { topicId });
              }}
            >
              <View style={[styles.shareOptionIcon, { backgroundColor: '#F3E5F5' }]}>
                <Ionicons name="copy-outline" size={24} color="#8E24AA" />
              </View>
              <View style={styles.shareOptionText}>
                <Text style={styles.shareOptionTitle}>Sửa từ đồng nghĩa</Text>
                <Text style={styles.shareOptionSub}>Chỉnh sửa danh sách các từ đồng nghĩa</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.shareOption} 
              onPress={() => {
                setEditOptionsVisible(false);
                fetchFolders();
                setIsMoveFolderVisible(true);
              }}
            >
              <View style={[styles.shareOptionIcon, { backgroundColor: '#F0F9FF' }]}>
                <Ionicons name="folder-open-outline" size={24} color="#0284C7" />
              </View>
              <View style={styles.shareOptionText}>
                <Text style={styles.shareOptionTitle}>Di chuyển vào Thư mục</Text>
                <Text style={styles.shareOptionSub}>Chọn thư mục để lưu trữ Topic này</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* EDIT TOPIC INFO MODAL */}
      <Modal visible={isEditTopicInfoVisible} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: Colors.white, borderRadius: 24, padding: 24 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', marginBottom: 20, color: Colors.text }}>Sửa thông tin Topic</Text>
            
            <Text style={styles.label}>Tên Topic</Text>
            <TextInput
              style={styles.input}
              value={editTopicName}
              onChangeText={setEditTopicName}
              placeholder="VD: Từ vựng IELTS"
            />

            <Text style={styles.label}>Mô tả</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              value={editTopicDesc}
              onChangeText={setEditTopicDesc}
              multiline
              placeholder="Ghi chú thêm về bộ từ này..."
            />

            <Text style={styles.label}>Ảnh đại diện</Text>
            <TouchableOpacity 
              style={{ width: '100%', height: 150, borderRadius: 16, overflow: 'hidden', backgroundColor: '#F5F5F5', marginBottom: 20 }}
              onPress={handlePickTopicImage}
            >
              {editTopicImage ? (
                <Image source={{ uri: editTopicImage }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              ) : (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="camera-outline" size={40} color="#ccc" />
                  <Text style={{ color: '#aaa', marginTop: 8 }}>Chưa có ảnh</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity 
                style={{ flex: 1, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F5' }}
                onPress={() => setEditTopicInfoVisible(false)}
              >
                <Text style={{ fontWeight: '700', color: Colors.text }}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={{ flex: 2, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary }}
                onPress={handleUpdateTopicMetadata}
                disabled={isUpdatingTopic}
              >
                {isUpdatingTopic ? <ActivityIndicator color="#fff" /> : <Text style={{ fontWeight: '700', color: '#fff' }}>Lưu thay đổi</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SEARCH MODAL */}
      <Modal visible={isSearchModalVisible} animationType="slide" transparent={false}>
        <SafeAreaView style={{ flex: 1, backgroundColor: Colors.white }}>
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center', 
            paddingHorizontal: 16, 
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: '#F1F5F9'
          }}>
            <View style={{ 
              flex: 1,
              flexDirection: 'row', 
              alignItems: 'center', 
              backgroundColor: '#F1F5F9', 
              borderRadius: 20, 
              paddingHorizontal: 15,
              height: 46
            }}>
              <Ionicons name="search" size={20} color="#64748B" />
              <TextInput
                autoFocus
                style={{ flex: 1, height: '100%', paddingLeft: 10, fontSize: 15, color: Colors.text }}
                placeholder="Tìm từ vựng hoặc nghĩa..."
                value={modalSearchQuery}
                onChangeText={setModalSearchQuery}
              />
              {modalSearchQuery !== '' && (
                <TouchableOpacity onPress={() => setModalSearchQuery('')}>
                  <Ionicons name="close-circle" size={20} color="#64748B" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity 
              style={{ marginLeft: 12 }} 
              onPress={() => setSearchModalVisible(false)}
            >
              <Text style={{ color: Colors.primary, fontWeight: '700' }}>Hủy</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={vocabs.filter(v => 
              v.target_word.toLowerCase().includes(modalSearchQuery.toLowerCase()) ||
              v.native_meaning.toLowerCase().includes(modalSearchQuery.toLowerCase())
            )}
            keyExtractor={(item) => `search-${item._id}`}
            contentContainerStyle={{ padding: 16 }}
            ListEmptyComponent={
              modalSearchQuery ? (
                <View style={{ alignItems: 'center', marginTop: 40 }}>
                  <Ionicons name="search-outline" size={60} color="#CBD5E1" />
                  <Text style={{ color: '#94A3B8', marginTop: 12, fontSize: 16 }}>Không tìm thấy từ nào phù hợp</Text>
                </View>
              ) : null
            }
            renderItem={({ item }) => (
              <TouchableOpacity 
                style={[styles.vocabCard, { marginBottom: 12, marginHorizontal: 0 }]}
                onPress={() => {
                  setSearchModalVisible(false);
                  navigation.navigate('EditVocab', {
                    vocabId: item._id,
                    topicId: topicId,
                    initialData: {
                      targetWord: (() => {
                        const base = item.target_word?.split('=')?.[0]?.trim() || '';
                        const fromTargetWord = item.target_word?.includes('=')
                          ? item.target_word.split('=').slice(1).map((s: string) => s.trim()).filter(Boolean)
                          : [];
                        const fromSynonym = item.synonym
                          ? item.synonym.split(/[,;]+/).map((s: string) => s.trim()).filter(Boolean)
                          : [];
                        const allSynonyms = [...new Set([...fromTargetWord, ...fromSynonym])];
                        return allSynonyms.length > 0 ? `${base} = ${allSynonyms.join(' = ')}` : base;
                      })(),
                      nativeMeaning: item.native_meaning,
                      type: item.type,
                      pronunciation: item.pronunciation,
                      exampleTarget: item.example_target,
                      exampleNative: item.example_native,
                      imageUrl: item.image_url,
                      description: item.description
                    }
                  });
                }}
              >
                 {item.image_url ? (
                  <Image source={{ uri: item.image_url }} style={styles.vocabImg} />
                ) : (
                  <View style={[styles.vocabImgPlaceholder, { backgroundColor: Colors.primary + '10' }]}>
                    <Text style={[styles.vocabImgPlaceholderText, { color: Colors.primary }]}>{item.target_word.charAt(0).toUpperCase()}</Text>
                  </View>
                )}
                <View style={[styles.vocabContent, { borderBottomWidth: 0 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.targetWord}>{item.target_word}</Text>
                    <Text style={styles.nativeMeaning}>{item.native_meaning}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                </View>
              </TouchableOpacity>
            )}
          />
        </SafeAreaView>
      </Modal>
 
      {/* MOVE TO FOLDER MODAL */}
      <Modal visible={isMoveFolderVisible} transparent animationType="slide">
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setIsMoveFolderVisible(false)}
        >
          <View style={[styles.shareSheet, { maxHeight: '70%' }]}>
            <View style={styles.shareSheetHandle} />
            <Text style={styles.shareSheetTitle}>Di chuyển vào Thư mục</Text>
            <Text style={{ textAlign: 'center', color: '#64748B', marginBottom: 20 }}>Chọn một thư mục bên dưới</Text>
 
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
              {/* Option: No Folder (Move Out) */}
              <TouchableOpacity 
                style={[styles.shareOption, { borderBottomColor: '#F1F5F9' }]} 
                onPress={() => handleMoveToFolder(null)}
              >
                <View style={[styles.shareOptionIcon, { backgroundColor: '#F1F5F9' }]}>
                  <Ionicons name="remove-circle-outline" size={24} color="#64748B" />
                </View>
                <View style={styles.shareOptionText}>
                  <Text style={styles.shareOptionTitle}>Đưa ra khỏi thư mục</Text>
                  <Text style={styles.shareOptionSub}>Để Topic ở danh sách chung</Text>
                </View>
                {isMovingTopic ? <ActivityIndicator size="small" color={Colors.primary} /> : <Ionicons name="chevron-forward" size={20} color="#ccc" />}
              </TouchableOpacity>
 
              {isFetchingFolders ? (
                <ActivityIndicator style={{ marginTop: 20 }} color={Colors.primary} />
              ) : userFolders.length === 0 ? (
                <Text style={{ textAlign: 'center', color: '#94A3B8', marginTop: 20 }}>Bạn chưa có thư mục nào</Text>
              ) : (
                userFolders.map((folder) => (
                  <TouchableOpacity 
                    key={folder._id} 
                    style={styles.shareOption} 
                    onPress={() => handleMoveToFolder(folder._id)}
                  >
                    <View style={[styles.shareOptionIcon, { backgroundColor: Colors.primary + '10' }]}>
                      <Ionicons name="folder" size={24} color={Colors.primary} />
                    </View>
                    <View style={styles.shareOptionText}>
                      <Text style={styles.shareOptionTitle}>{folder.name}</Text>
                      <Text style={styles.shareOptionSub}>Chạm để chọn thư mục này</Text>
                    </View>
                    {isMovingTopic ? <ActivityIndicator size="small" color={Colors.primary} /> : <Ionicons name="chevron-forward" size={20} color="#ccc" />}
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
 
            <TouchableOpacity 
              style={{ 
                marginTop: 10, 
                padding: 16, 
                backgroundColor: '#F1F5F9', 
                borderRadius: 16, 
                alignItems: 'center' 
              }}
              onPress={() => setIsMoveFolderVisible(false)}
            >
              <Text style={{ fontWeight: '700', color: '#64748B' }}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  bgCircle: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  bgCircle2: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 100,
    backgroundColor: Colors.primary + '05',
    bottom: -150,
    right: -100,
  },
  container: {
    flex: 1,
  },
  navBar: {
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deleteBtn: {
    width: 44,
    height: 44,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  shareBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.text,
    letterSpacing: -1,
  },
  desc: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 22,
    fontWeight: '500',
  },
  headerCard: {
    backgroundColor: Colors.card,
    padding: 20,
    borderRadius: Radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border || 'rgba(0,0,0,0.03)',
    ...Shadows.card,
  },
  headerCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  statIconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  mainActionBtn: {
    height: 56,
    paddingHorizontal: 20,
    borderRadius: Radius.button,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.standard,
  },
  mainActionBtnText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  secondaryActionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  smallActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: Radius.button,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
    ...Shadows.standard,
  },
  smallActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dueBtn: {
    backgroundColor: Colors.primary,
  },
  reviewBtn: {
    backgroundColor: '#F0FDF4',
  },
  wrongWordsBtn: {
    backgroundColor: '#FEF2F2',
  },
  disabledBtn: {
    backgroundColor: '#F1F5F9',
    opacity: 0.6,
  },
  disabledText: {
    color: '#94A3B8',
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 10,
  },
  vocabCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.border || 'rgba(0,0,0,0.05)',
    ...Shadows.card,
  },
  // --- IDEA 2: DASHBOARD STYLES ---
  summaryBanner: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.card,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.deep,
    marginBottom: 20,
    marginTop: 10,
  },
  summaryLeft: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  summaryCountLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  summaryValue: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  summaryUnit: {
    fontSize: 16,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
  },
  masteryCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  masteryValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  masteryLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.8)',
    marginTop: -2,
  },
  
  pillsRow: {
    gap: 12,
    marginBottom: 24,
    marginTop: 10,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pillBtn: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F3F5',
    ...Shadows.standard,
  },
  primaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 80,
  },
  secondaryPill: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 100,
  },
  pillIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  pillBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },

  masteredCard: {
    borderColor: Colors.primary + '20',
  },
  vocabImg: {
    width: 60,
    height: 60,
    borderRadius: 18,
  },
  vocabImgPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vocabImgPlaceholderText: {
    fontSize: 24,
    fontWeight: '800',
  },
  vocabContent: {
    flex: 1,
    marginLeft: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  targetWord: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  nativeMeaning: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '600',
    opacity: 0.8,
  },
  synonymText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  actionColumn: {
    alignItems: 'flex-end',
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 4,
  },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  levelText: {
    fontSize: 10,
    fontWeight: '900',
  },
  wrongBadge: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  wrongText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#EF4444',
  },
  vocabActions: {
    flexDirection: 'row',
    gap: 6,
  },
  vocabIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  shareSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: Radius.modal,
    borderTopRightRadius: Radius.modal,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  shareSheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  shareSheetTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 20,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    gap: 16,
  },
  shareOptionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareOptionText: {
    flex: 1,
  },
  shareOptionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  shareOptionSub: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
