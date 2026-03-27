import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Image } from 'react-native';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const AdminUsersScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const token = useAuthStore(state => state.token);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setUsers(data.data);
      }
    } catch (err) {
      console.log('Fetch users error', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = (userId: string) => {
    Alert.alert('Xoá người dùng', 'Bạn có chắc chắn muốn xoá tài khoản này? Hành động này không thể hoàn tác.', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Xoá', style: 'destructive', onPress: async () => {
          try {
            const { data } = await axios.delete(`${ENDPOINTS.API_URL}/users/${userId}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (data.success) {
              setUsers(prev => prev.filter(u => u._id !== userId));
            }
          } catch (error: any) {
            Alert.alert('Lỗi', error.response?.data?.message || 'Không thể xoá');
          }
        }
      }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={26} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Người dùng</Text>
        <View style={{ width: 26 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={users}
          keyExtractor={item => item._id}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <View style={styles.userCard}>
              <Image source={{ uri: item.avatar_url || 'https://i.pravatar.cc/150' }} style={styles.avatar} />
              <View style={styles.userInfo}>
                <Text style={styles.username}>{item.username} {item.role === 'admin' && '👑'}</Text>
                <Text style={styles.email}>{item.email}</Text>
                <Text style={styles.points}>Điểm: {item.total_points}</Text>
              </View>
              {item.role !== 'admin' && (
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteUser(item._id)}>
                  <Ionicons name="trash" size={20} color="#F44336" />
                </TouchableOpacity>
              )}
            </View>
          )}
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
  userCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white,
    padding: 16, borderRadius: 12, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  userInfo: { flex: 1, marginLeft: 12 },
  username: { fontSize: 16, fontWeight: '700', color: Colors.text },
  email: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  points: { fontSize: 13, fontWeight: '600', color: '#4CAF50', marginTop: 4 },
  deleteBtn: { padding: 10, backgroundColor: '#FFEBEE', borderRadius: 8 },
});
