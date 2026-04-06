import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text, TextInput } from "../../../components/common/CustomText";
import { useTheme } from '../../../contexts/ThemeContext';

interface Props {
  question: string;
  setQuestion: (val: string) => void;
  options: string[];
  setOptions: (val: string[]) => void;
  correctIndex: number;
  setCorrectIndex: (val: number) => void;
}

export const FillBlankForm = ({ question, setQuestion, options, setOptions, correctIndex, setCorrectIndex }: Props) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <View style={styles.formSection}>
      <Text style={styles.sectionTitle}>Câu hỏi điền khuyết (dùng ___ cho chỗ trống)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Ví dụ: I usually get up ___ 6 AM."
        placeholderTextColor="#B0BEC5"
        multiline
        value={question}
        onChangeText={setQuestion}
      />
      
      <Text style={styles.sectionTitle}>4 Câu trả lời (chọn 1 đáp án đúng):</Text>
      {options.map((opt, idx) => (
        <View key={idx} style={styles.optionRow}>
          <TouchableOpacity
            style={styles.radioBtn}
            onPress={() => setCorrectIndex(idx)}
          >
            <View
              style={[
                styles.radioInner,
                correctIndex === idx && styles.radioActive,
              ]}
            />
          </TouchableOpacity>
          <TextInput
            style={[styles.input, styles.optionInput]}
            placeholder={`Đáp án ${['A', 'B', 'C', 'D'][idx]}`}
            placeholderTextColor="#B0BEC5"
            value={opt}
            onChangeText={(txt) => {
              const newOpts = [...options];
              newOpts[idx] = txt;
              setOptions(newOpts);
            }}
          />
        </View>
      ))}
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
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  radioBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 16,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  radioActive: {
    backgroundColor: Colors.primary,
  },
  optionInput: {
    flex: 1,
    marginBottom: 0,
  },
});
