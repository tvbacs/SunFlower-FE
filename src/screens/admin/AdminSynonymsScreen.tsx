import React, { useState, useCallback } from 'react';
import {  View, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator , Platform } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const AdminSynonymsScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const token = useAuthStore(s => s.token);
  const [vocabs, setVocabs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterText, setFilterText] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    try {
      // Lấy tất cả vocab có nhiều IPA (pronunciation chứa '=')
      // Dùng endpoint getVocabByTopic với topic_id = 'all' nếu có, hoặc loop qua topics
      const res = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/all-synonyms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setVocabs(res.data.data);
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchAll(); }, []));

  const handleSave = async (vocabId: string, targetWord: string) => {
    if (!editValue.trim()) return;
    setSaving(true);
    try {
      // Gửi dạng "targetWord=synonym1=synonym2" để backend tự tách
      const fullWord = `${targetWord}=${editValue.trim()}`;
      await axios.put(`${ENDPOINTS.API_URL}/vocabulary/${vocabId}`, 
        { target_word: fullWord },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert('✅ Đã lưu', `Từ đồng nghĩa của "${targetWord}" đã cập nhật!`);
      setEditingId(null);
      setEditValue('');
      fetchAll();
    } catch (err) {
      Alert.alert('Lỗi', 'Không thể lưu từ đồng nghĩa');
    } finally {
      setSaving(false);
    }
  };

  const filtered = vocabs.filter(v =>
    v.target_word?.toLowerCase().includes(filterText.toLowerCase()) ||
    v.synonym?.toLowerCase().includes(filterText.toLowerCase())
  );

  const renderItem = ({ item }: any) => {
    const isEditing = editingId === item._id;
    const ipaCount = item.pronunciation?.split('=').length || 1;
    const synonymCount = item.synonym ? item.synonym.split(/[=/]/).length : 0;
    const isMissing = ipaCount > 1 && synonymCount < ipaCount - 1;

    return (
      <View style={[styles.card, isMissing && styles.cardMissing]}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.wordText}>{item.target_word}</Text>
            <Text style={styles.meaningText} numberOfLines={1}>{item.native_meaning}</Text>
          </View>
          {isMissing && (
            <View style={styles.missingBadge}>
              <Text style={styles.missingText}>Thiếu</Text>
            </View>
          )}
        </View>

        {/* IPA Row */}
        <View style={styles.ipaRow}>
          <Ionicons name="volume-medium" size={14} color="#999" />
          <Text style={styles.ipaText} numberOfLines={1}>{item.pronunciation || '—'}</Text>
        </View>

        {/* Current Synonyms */}
        <View style={styles.synRow}>
          <Text style={styles.synLabel}>≈</Text>
          {item.synonym ? (
            <Text style={styles.synValue}>{item.synonym.split(/[=/]/).map((s: string) => s.trim()).join(', ')}</Text>
          ) : (
            <Text style={[styles.synValue, { color: '#CCC', fontStyle: 'italic' }]}>Chưa có từ đồng nghĩa</Text>
          )}
        </View>

        {/* Edit Area */}
        {isEditing ? (
          <View style={styles.editArea}>
            <TextInput
              style={styles.editInput}
              value={editValue}
              onChangeText={setEditValue}
              placeholder={`VD: durable=enduring`}
              placeholderTextColor="#BBB"
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.editHint}>Phân cách bằng dấu = nếu có nhiều từ đồng nghĩa</Text>
            <View style={styles.editBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => { setEditingId(null); setEditValue(''); }}
              >
                <Text style={styles.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={() => handleSave(item._id, item.target_word)}
                disabled={saving}
              >
                {saving ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.saveText}>Lưu</Text>}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => {
              setEditingId(item._id);
              setEditValue(item.synonym || '');
            }}
          >
            <Ionicons name="pencil" size={14} color="#1E88E5" />
            <Text style={styles.editBtnText}>Sửa từ đồng nghĩa</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sửa Từ Đồng Nghĩa</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={16} color="#999" />
        <TextInput
          style={styles.searchInput}
          value={filterText}
          onChangeText={setFilterText}
          placeholder="Tìm từ vựng..."
          placeholderTextColor="#BBB"
        />
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', color: '#999', marginTop: 40 }}>
              Không tìm thấy từ nào
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 14,
    backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  backBtn: { padding: 4 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FFF', margin: 16, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: '#EAEAEA',
  },
  searchInput: { flex: 1, fontSize: 15, color: '#1A1A1A' },
  card: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: '#EAEAEA',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 4 }, default: { elevation: 2, shadowColor: '#000' } }),
  },
  cardMissing: { borderColor: '#FFCC80', backgroundColor: '#FFFDF5' },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  wordText: { fontSize: 17, fontWeight: '800', color: '#1A1A1A' },
  meaningText: { fontSize: 13, color: '#888', marginTop: 2 },
  missingBadge: { backgroundColor: '#FF9800', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  missingText: { fontSize: 11, color: '#FFF', fontWeight: '700' },
  ipaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  ipaText: { fontSize: 12, color: '#AAA', fontStyle: 'italic', flex: 1 },
  synRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  synLabel: { fontSize: 16, color: '#D97706', fontWeight: 'bold' },
  synValue: { fontSize: 14, color: '#92400E', fontWeight: '600', flex: 1 },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 8, paddingHorizontal: 12,
    borderWidth: 1, borderColor: '#E3F2FD', borderRadius: 8,
    backgroundColor: '#F0F8FF', alignSelf: 'flex-start',
  },
  editBtnText: { fontSize: 13, color: '#1E88E5', fontWeight: '600' },
  editArea: { marginTop: 8 },
  editInput: {
    borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, color: '#1A1A1A', backgroundColor: '#FAFAFA',
  },
  editHint: { fontSize: 12, color: '#AAA', marginTop: 4, marginBottom: 10 },
  editBtns: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: '#F0F0F0' },
  cancelText: { fontSize: 14, color: '#555', fontWeight: '600' },
  saveBtn: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 8, backgroundColor: '#1E88E5' },
  saveText: { fontSize: 14, color: '#FFF', fontWeight: '700' },
});
