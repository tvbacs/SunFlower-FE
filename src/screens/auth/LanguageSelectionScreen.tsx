import React, { useState } from 'react';
import {  View, StyleSheet, TouchableOpacity , Platform } from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSettingsStore } from '../../store/settingsStore';
import { useTheme } from '../../contexts/ThemeContext';
import { Button } from '../../components/common/Button';

export const LanguageSelectionScreen = () => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  
  const { learningLanguage, setLearningLanguage } = useSettingsStore();
  const [selectedLang, setSelectedLang] = useState(learningLanguage || 'en');

  const handleContinue = () => {
    setLearningLanguage(selectedLang);
  };

  const languages = [
    { id: 'en', name: 'Tiếng Anh (TOEIC / Giao tiếp)', icon: '🇬🇧' },
    { id: 'zh', name: 'Tiếng Trung (HSK)', icon: '🇨🇳' },
    { id: 'ja', name: 'Tiếng Nhật (JLPT)', icon: '🇯🇵' },
    { id: 'ko', name: 'Tiếng Hàn (TOPIK)', icon: '🇰🇷' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Chọn ngôn ngữ bạn muốn học</Text>
        <Text style={styles.subtitle}>Hệ thống sẽ thay đổi dữ liệu phù hợp với ngôn ngữ bạn chọn.</Text>
      </View>

      <View style={styles.body}>
        {languages.map(lang => (
          <TouchableOpacity 
            key={lang.id} 
            style={[styles.langItem, selectedLang === lang.id && styles.langItemActive]} 
            onPress={() => setSelectedLang(lang.id)}
            activeOpacity={0.8}
          >
            <View style={styles.iconContainer}>
              <Text style={styles.icon}>{lang.icon}</Text>
            </View>
            <Text style={[styles.langName, selectedLang === lang.id && styles.langNameActive]}>{lang.name}</Text>
            {selectedLang === lang.id && (
              <Ionicons name="checkmark-circle" size={24} color={Colors.primary} style={{ marginLeft: 'auto' }} />
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.footer}>
        <Button title="Tiếp tục" onPress={handleContinue} />
      </View>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    padding: 24,
    paddingTop: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  body: {
    paddingHorizontal: 24,
    flex: 1,
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 }, default: { elevation: 2, shadowColor: '#000' } }),
  },
  langItemActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10', // Light primary background
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  icon: {
    fontSize: 24,
  },
  langName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  langNameActive: {
    color: Colors.primaryDark,
  },
  footer: {
    padding: 24,
    paddingBottom: 40,
  },
});
