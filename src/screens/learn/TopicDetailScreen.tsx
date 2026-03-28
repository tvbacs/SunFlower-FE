import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image, Alert, Platform, TextInput } from 'react-native';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { useFocusEffect } from '@react-navigation/native';
import { speak } from '../../utils/speech';
import { SaveVocabModal } from '../../components/SaveVocabModal';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const TopicDetailScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { topicId, title, desc } = route.params;
  const [vocabs, setVocabs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const token = useAuthStore(state => state.token);
  const { showAlert } = useAlert();

  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [selectedVocabToEdit, setSelectedVocabToEdit] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');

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

  const handleShareTopic = async () => {
    await Clipboard.setStringAsync(topicId);
    showAlert('Đã chép mã', `Mã Topic: ${topicId}\nHãy gửi mã này cho bạn bè để chia sẻ nhé!`, 'success');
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

  const renderHeader = () => {
    const newCount      = vocabs.filter(v => (v.repetition || 0) < 1).length;
    const reviewCount   = vocabs.filter(v => (v.repetition || 0) >= 1 && (v.repetition || 0) < 4).length;
    const masteredCount = vocabs.filter(v => (v.repetition || 0) >= 4).length;

    return (
      <View style={styles.headerInfo}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
        </View>
        {desc ? <Text style={styles.desc}>{desc}</Text> : null}

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{vocabs.length}</Text>
            <Text style={styles.statLabel}>Tổng số từ</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: Colors.primary }]}>{masteredCount}</Text>
            <Text style={styles.statLabel}>Thuộc lầu</Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={[styles.actionBtn, newCount === 0 && styles.disabledBtn]} 
            disabled={newCount === 0}
            onPress={() => navigation.navigate('Quiz', { topicId, mode: 'new', title: 'Học từ mới' })}
          >
            <Text style={[styles.actionBtnText, newCount === 0 && styles.disabledText]}>
              Học từ mới ({newCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, styles.reviewBtn, reviewCount === 0 && styles.disabledBtn]} 
            disabled={reviewCount === 0}
            onPress={() => navigation.navigate('Quiz', { topicId, mode: 'review', title: 'Ôn tập' })}
          >
            <Ionicons name="repeat" size={20} color={reviewCount > 0 ? Colors.primary : '#999'} />
            <Text style={[styles.actionBtnText, { color: Colors.primary }, reviewCount === 0 && styles.disabledText]}>
              Ôn tập ({reviewCount})
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={styles.minigameBtn}
          onPress={() => navigation.navigate('MatchingGame', { topicId, title, vocabs })}
        >
          <Ionicons name="game-controller-outline" size={24} color="#FFF" />
          <Text style={styles.minigameBtnText}>Chơi Game Nối Từ (60s)</Text>
        </TouchableOpacity>

        <Text style={styles.listTitle}>Danh sách từ vựng</Text>
        
        <View style={[styles.searchContainer, { marginHorizontal: 0, marginTop: 8 }]}>
          <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm từ vựng..."
            placeholderTextColor={Colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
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
          <TouchableOpacity style={styles.shareBtn} onPress={handleShareTopic}>
            <Ionicons name="share-social" size={24} color="#2196F3" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteTopic}>
            <Ionicons name="trash" size={24} color="#F44336" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('CreateTopic', { existingTopicId: topicId, existingTopicName: title })}>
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
              <View style={[styles.badge, isMastered ? styles.badgeMastered : styles.badgeLearning]}>
                <Text style={[styles.badgeText, isMastered && styles.badgeTextMastered]}>
                  {isMastered ? 'Hoàn thành' : (count === 0 ? 'Mới' : `Trí nhớ: lv${count}`)}
                </Text>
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
  reviewBtn: {
    backgroundColor: '#FFF9D2',
    borderWidth: 1,
    borderColor: Colors.primary,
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
});
