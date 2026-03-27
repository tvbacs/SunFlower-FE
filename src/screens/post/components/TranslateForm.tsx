import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Colors } from '../../../constants/colors';

interface Props {
  source: string;
  setSource: (val: string) => void;
  target: string;
  setTarget: (val: string) => void;
}

export const TranslateForm = ({ source, setSource, target, setTarget }: Props) => {
  return (
    <View style={styles.formSection}>
      <Text style={styles.sectionTitle}>Câu hỏi cần dịch (Câu gốc)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Ví dụ: Bạn có khoẻ không?"
        placeholderTextColor="#B0BEC5"
        multiline
        value={source}
        onChangeText={setSource}
      />

      <Text style={styles.sectionTitle}>Câu trả lời (Câu đã dịch)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Ví dụ: How are you?"
        placeholderTextColor="#B0BEC5"
        multiline
        value={target}
        onChangeText={setTarget}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  formSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
    marginTop: 4,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
});
