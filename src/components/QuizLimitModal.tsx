import React from 'react';
import { View, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Text } from './common/CustomText';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../contexts/ThemeContext';
import { useSettingsStore } from '../store/settingsStore';
import { Shadows } from '../constants/designTokens';

interface QuizLimitModalProps {
  visible: boolean;
  onClose: () => void;
}

export const QuizLimitModal: React.FC<QuizLimitModalProps> = ({ visible, onClose }) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const { quizLimit, setQuizLimit } = useSettingsStore();

  const options = [
    { id: 3, label: 'Thong thả', desc: 'Học nhẹ nhàng, 3 từ/phiên', icon: 'cafe-outline', color: '#10B981' },
    { id: 5, label: 'Tiêu chuẩn', desc: 'Mức độ khuyến nghị, 5 từ/phiên', icon: 'star-outline', color: '#F59E0B' },
    { id: 10, label: 'Tập trung', desc: 'Nhanh hơn một chút, 10 từ/phiên', icon: 'flash-outline', color: '#3B82F6' },
    { id: 20, label: 'Siêu tốc', desc: 'Dành cho người muốn học nhanh', icon: 'rocket-outline', color: '#EF4444' },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Số từ mỗi phiên</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {options.map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.optionCard,
                  quizLimit === opt.id && { borderColor: Colors.primary, backgroundColor: Colors.primary + '05' }
                ]}
                onPress={() => {
                  setQuizLimit(opt.id);
                  onClose();
                }}
              >
                <View style={[styles.iconBox, { backgroundColor: opt.color + '15' }]}>
                  <Ionicons name={opt.icon as any} size={22} color={opt.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.optionLabel, quizLimit === opt.id && { color: Colors.primary }]}>{opt.label}</Text>
                  <Text style={styles.optionDesc}>{opt.desc}</Text>
                </View>
                {quizLimit === opt.id && (
                  <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  container: {
    backgroundColor: '#FFF',
    borderRadius: 32,
    padding: 24,
    ...Shadows.deep,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1E293B',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    gap: 12,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#334155',
  },
  optionDesc: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '500',
  },
});
