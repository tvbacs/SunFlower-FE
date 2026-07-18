import React from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from 'react-native';
import { Text } from './common/CustomText';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../contexts/ThemeContext';
import { useSettingsStore } from '../store/settingsStore';
import { speak } from '../utils/speech';
import { Radius, Shadows } from '../constants/designTokens';

interface VoiceSettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const VoiceSettingsModal: React.FC<VoiceSettingsModalProps> = ({ visible, onClose }) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const { voice, updateVoice, learningLanguage } = useSettingsStore();

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <View style={styles.headerTitleContainer}>
              <View style={[styles.iconBadge, { backgroundColor: Colors.primary + '15' }]}>
                <Ionicons name="mic" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.modalTitle}>Cài đặt giọng đọc</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionLabel}>Giới tính giọng nói</Text>
            <View style={styles.choiceRow}>
              {[
                { id: 'female', name: 'Giọng Nữ', icon: 'woman' },
                { id: 'male', name: 'Giọng Nam', icon: 'man' }
              ].map(g => (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.choiceBtn, voice.gender === g.id && styles.choiceBtnActive]}
                  onPress={() => updateVoice({ gender: g.id as any })}
                >
                  <Ionicons name={g.icon as any} size={18} color={voice.gender === g.id ? Colors.primary : '#64748B'} />
                  <Text style={[styles.choiceBtnText, voice.gender === g.id && styles.choiceBtnTextActive]}>{g.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Tốc độ đọc: <Text style={{ color: Colors.primary }}>{voice.rate}x</Text></Text>
            <View style={styles.choiceRow}>
              {[0.7, 0.8, 0.9, 1.0, 1.1].map(r => (
                <TouchableOpacity
                  key={r}
                  style={[styles.rateBtn, voice.rate === r && styles.rateBtnActive]}
                  onPress={() => updateVoice({ rate: r })}
                >
                  <Text style={[styles.rateBtnText, voice.rate === r && styles.rateBtnTextActive]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Chất lượng giọng ({learningLanguage?.toUpperCase() || 'EN'})</Text>
            {[
              { id: 'en-US', name: 'Tiếng Anh (Mỹ)', desc: 'Chuẩn giọng American' },
              { id: 'en-GB', name: 'Tiếng Anh (Anh)', desc: 'Chuẩn giọng British' },
              { id: 'en-AU', name: 'Tiếng Anh (Úc)', desc: 'Chuẩn giọng Australian' },
              { id: 'en-IN', name: 'Tiếng Anh (Ấn Độ)', desc: 'Chuẩn giọng Indian' }
            ].map((v) => (
              <TouchableOpacity
                key={v.id}
                style={[styles.voiceItem, voice.voiceIdentifier === v.id && styles.voiceItemActive]}
                onPress={() => updateVoice({ voiceIdentifier: v.id, language: v.id })}
              >
                <View style={[styles.voiceIconBg, voice.voiceIdentifier === v.id && { backgroundColor: Colors.primary + '10' }]}>
                  <Ionicons name="mic-outline" size={20} color={voice.voiceIdentifier === v.id ? Colors.primary : '#94A3B8'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.voiceName, voice.voiceIdentifier === v.id && { color: Colors.primary }]}>{v.name}</Text>
                  <Text style={styles.voiceLangSub}>{v.desc}</Text>
                </View>
                {voice.voiceIdentifier === v.id && (
                  <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.testBtn}
              onPress={() => speak('Hello, welcome to Sun Flower. This is your AI voice.')}
            >
              <Ionicons name="play-circle" size={24} color="#000" />
              <Text style={styles.testBtnText}>Nghe thử giọng này</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    minHeight: '65%',
    paddingBottom: 20,
    ...Shadows.deep,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1E293B',
    letterSpacing: -0.5,
  },
  closeBtn: {
    padding: 4,
  },
  scrollView: {
    paddingHorizontal: 24,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 24,
    marginBottom: 12,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 10,
  },
  choiceBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 48,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  choiceBtnActive: {
    backgroundColor: '#FFF',
    borderColor: Colors.primary,
    ...Shadows.standard,
  },
  choiceBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  choiceBtnTextActive: {
    color: Colors.primary,
  },
  rateBtn: {
    flex: 1,
    height: 48,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  rateBtnActive: {
    backgroundColor: '#FFF',
    borderColor: Colors.primary,
    ...Shadows.standard,
  },
  rateBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  rateBtnTextActive: {
    color: Colors.primary,
  },
  voiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  voiceItemActive: {
    backgroundColor: '#FFF',
    borderColor: Colors.primary,
    ...Shadows.standard,
  },
  voiceIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  voiceName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#334155',
  },
  voiceLangSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '500',
  },
  footer: {
    padding: 24,
    paddingTop: 16,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.secondary, // Yellow for "Play/Test"
    height: 60,
    borderRadius: 20,
    gap: 10,
    ...Shadows.standard,
  },
  testBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
});
