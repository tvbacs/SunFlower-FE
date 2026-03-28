import { SafeAreaView } from 'react-native-safe-area-context';
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';

export const AdminDashboard = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Panel</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('AdminUsers')}>
          <View style={[styles.iconBox, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="people" size={28} color="#1E88E5" />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Quản lý Người dùng</Text>
            <Text style={styles.cardSub}>Xem danh sách, xoá tài khoản vi phạm</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('AdminReports')}>
          <View style={[styles.iconBox, { backgroundColor: '#FFEBEE' }]}>
            <Ionicons name="warning" size={28} color="#F44336" />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Báo cáo Bài viết</Text>
            <Text style={styles.cardSub}>Xử lý các bài viết bị người dùng báo cáo</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('AdminFeedbacks')}>
          <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
            <Ionicons name="chatbubbles" size={28} color="#4CAF50" />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Phản hồi Ứng dụng</Text>
            <Text style={styles.cardSub}>Đọc góp ý, báo lỗi từ người dùng</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('AdminSynonyms')}>
          <View style={[styles.iconBox, { backgroundColor: '#FFF8E1' }]}>
            <Ionicons name="git-branch" size={28} color="#FFA000" />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>Sửa Từ Đồng Nghĩa</Text>
            <Text style={styles.cardSub}>Cập nhật hàng loạt synonym cho từ vựng</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#999" />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 16,
    backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  backBtn: { padding: 4 },
  content: { padding: 20, gap: 16 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white,
    padding: 16, borderRadius: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  iconBox: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  cardText: { flex: 1, marginLeft: 16 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  cardSub: { fontSize: 13, color: Colors.textSecondary },
});
