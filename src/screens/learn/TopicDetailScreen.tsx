import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image, Alert, Platform, Modal, SafeAreaView } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { useFocusEffect } from '@react-navigation/native';
import { speak } from '../../utils/speech';

import { ENDPOINTS } from '../../constants/endpoints';

import { useTheme } from '../../contexts/ThemeContext';
import { Skeleton } from '../../components/common/Skeleton';

const SearchInput = ({ value, onChange, Colors, styles }: any) => {
  return (
    <View style={[
      styles.searchContainer, 
      { 
        marginHorizontal: 0, 
        marginTop: 8,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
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

  const handleDeleteVocab = (vocabId: string, word: string) => {
    Alert.alert(
      'Xác nhận xóa',
      `Bạn có chắc chắn muốn xóa từ "${word}" khỏi chủ đề này không?`,
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Xóa', 
          style: 'destructive', 
          onPress: async () => {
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
          }
        }
      ]
    );
  };

  const handleNavigateToQuiz = (mode: string, titleSuffix: string) => {
    showAlert(
      '💡 Chú ý',
      'Trong quá trình làm bài, hãy chú ý đến các Từ đồng nghĩa (nếu có) để trả lời chính xác nhất nhé!',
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

    return (
      <View style={styles.headerInfo}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{displayTitle}</Text>
        </View>
        {displayDesc ? <Text style={styles.desc}>{displayDesc}</Text> : null}

        <View style={styles.headerCard}>
          <View style={styles.headerCardLeft}>
            <View style={[styles.statIconBox, { backgroundColor: 'rgba(0, 191, 255, 0.15)' }]}>
              <Ionicons name="book" size={20} color="#00BFFF" />
            </View>
            <View>
              <Text style={styles.statValue}>{vocabs.length}</Text>
              <Text style={styles.statLabel}>Từ vựng</Text>
            </View>
          </View>

          <TouchableOpacity 
            style={[
              styles.mainActionBtn,
              dueCount > 0 ? styles.dueBtn : { backgroundColor: Colors.primary },
              isLearnNewDisabled && dueCount === 0 && styles.disabledBtn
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
            <Text style={[
              styles.mainActionBtnText,
              { color: '#FFFFFF' },
              isLearnNewDisabled && dueCount === 0 && styles.disabledText
            ]}>
              {dueCount > 0 ? `Cần ôn tập (${dueCount})` : `Học mới (5/${newCount})`}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.secondaryActionRow}>
          <TouchableOpacity 
            style={[styles.smallActionBtn, styles.reviewBtn, learnedCount === 0 && styles.disabledBtn]} 
            disabled={learnedCount === 0}
            onPress={() => handleNavigateToQuiz('review', 'Bài cũ')}
          >
            <Ionicons name="repeat" size={16} color={learnedCount > 0 ? '#4CAF50' : '#999'} />
            <Text style={[styles.smallActionBtnText, { color: learnedCount > 0 ? '#2E7D32' : '#999' }, learnedCount === 0 && styles.disabledText]}>
              Bài cũ ({learnedCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.smallActionBtn, styles.wrongWordsBtn, (wrongCount === 0 || learnedCount === 0) && styles.disabledBtn]}
            disabled={wrongCount === 0 || learnedCount === 0}
            onPress={() => handleNavigateToQuiz('wrong_words', 'Ôn tập từ hay sai')}
          >
            <Ionicons name="alert-circle" size={16} color={wrongCount > 0 ? '#FF6B35' : '#999'} />
            <Text style={[styles.smallActionBtnText, { color: wrongCount > 0 ? '#FF6B35' : '#999' }, (wrongCount === 0 || learnedCount === 0) && styles.disabledText]} numberOfLines={1}>
              Từ hay sai ({wrongCount})
            </Text>
          </TouchableOpacity>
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
            backgroundColor: Colors.white || '#FFFFFF',
            borderRadius: 20,
            paddingHorizontal: 14,
            paddingVertical: 13,
            flexDirection: 'row',
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.1,
            shadowRadius: 8,
            elevation: 4,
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
          <Text style={{ flex: 1, fontSize: 15, color: '#94A3B8', fontWeight: '500' }}>Tìm kiếm từ vựng...</Text>
          <Ionicons name="chevron-forward" size={18} color={Colors.primary + '80'} />
        </TouchableOpacity>
      </View>
    );
  }, [vocabs, Colors, displayTitle, displayDesc, styles]);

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
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={headerComponent}
        renderItem={({ item }) => {
          const count      = item.repetition || 0;
          const isMastered = count >= 4;
          const wrongCnt   = item.wrong_count || 0;
          return (
            <View style={styles.vocabCard}>
              {item.image_url ? (
                <Image source={{ uri: item.image_url }} style={styles.vocabImg} />
              ) : (
                <View style={[styles.vocabImgPlaceholder, { backgroundColor: Colors.primary + '10' }]}>
                  <Text style={[styles.vocabImgPlaceholderText, { color: Colors.primary }]}>{item.target_word.replace(/[{}]/g, '').charAt(0).toUpperCase()}</Text>
                </View>
              )}

              <View style={styles.vocabContent}>
                {/* Left Part: Text (Shrinkable) */}
                <View style={{ flex: 1, flexShrink: 1, marginRight: 10 }}>
                  <Text 
                    style={styles.targetWord} 
                    numberOfLines={1} 
                    ellipsizeMode="tail"
                  >
                    {item.target_word.replace(/[{}]/g, '')}
                  </Text>
                  <Text 
                    style={styles.nativeMeaning} 
                    numberOfLines={1} 
                    ellipsizeMode="tail"
                  >
                    {item.native_meaning}
                  </Text>
                  {item.synonym ? (
                    <Text 
                      style={{ fontSize: 13, color: '#F59E0B', fontWeight: '600', marginTop: 2 }} 
                      numberOfLines={1} 
                      ellipsizeMode="tail"
                    >
                      ≈ {item.synonym.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean).join(', ')}
                    </Text>
                  ) : null}
                  {item.description ? (
                    <Text 
                      style={styles.descriptionText} 
                      numberOfLines={2} 
                      ellipsizeMode="tail"
                    >
                      {item.description}
                    </Text>
                  ) : null}
                </View>
                
                {/* Right Part: Actions & Badge (Fixed) */}
                <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}>
                  <TouchableOpacity 
                    onPress={() => handleDeleteVocab(item._id, item.target_word)} 
                    style={[styles.iconBtn, { backgroundColor: '#FFEBEE' }]}
                  >
                    <Ionicons name="trash-outline" size={18} color="#F44336" />
                  </TouchableOpacity>

                  <TouchableOpacity 
                    onPress={() => {
                      navigation.navigate('EditVocab', {
                        vocabId: item._id,
                        topicId: topicId,
                        initialData: {
                          targetWord: item.synonym 
                            ? `${item.target_word} = ${item.synonym.replace(/, /g, ' = ')}` 
                            : item.target_word,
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
                    style={styles.iconBtn}
                  >
                    <Ionicons name="create-outline" size={20} color="#FFF" />
                  </TouchableOpacity>


                  <View style={{ marginLeft: 6, minWidth: 45, alignItems: 'center' }}>
                    <View style={[styles.badge, styles.badgeLearning, count >= 4 && { backgroundColor: Colors.primary + '15' }]}>
                      <Text style={[styles.badgeText, count >= 4 && { color: Colors.primary, fontWeight: '700' }]}>
                        {count === 0 ? 'Mới' : `lv${count}`}
                      </Text>
                    </View>

                    {wrongCnt > 0 && (
                      <View style={styles.badgeWrong}>
                        <Text style={styles.badgeWrongText}>✗ {wrongCnt}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>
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
                      targetWord: item.synonym 
                        ? `${item.target_word} = ${item.synonym.replace(/, /g, ' = ')}` 
                        : item.target_word,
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
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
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
    backgroundColor: '#F5F5F5',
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
    backgroundColor: '#F3F4F6',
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
  headerCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  headerCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  mainActionBtn: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainActionBtnText: {
    fontSize: 14,
    fontWeight: '800',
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
    paddingVertical: 18,
    borderRadius: 22,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  smallActionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dueBtn: {
    backgroundColor: Colors.primary + 'CC',
  },
  reviewBtn: {
    backgroundColor: '#E8F5E9',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  wrongWordsBtn: {
    backgroundColor: '#FFF0EB',
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  disabledBtn: {
    backgroundColor: '#F5F5F5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  disabledText: {
    color: '#BDBDBD',
  },

  minigameBtn: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -10,
    marginBottom: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  minigameBtnText: {
    color: '#FFF',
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
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 16,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
  },

  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  masteredCard: {
    backgroundColor: '#F9FFF9',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  descriptionText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontStyle: 'italic',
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
    color: '#000',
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
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    height: 54,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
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
