import React from 'react';
import { 
  View, StyleSheet, TouchableOpacity, FlatList, Modal, ScrollView, Dimensions,
  Platform
} from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderButton } from '../../components/common/HeaderButton';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';

export const GrammarPartDetailScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { partId, title, subtitle, color, lessons } = route.params as {
    partId: string;
    title: string;
    subtitle: string;
    color: string;
    lessons: { id: string; title: string; subtitle?: string; content?: string }[];
  };

  const [showToeicTypeModal, setShowToeicTypeModal] = React.useState(false);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: color }]}>
        <HeaderButton 
          type="back" 
          onPress={() => navigation.goBack()} 
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSub}>{subtitle}</Text>
        </View>
        <View style={styles.lessonCountBadge}>
          <Text style={styles.lessonCountText}>{lessons.length} bài</Text>
        </View>
      </View>

      {/* Nút Luyện tập Đặc biệt cho Part 2 */}
      {partId === 'toeic_part2' && (
        <TouchableOpacity 
          style={styles.specialPracticeBtn} 
          onPress={() => navigation.navigate('ToeicPart2', { type: 'all', title: 'Tổng hợp Part 2' })}
        >
          <View style={styles.practiceIconBox}>
             <Ionicons name="headset" size={24} color="#FFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.practiceTitle}>Luyện tập Part 2 chuyên sâu</Text>
            <Text style={styles.practiceSub}>Chiến thuật Tips & Traps chuyên sâu</Text>
          </View>
          <Ionicons name="chevron-forward-circle" size={28} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
      )}

      {/* Danh sách bài học */}
      <FlatList
        data={lessons}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={56} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Chưa có bài học</Text>
            <Text style={styles.emptySub}>Nội dung sẽ được cập nhật sớm!</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.75}
            onPress={() =>
              navigation.navigate('GrammarLesson', { 
                topicArea: item.title, 
                lessonId: item.id,
                content: item.content // Truyền luôn nội dung tĩnh nếu có
              })
            }
          >
            <View style={[styles.indexBadge, { backgroundColor: color }]}>
              <Text style={styles.indexText}>{index + 1}</Text>
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {!!item.subtitle && (
                <Text style={styles.cardSub} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}
        ListFooterComponent={<View style={{ height: 40 }} />}
      />

      {/* TOEIC Type Selector Modal */}
      <Modal visible={showToeicTypeModal} transparent animationType="slide" onRequestClose={() => setShowToeicTypeModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn dạng luyện tập 🎯</Text>
                <HeaderButton 
                  type="close" 
                  onPress={() => setShowToeicTypeModal(false)} 
                />
            </View>
            <Text style={styles.sectionLabel}>Luyện tập chuyên biệt theo từng dạng:</Text>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.toeicGrid}>
                {[
                  { id: 'who', label: 'Who', icon: 'person' },
                  { id: 'where', label: 'Where', icon: 'location' },
                  { id: 'when', label: 'When', icon: 'time' },
                  { id: 'why', label: 'Why', icon: 'help-circle' },
                  { id: 'what', label: 'What', icon: 'help-buoy' },
                  { id: 'which', label: 'Which', icon: 'git-branch' },
                  { id: 'how', label: 'How', icon: 'construct' },
                  { id: 'choice_or', label: 'Choice (Or)', icon: 'swap-horizontal' },
                  { id: 'tag_question', label: 'Tag Question', icon: 'chatbox-ellipses' },
                  { id: 'yes_no', label: 'Yes/No', icon: 'checkmark-done' },
                  { id: 'suggestion', label: 'Suggestion', icon: 'bulb' },
                  { id: 'statement', label: 'Statement', icon: 'megaphone' },
                ].map((item) => (
                  <TouchableOpacity 
                    key={item.id} 
                    style={styles.toeicTypeItem}
                    onPress={() => {
                      setShowToeicTypeModal(false);
                      navigation.navigate('ToeicPart2', { type: item.id, title: item.label });
                    }}
                  >
                    <View style={styles.toeicTypeIcon}>
                      <Ionicons name={item.icon as any} size={22} color="#FFF" />
                    </View>
                    <Text style={styles.toeicTypeLabel}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 20,
      gap: 12,
    },
    backBtn: { padding: 4 },
    headerTitle: {
      fontSize: 22,
      fontWeight: '900',
      color: '#FFF',
    },
    headerSub: {
      fontSize: 14,
      color: 'rgba(255,255,255,0.85)',
      marginTop: 2,
      fontWeight: '500',
    },
    lessonCountBadge: {
      backgroundColor: 'rgba(255,255,255,0.25)',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
    },
    lessonCountText: {
      color: '#FFF',
      fontSize: 13,
      fontWeight: '700',
    },

    list: {
      paddingHorizontal: 20,
      paddingTop: 20,
    },

    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.white,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      gap: 14,
      ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.05, shadowRadius: 8 }, default: { elevation: 2, shadowColor: '#000' } }),
      borderWidth: 1,
      borderColor: '#F3F4F6',
    },
    indexBadge: {
      width: 40,
      height: 40,
      borderRadius: 13,
      justifyContent: 'center',
      alignItems: 'center',
    },
    indexText: {
      color: '#FFF',
      fontSize: 16,
      fontWeight: '800',
    },
    cardText: { flex: 1 },
    cardTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: Colors.text,
      marginBottom: 3,
    },
    cardSub: {
      fontSize: 13,
      color: Colors.textSecondary,
    },

    emptyBox: {
      alignItems: 'center',
      paddingTop: 80,
      paddingHorizontal: 40,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: Colors.text,
      marginTop: 16,
    },
    emptySub: {
      fontSize: 15,
      color: Colors.textSecondary,
      marginTop: 8,
      textAlign: 'center',
    },
    specialPracticeBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#EF4444',
      marginHorizontal: 20,
      marginTop: 16,
      padding: 16,
      borderRadius: 24,
      ...Platform.select({ ios: { shadowColor: '#EF4444', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.25, shadowRadius: 10 }, default: { elevation: 6, shadowColor: '#EF4444' } }),
    },
    practiceIconBox: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: 'rgba(255,255,255,0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    practiceTitle: {
      fontSize: 18,
      fontWeight: '800',
      color: '#FFF',
    },
    practiceSub: {
      fontSize: 13,
      color: 'rgba(255,255,255,0.85)',
      fontWeight: '500',
    },
    // Modal & Toeic Grid Styles
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: '#FFF',
      borderTopLeftRadius: 32,
      borderTopRightRadius: 32,
      padding: 24,
      paddingBottom: 40,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: '#1F2937',
    },
    closeBtn: {
      padding: 4,
    },
    sectionLabel: {
      fontSize: 15,
      fontWeight: '700',
      color: '#6B7280',
      marginBottom: 16,
    },
    toeicGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    toeicTypeItem: {
      width: (Dimensions.get('window').width - 72) / 2,
      backgroundColor: '#F9FAFB',
      borderRadius: 18,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#F3F4F6',
    },
    toeicTypeIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: '#EF4444',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    toeicTypeLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: '#374151',
    },
  });
