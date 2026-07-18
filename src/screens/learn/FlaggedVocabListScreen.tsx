import React from 'react';
import { 
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  Platform
} from 'react-native';
import { Text } from '../../components/common/CustomText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useVocabEditStore } from '../../store/vocabEditStore';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../constants/colors';
import { HeaderButton } from '../../components/common/HeaderButton';

export const FlaggedVocabListScreen = ({ navigation }: any) => {
  const { flaggedVocabs, removeFlaggedVocab, clearAll } = useVocabEditStore();
  const currentUser = useAuthStore(state => state.user) as any;
  const currentUserId = currentUser?._id;

  const userFlaggedVocabs = React.useMemo(() => {
    return flaggedVocabs.filter(v => v.user_id === currentUserId);
  }, [flaggedVocabs, currentUserId]);

  const handleEdit = (vocab: any) => {
    // Gộp từ đồng nghĩa từ cả target_word (sau =) và trường synonym
    const base = vocab.target_word?.split('=')?.[0]?.trim() || '';
    const fromTargetWord = vocab.target_word?.includes('=')
      ? vocab.target_word.split('=').slice(1).map((s: string) => s.trim()).filter(Boolean)
      : [];
    const fromSynonym = vocab.synonym
      ? vocab.synonym.split(/[,;]+/).map((s: string) => s.trim()).filter(Boolean)
      : [];
    const allSynonyms = [...new Set([...fromTargetWord, ...fromSynonym])];
    const mergedTargetWord = allSynonyms.length > 0 ? `${base} = ${allSynonyms.join(' = ')}` : base;

    navigation.navigate('Main', {
      screen: 'Learn',
      params: {
        screen: 'EditVocab',
        params: {
          vocabId: vocab._id,
          topicId: vocab.topic_id,
          initialData: {
            targetWord: mergedTargetWord,
            nativeMeaning: vocab.native_meaning,
            type: vocab.type,
            pronunciation: vocab.pronunciation,
            exampleTarget: vocab.example_target,
            exampleNative: vocab.example_native,
            imageUrl: vocab.image_url,
            description: vocab.description,
          },
        },
      },
    });
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.categoryBadge}>
          <Ionicons name="alert-circle-outline" size={12} color={Colors.primary} />
          <Text style={styles.categoryText}>Nhắc nhở chỉnh sửa</Text>
        </View>
        <TouchableOpacity 
          style={styles.removeBtn}
          onPress={() => removeFlaggedVocab(item._id, currentUserId)}
        >
          <Ionicons name="close-circle" size={24} color="#FF4B4B" />
        </TouchableOpacity>
      </View>

      <View style={styles.cardContent}>
        <View style={styles.wordInfo}>
          <Text style={styles.targetWord}>{item.target_word}</Text>
          <Text style={styles.nativeMeaning}>{item.native_meaning}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <TouchableOpacity 
          style={styles.editBtn}
          onPress={() => handleEdit(item)}
        >
          <Ionicons name="create-outline" size={18} color={Colors.primary} />
          <Text style={styles.editBtnText}>Chỉnh sửa ngay</Text>
        </TouchableOpacity>
        <Text style={styles.dateText}>
          {new Date(item.flaggedAt).toLocaleDateString('vi-VN')}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <HeaderButton type="back" onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Trung tâm thông báo</Text>
        {userFlaggedVocabs.length > 0 ? (
          <TouchableOpacity onPress={() => clearAll(currentUserId)}>
            <Text style={styles.clearAllText}>Xoá hết</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <FlatList
        data={userFlaggedVocabs}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="notifications-off-outline" size={80} color="#CBD5E1" />
            </View>
            <Text style={styles.emptyTitle}>Trung tâm thông báo</Text>
            <Text style={styles.emptySub}>Chào mừng bạn! Hiện tại chưa có thông báo hoặc lời nhắc nào dành cho bạn. Các cập nhật từ hệ thống và nhắc nhở học tập sẽ xuất hiện tại đây.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
  },
  clearAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF4B4B',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10 }, default: { elevation: 2, shadowColor: '#000' } }),
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '10',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    textTransform: 'uppercase',
  },
  cardContent: {
    marginBottom: 16,
  },
  wordInfo: {
    flex: 1,
  },
  targetWord: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 4,
  },
  nativeMeaning: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  removeBtn: {
    padding: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '15',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  dateText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
});
