import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image, Alert, Platform, TextInput, Modal } from 'react-native';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { useFocusEffect } from '@react-navigation/native';
import { speak } from '../../utils/speech';
import { SaveVocabModal } from '../../components/SaveVocabModal';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { Skeleton } from '../../components/common/Skeleton';

// Tách ô Search thành Component riêng biệt phía ngoài để tránh bị re-mount khi gõ phím
const SearchInput = ({ value, onChange, Colors, styles }: any) => {
  const [localValue, setLocalValue] = React.useState(value);
  const timerRef = React.useRef<any>(null);

  // Sync internal value với giá trị bên ngoài (khi nhấn nút xóa)
  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (text: string) => {
    setLocalValue(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    
    // Đợi 2 giây gõ xong mới trigger search chính
    timerRef.current = setTimeout(() => {
      onChange(text);
    }, 2000);
  };

  return (
    <View style={[styles.searchContainer, { marginHorizontal: 0, marginTop: 8 }]}>
      <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
      <TextInput
        style={styles.searchInput}
        placeholder="Tìm kiếm từ vựng..."
        placeholderTextColor={Colors.textSecondary}
        value={localValue}
        onChangeText={handleChange}
      />
      {localValue.length > 0 && (
        <TouchableOpacity onPress={() => { setLocalValue(''); onChange(''); }}>
          <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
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

  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [selectedVocabToEdit, setSelectedVocabToEdit] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // States cho Sửa Topic
  const [isEditOptionsVisible, setEditOptionsVisible] = useState(false);
  const [isEditTopicInfoVisible, setEditTopicInfoVisible] = useState(false);
  const [displayTitle, setDisplayTitle] = useState(title);
  const [displayDesc, setDisplayDesc] = useState(desc || '');
  const [displayImage, setDisplayImage] = useState(route.params?.imageUrl || null);
  
  const [editTopicName, setEditTopicName] = useState(title);
  const [editTopicDesc, setEditTopicDesc] = useState(desc || '');
  const [editTopicImage, setEditTopicImage] = useState<string | null>(route.params?.imageUrl || null);
  const [isUpdatingTopic, setIsUpdatingTopic] = useState(false);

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

  const handleDeleteTopic = () => {
    Alert.alert('Xác nhận xoá', 'Bạn có chắc chắn muốn xoá Topic này không?', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Xoá', style: 'destructive', onPress: async () => {
          try {
            const res = await axios.delete(`${ENDPOINTS.API_URL}/topics/${topicId}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
              navigation.goBack();
            }
          } catch (err: any) {
            Alert.alert('Lỗi', err.response?.data?.message || 'Không thể xoá topic lúc này.');
          }
        }
      }
    ]);
  };

  const handleResetProgress = () => {
    Alert.alert('Làm mới tiến độ', 'Bạn có chắc chắn muốn làm mới toàn bộ tiến độ học tập của Topic này? Việc này sẽ xoá lịch sử và không thể hoàn tác.', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Làm mới', style: 'destructive', onPress: async () => {
          try {
            const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/reset-progress`, { topic_id: topicId }, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data.success) {
              showAlert('Thành công', 'Đã làm mới tiến độ!', 'success');
              fetchVocabs();
            }
          } catch (err: any) {
            Alert.alert('Lỗi', err.response?.data?.message || 'Không thể làm mới tiến độ.');
          }
        }
      }
    ]);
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

  const renderHeader = () => {
    const now           = new Date();
    const newCount      = vocabs.filter(v => (v.repetition || 0) < 1).length;
    const masteredCount = vocabs.filter(v => (v.repetition || 0) >= 4).length;
    // Tất cả từ đã học ít nhất 1 lần (ôn tập FIFO không tăng level)
    const learnedCount  = vocabs.filter(v => (v.repetition || 0) >= 1).length;
    // Từ hay sai (có wrong_count > 0) — backend đã map vào vocabs response
    const wrongCount    = vocabs.filter(v => (v.wrong_count || 0) > 0).length;
    
    // Từ ĐẾN HẠN ôn tập (Golden Time) trong chính chủ đề này
    const dueCount      = vocabs.filter(v => 
      (v.repetition || 0) >= 1 && 
      v.next_review_at && 
      new Date(v.next_review_at) <= new Date(Date.now() + 2 * 60 * 1000)
    ).length;

    const isLearnNewDisabled = newCount === 0 || dueCount > 0;

    return (
      <View style={styles.headerInfo}>
        {displayImage ? (
          <Image source={{ uri: displayImage }} style={styles.headerBanner} />
        ) : null}
        <View style={styles.titleRow}>
          <Text style={styles.title}>{displayTitle}</Text>
        </View>
        {displayDesc ? <Text style={styles.desc}>{displayDesc}</Text> : null}

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{vocabs.length}</Text>
            <Text style={styles.statLabel}>Tổng số từ</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: Colors.primary }]}>{masteredCount}</Text>
            <Text style={styles.statLabel}>Thuộc lâu</Text>
          </View>
        </View>

        {/* Hàng 1: Học từ mới / Cần ôn tập trước */}
        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={[
              styles.actionBtn,
              dueCount > 0
                ? styles.dueBtn          // active — vàng đậm, nhấn được
                : { backgroundColor: Colors.primary },
              isLearnNewDisabled && dueCount === 0 && styles.disabledBtn
            ]} 
            disabled={isLearnNewDisabled && dueCount === 0}
            onPress={() => {
              if (dueCount > 0) {
                navigation.navigate('Quiz', { topicId, mode: 'golden_time', title: 'Cần ôn tập' });
              } else {
                navigation.navigate('Quiz', { topicId, mode: 'new', title: 'Học từ mới' });
              }
            }}
          >
            <Text style={[
              styles.actionBtnText,
              { color: '#1A1A1A' },
              isLearnNewDisabled && dueCount === 0 && styles.disabledText
            ]}>
              {dueCount > 0 ? `Cần ôn tập (${dueCount})` : `Học từ mới (${newCount})`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, styles.reviewBtn, learnedCount === 0 && styles.disabledBtn]} 
            disabled={learnedCount === 0}
            onPress={() => navigation.navigate('Quiz', { topicId, mode: 'review', title: 'Bài cũ' })}
          >
            <Ionicons name="repeat" size={18} color={learnedCount > 0 ? '#4CAF50' : '#999'} />
            <Text style={[styles.actionBtnText, { color: learnedCount > 0 ? '#2E7D32' : '#999' }, learnedCount === 0 && styles.disabledText]}>
              Bài cũ ({learnedCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Hàng 2: Ôn tập từ hay sai — disable khi chưa có từ sai */}
        {learnedCount > 0 && (
          <TouchableOpacity
            style={[styles.wrongWordsBtn, wrongCount === 0 && styles.disabledBtn]}
            disabled={wrongCount === 0}
            onPress={() => navigation.navigate('Quiz', { topicId, mode: 'wrong_words', title: 'Ôn tập từ hay sai' })}
          >
            <Ionicons name="alert-circle" size={18} color={wrongCount > 0 ? '#FF6B35' : '#999'} />
            <Text style={[styles.wrongWordsBtnText, wrongCount === 0 && styles.disabledText]}>
              {wrongCount > 0 ? `Ôn tập từ hay sai (${wrongCount} từ)` : 'Ôn tập từ hay sai'}
            </Text>
          </TouchableOpacity>
        )}

        <Text style={styles.listTitle}>Danh sách từ vựng</Text>
        <SearchInput 
          value={searchQuery} 
          onChange={setSearchQuery} 
          Colors={Colors} 
          styles={styles}
        />
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        {/* Navigation Bar vẫn hiển thị khi đang load */}
        <View style={styles.navBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={26} color={Colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.headerInfo}>
          <Skeleton width={220} height={32} borderRadius={8} style={{ marginBottom: 12 }} />
          <Skeleton width="90%" height={16} borderRadius={4} style={{ marginBottom: 24 }} />
          
          <View style={styles.statsRow}>
            <Skeleton width="48%" height={80} borderRadius={16} />
            <Skeleton width="48%" height={80} borderRadius={16} />
          </View>

          <View style={styles.actionRow}>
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

  const filteredVocabs = vocabs.filter(v => 
    v.target_word.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.native_meaning.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <View style={styles.navBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity style={[styles.deleteBtn, {backgroundColor: '#E8EAF6'}]} onPress={handleResetProgress}>
            <Ionicons name="refresh" size={24} color="#3F51B5" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.shareBtn, isPublic && { backgroundColor: '#E8F5E9' }]} onPress={() => setShareModalVisible(true)}>
            <Ionicons name={isPublic ? 'globe' : 'share-social'} size={24} color={isPublic ? '#4CAF50' : '#2196F3'} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteTopic}>
            <Ionicons name="trash" size={24} color="#F44336" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.deleteBtn, { backgroundColor: '#FFF8E1' }]} onPress={() => setEditOptionsVisible(true)}>
            <Ionicons name="create" size={22} color="#FFA000" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('CreateTopic', { existingTopicId: topicId, existingTopicName: displayTitle })}>
            <Ionicons name="add" size={28} color="#FF9800" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredVocabs}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => {
          const count      = item.repetition || 0;
          const isMastered = count >= 4;
          const wrongCnt   = item.wrong_count || 0;
          return (
            <View style={[styles.vocabCard, isMastered && styles.masteredCard]}>
              {item.image_url ? (
                <Image source={{ uri: item.image_url }} style={styles.vocabImg} />
              ) : (
                <View style={styles.vocabImgPlaceholder}>
                  <Text style={styles.vocabImgPlaceholderText}>{item.target_word.charAt(0).toUpperCase()}</Text>
                </View>
              )}
              <View style={styles.vocabContent}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={styles.targetWord}>{item.target_word}</Text>
                  <TouchableOpacity onPress={() => speak(item.target_word)} style={{ marginLeft: 8 }}>
                    <Ionicons name="volume-medium" size={20} color={Colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    onPress={() => {
                      setSelectedVocabToEdit({
                        targetWord: item.target_word,
                        nativeMeaning: item.native_meaning,
                        type: item.type,
                        pronunciation: item.pronunciation,
                        exampleTarget: item.example_target,
                        exampleNative: item.example_native,
                        imageUrl: item.image_url
                      });
                      setEditModalVisible(true);
                    }} 
                    style={{ marginLeft: 8 }}
                  >
                    <Ionicons name="pencil" size={18} color="#999" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.nativeMeaning}>{item.native_meaning}</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <View style={[styles.badge, isMastered ? styles.badgeMastered : styles.badgeLearning]}>
                  <Text style={[styles.badgeText, isMastered && styles.badgeTextMastered]}>
                    {isMastered ? 'Hoàn thành' : (count === 0 ? 'Mới' : `lv${count}`)}
                  </Text>
                </View>
                {wrongCnt > 0 && (
                  <View style={styles.badgeWrong}>
                    <Text style={styles.badgeWrongText}>✗ {wrongCnt}</Text>
                  </View>
                )}
              </View>
            </View>
          );
        }}
      />

      <SaveVocabModal 
         visible={isEditModalVisible}
         onClose={() => setEditModalVisible(false)}
         initialData={selectedVocabToEdit}
         isEditMode={true}
         vocabId={vocabs.find(v => v.target_word === selectedVocabToEdit?.targetWord)?._id}
         onSuccess={fetchVocabs}
      />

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
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  navBar: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    padding: 4,
  },
  deleteBtn: {
    padding: 6,
    backgroundColor: '#FFEBEE',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareBtn: {
    padding: 6,
    backgroundColor: '#E3F2FD',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtn: {
    padding: 4,
    backgroundColor: '#FFF3E0',
    borderRadius: 20,
  },
  headerInfo: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerBanner: {
    width: '100%',
    height: 180,
    borderRadius: 20,
    marginBottom: 20,
    backgroundColor: '#F5F5F5',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
    flex: 1,
  },
  desc: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 22,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  statItem: {
    flex: 1,
    backgroundColor: Colors.white,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 30,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  dueBtn: {
    backgroundColor: '#F59E0B',
    borderWidth: 0,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  reviewBtn: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  actionBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 15,
  },
  disabledBtn: {
    backgroundColor: '#EAEAEA',
    borderColor: '#EAEAEA',
    borderWidth: 0,
  },
  disabledText: {
    color: '#999',
  },
  wrongWordsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF0EB',
    borderWidth: 1.5,
    borderColor: '#FF6B35',
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 20,
  },
  wrongWordsBtnText: {
    color: '#FF6B35',
    fontWeight: '700',
    fontSize: 14,
  },
  minigameBtn: {
    backgroundColor: '#FBC02D',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -10,
    marginBottom: 20,
    shadowColor: '#FBC02D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  minigameBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 10,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 12,
  },
  vocabCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  masteredCard: {
    backgroundColor: '#F9FFF9',
    borderColor: '#E2F1E2',
  },
  vocabImg: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  vocabImgPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vocabImgPlaceholderText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
  },
  vocabContent: {
    flex: 1,
    marginLeft: 14,
  },
  targetWord: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  nativeMeaning: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeLearning: {
    backgroundColor: '#F0F0F0',
  },
  badgeMastered: {
    backgroundColor: '#4CAF50',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  badgeTextMastered: {
    color: Colors.white,
  },
  badgeWrong: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#FFEDE8',
  },
  badgeWrongText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF6B35',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  // Share bottom sheet
  shareSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  shareSheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  shareSheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 20,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.background,
    gap: 14,
  },
  shareOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareOptionText: {
    flex: 1,
  },
  shareOptionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 3,
  },
  shareOptionSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
