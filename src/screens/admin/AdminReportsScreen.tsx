import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Image } from 'react-native';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import dayjs from 'dayjs';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const AdminReportsScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const token = useAuthStore(state => state.token);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/reports`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setReports(data.data);
      }
    } catch (err) {
      console.log('Fetch reports error', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'pending' ? 'resolved' : 'pending';
    try {
      const { data } = await axios.patch(`${ENDPOINTS.API_URL}/reports/${id}/status`, { status: nextStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setReports(prev => prev.map(r => r._id === id ? { ...r, status: nextStatus } : r));
      }
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể cập nhật trạng thái');
    }
  };

  const handleGoToPost = (report: any) => {
    if (!report.post_id) {
      Alert.alert('Lỗi', 'Bài viết này không còn tồn tại');
      return;
    }
    // TODO: Ideally navigate to a PostDetail screen. If it doesn't exist, we can show an alert or navigate to Home.
    // Assuming there is no PostDetail, we'll just alert the post content for now, or if they have a generic post viewer, we could route there.
    Alert.alert('Nội dung bài viết', report.post_id.content || 'Bài viết trống');
  };

  const handleDeletePost = async (report: any) => {
    if (!report.post_id) return;
    Alert.alert('Cảnh báo', 'Bạn có chắc chắn muốn xoá bài viết vi phạm này?', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Xoá', style: 'destructive', onPress: async () => {
        try {
          const { data } = await axios.delete(`${ENDPOINTS.API_URL}/posts/${report.post_id._id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (data.success) {
            Alert.alert('Thành công', 'Đã xoá bài viết');
            // update local state
            setReports(prev => prev.map(r => r._id === report._id ? { ...r, post_id: null, status: 'resolved' } : r));
          }
        } catch (error) {
          Alert.alert('Lỗi', 'Không thể xoá bài viết');
        }
      }}
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Báo cáo</Text>
        <View style={{ width: 26 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={item => item._id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <TouchableOpacity style={[styles.card, item.status === 'resolved' && { opacity: 0.6 }]} onPress={() => handleGoToPost(item)}>
              <View style={styles.cardHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="warning" size={20} color="#F44336" style={{ marginRight: 6 }} />
                  <Text style={styles.username}>{item.reported_by?.username} báo cáo</Text>
                </View>
                <Text style={styles.date}>{dayjs(item.createdAt).format('DD/MM/YYYY HH:mm')}</Text>
              </View>
              <Text style={styles.reason}>Lý do: {item.reason}</Text>
              
              <View style={styles.postPreview}>
                {item.post_id ? (
                  <>
                    <Text style={styles.postAuthor}>Post bởi: {item.post_id.user_id?.username}</Text>
                    <Text style={styles.postContent} numberOfLines={2}>"{item.post_id.content}"</Text>
                  </>
                ) : (
                  <Text style={[styles.postContent, { fontStyle: 'italic', color: '#999' }]}>[Bài viết đã bị xoá]</Text>
                )}
              </View>

              <View style={styles.footer}>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: item.status === 'resolved' ? '#E8F5E9' : '#FFF3E0' }]} onPress={() => handleResolve(item._id, item.status)}>
                  <Text style={[styles.actionText, { color: item.status === 'resolved' ? '#4CAF50' : '#FF9800' }]}>
                    {item.status === 'resolved' ? 'Đã xử lý' : 'Đánh dấu xử lý'}
                  </Text>
                </TouchableOpacity>
                
                {item.post_id && (
                  <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#FFEBEE', marginLeft: 10 }]} onPress={() => handleDeletePost(item)}>
                    <Text style={[styles.actionText, { color: '#F44336' }]}>Xoá Post</Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 50 }}>Không có báo cáo nào</Text>}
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
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  username: { fontWeight: '700', fontSize: 14, color: Colors.text },
  date: { fontSize: 12, color: Colors.textSecondary },
  reason: { fontSize: 15, fontWeight: '600', color: '#F44336', marginBottom: 10 },
  postPreview: { backgroundColor: '#F9F9F9', padding: 12, borderRadius: 8, marginBottom: 16, borderWidth: 1, borderColor: '#EAEAEA' },
  postAuthor: { fontSize: 13, fontWeight: '700', color: '#555', marginBottom: 4 },
  postContent: { fontSize: 14, color: '#333', fontStyle: 'italic' },
  footer: { flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 12 },
  actionBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  actionText: { fontSize: 13, fontWeight: 'bold' },
});
