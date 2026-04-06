import { SafeAreaView } from 'react-native-safe-area-context';
import React from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';

const topics = [
  { id: '1', title: 'Các Thì Tiếng Anh (Tenses)', desc: 'Hiện tại, quá khứ, tương lai...', icon: 'time-outline', color: '#4CAF50' },
  { id: '2', title: 'Câu Điều Kiện (Conditionals)', desc: 'Loại 1, 2, 3 và câu điều kiện hỗn hợp', icon: 'git-branch-outline', color: '#2196F3' },
  { id: '3', title: 'Câu Bị Động (Passive Voice)', desc: 'Cách chuyển đổi chủ động sang bị động', icon: 'swap-horizontal-outline', color: '#9C27B0' },
  { id: '4', title: 'Mệnh Đề Quan Hệ (Relative Clauses)', desc: 'Who, whom, which, that, whose...', icon: 'link-outline', color: '#FF9800' },
  { id: '5', title: 'Câu Tường Thuật (Reported Speech)', desc: 'Trực tiếp và gián tiếp', icon: 'chatbubbles-outline', color: '#F44336' },
  { id: '6', title: 'Động Từ Khuyết Thiếu (Modal Verbs)', desc: 'Can, could, may, might, must...', icon: 'hand-left-outline', color: '#00BCD4' },
  { id: '7', title: 'Giới Từ (Prepositions)', desc: 'In, on, at, by, with, about...', icon: 'pin-outline', color: '#795548' },
  { id: '8', title: 'Câu Ước (Wish / If Only)', desc: 'Cấu trúc phàn nàn và hối tiếc', icon: 'star-outline', color: '#FFEB3B' },
  { id: '9', title: 'Từ Nối & Liên Từ (Conjunctions)', desc: 'And, but, so, because, although...', icon: 'git-merge-outline', color: '#3F51B5' },
  { id: '10', title: 'Danh Động Từ & Động Từ Nguyên Mẫu', desc: 'Gerunds (V-ing) và To-infinitive', icon: 'play-forward-outline', color: '#607D8B' },
];

export const GrammarListScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Học Ngữ Pháp</Text>
        <Ionicons name="sparkles" size={24} color="#FFC107" />
      </View>
      <View style={{ paddingHorizontal: 20, paddingBottom: 15 }}>
        <Text style={{ fontSize: 16, color: Colors.textSecondary, lineHeight: 22 }}>
          Lựa chọn một chủ đề bên dưới. Trợ lý AI sẽ biên soạn ngay cho bạn một bài giảng ngắn gọn kèm bài tập thực hành!
        </Text>
      </View>
      <FlatList
        data={topics}
        contentContainerStyle={{ padding: 20, paddingTop: 0 }}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.card} 
            onPress={() => navigation.navigate('GrammarLesson', { topicArea: item.title })}
          >
            <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
              <Ionicons name={item.icon} size={28} color={item.color} />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc}>{item.desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#ccc" />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text, flex: 1, marginLeft: 16 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, padding: 16, borderRadius: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width:0, height:2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  iconContainer: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  cardDesc: { fontSize: 14, color: Colors.textSecondary },
});
