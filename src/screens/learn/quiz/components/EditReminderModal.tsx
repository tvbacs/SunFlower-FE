import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../../constants/colors';

interface EditReminderModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  flaggedVocabs: any[];
  onEditVocab: (vocab: any) => void;
}

export const EditReminderModal: React.FC<EditReminderModalProps> = ({
  visible,
  onClose,
  onConfirm,
  flaggedVocabs,
  onEditVocab,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Ionicons name="notifications" size={24} color="#D97706" />
              <Text style={styles.title}>Nhắc nhở sửa từ</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            Bạn đã đánh dấu {flaggedVocabs.length} từ cần được chỉnh sửa. Bạn muốn xử lý ngay không?
          </Text>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {flaggedVocabs.map((vocab, index) => (
              <View key={vocab.id || index} style={styles.vocabItem}>
                <View style={styles.vocabInfo}>
                  <Text style={styles.targetWord}>{vocab.target_word}</Text>
                  <Text style={styles.nativeMeaning} numberOfLines={1}>{vocab.native_meaning}</Text>
                </View>
                <TouchableOpacity 
                  style={styles.editBtn} 
                  onPress={() => onEditVocab(vocab)}
                >
                  <Text style={styles.editBtnText}>Sửa ngay</Text>
                  <Ionicons name="chevron-forward" size={16} color="#3B82F6" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.skipBtn} onPress={onConfirm}>
              <Text style={styles.skipBtnText}>Để sau</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={onConfirm}>
              <Text style={styles.primaryBtnText}>Đã hiểu</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: '#fff',
    borderRadius: 24,
    width: '100%',
    maxHeight: '80%',
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
  },
  closeBtn: {
    padding: 4,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748B',
    lineHeight: 22,
    marginBottom: 20,
  },
  list: {
    marginBottom: 20,
  },
  vocabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  vocabInfo: {
    flex: 1,
    paddingRight: 10,
  },
  targetWord: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  nativeMeaning: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B82F6',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
  },
  skipBtn: {
    flex: 1,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
  },
  skipBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#64748B',
  },
  primaryBtn: {
    flex: 2,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    backgroundColor: '#3B82F6',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
