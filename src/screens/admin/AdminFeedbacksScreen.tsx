import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import dayjs from 'dayjs';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const AdminFeedbacksScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const token = useAuthStore(state => state.token);

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/feedback`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setFeedbacks(data.data);
      }
    } catch (err) {
      console.log('Fetch feedback error', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'pending' ? 'resolved' : 'pending';
    try {
      const { data } = await axios.patch(`${ENDPOINTS.API_URL}/feedback/${id}/status`, { status: nextStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setFeedbacks(prev => prev.map(f => f._id === id ? { ...f, status: nextStatus } : f));
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể cập nhật trạng thái');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Phản hồi</Text>
        <View style={{ width: 26 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={feedbacks}
          keyExtractor={item => item._id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={[styles.card, item.status === 'resolved' && { opacity: 0.6 }]}>
              <View style={styles.cardHeader}>
                <Text style={styles.username}>{item.user_id?.username || 'Người dùng Ẩn'}</Text>
                <Text style={styles.date}>{dayjs(item.createdAt).format('DD/MM/YYYY HH:mm')}</Text>
              </View>
              <Text style={styles.content}>{item.content}</Text>
              <View style={styles.footer}>
                <Text style={[styles.status, item.status === 'resolved' ? styles.statusDone : styles.statusPending]}>
                  {item.status === 'resolved' ? 'Đã xử lý' : 'Chưa xử lý'}
                </Text>
                <TouchableOpacity style={styles.toggleBtn} onPress={() => handleResolve(item._id, item.status)}>
                  <Text style={styles.toggleText}>{item.status === 'resolved' ? 'Đánh dấu chưa xử lý' : 'Đánh dấu đã xử lý'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 50 }}>Không có phản hồi nào</Text>}
        />
      )}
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
  headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.text },
  card: { backgroundColor: Colors.white, padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#EEE' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  username: { fontWeight: '700', fontSize: 15, color: Colors.text },
  date: { fontSize: 12, color: Colors.textSecondary },
  content: { fontSize: 15, lineHeight: 22, color: Colors.text, marginBottom: 12 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 12 },
  status: { fontSize: 13, fontWeight: 'bold' },
  statusPending: { color: '#F57C00' },
  statusDone: { color: '#4CAF50' },
  toggleBtn: { backgroundColor: '#F0F0F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  toggleText: { fontSize: 13, color: '#333', fontWeight: '500' },
});
