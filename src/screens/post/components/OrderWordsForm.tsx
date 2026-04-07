import React from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Text, TextInput } from "../../../components/common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../contexts/ThemeContext';

interface Props {
  question: string;
  setQuestion: (val: string) => void;
  words: string[];
  setWords: (val: string[]) => void;
  options: string[];
  setOptions: (val: string[]) => void;
  correctIndex: number;
  setCorrectIndex: (val: number) => void;
  handleAiSplit: () => void;
  isAiLoading: boolean;
}

export const OrderWordsForm = ({ 
  question, setQuestion, words, setWords, 
  options, setOptions, correctIndex, setCorrectIndex, 
  handleAiSplit, isAiLoading 
}: Props) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <View style={styles.formSection}>
      <Text style={styles.sectionTitle}>Câu nguyên bản (để AI tự tách từ)</Text>
      <View style={styles.aiInputRow}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          placeholder="VD: I usually get up at 6 AM."
          placeholderTextColor="#B0BEC5"
          value={question}
          onChangeText={setQuestion}
        />
        <TouchableOpacity style={styles.aiBtn} onPress={handleAiSplit} disabled={isAiLoading}>
          {isAiLoading ? (
            <ActivityIndicator color={Colors.white} size="small" />
          ) : (
            <>
              <Ionicons name="sparkles" size={16} color={Colors.white} />
              <Text style={styles.aiBtnText}>Tách</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {words.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Các từ / cụm từ cần sắp xếp:</Text>
          {words.map((word, idx) => (
            <View key={idx} style={styles.optionRow}>
              <Text style={styles.wordLabel}>{idx + 1}.</Text>
              <TextInput
                style={[styles.input, styles.optionInput]}
                placeholder={`Từ thứ ${idx + 1}`}
                placeholderTextColor="#B0BEC5"
                value={word}
                onChangeText={(txt) => {
                  const newWords = [...words];
                  newWords[idx] = txt;
                  setWords(newWords);
                }}
              />
            </View>
          ))}

          <Text style={styles.sectionTitle}>4 Lựa chọn thứ tự (chọn 1 đáp đúng):</Text>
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
        </>
      )}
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
  wordLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
    width: 30,
    marginBottom: 0,
  },
  aiInputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  aiBtn: {
    backgroundColor: '#000',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  aiBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 14,
    marginLeft: 4,
  },
});
