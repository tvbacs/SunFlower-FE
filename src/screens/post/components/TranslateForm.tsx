import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, TextInput } from "../../../components/common/CustomText";
import { useTheme } from '../../../contexts/ThemeContext';

interface Props {
  source: string;
  setSource: (val: string) => void;
  target: string;
  setTarget: (val: string) => void;
}

export const TranslateForm = ({ source, setSource, target, setTarget }: Props) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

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

const getStyles = (Colors: any) => StyleSheet.create({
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
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 18,
    fontSize: 15,
    color: Colors.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
});
