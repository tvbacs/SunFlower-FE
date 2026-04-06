import React from 'react';
import { View, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Text, TextInput } from "../../../components/common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useAlert } from '../../../contexts/AlertContext';
import { useTheme } from '../../../contexts/ThemeContext';

interface Props {
  imageUri: string | null;
  setImageUri: (uri: string) => void;
  answer: string;
  setAnswer: (val: string) => void;
}

export const ImageGuessForm = ({ imageUri, setImageUri, answer, setAnswer }: Props) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const pickImage = async () => {
    // Request permission if needed
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert('Lỗi', 'Xin lỗi, ứng dụng cần quyền truy cập thư viện ảnh để đăng bài.', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  return (
    <View style={styles.formSection}>
      <Text style={styles.sectionTitle}>Chọn một hình ảnh</Text>
      <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImage}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={40} color={Colors.textSecondary} />
            <Text style={styles.placeholderText}>Chạm để chọn ảnh</Text>
          </View>
        )}
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Câu trả lời (Đáp án đúng)</Text>
      <TextInput
        style={styles.input}
        placeholder="Ví dụ: con mèo, cat..."
        placeholderTextColor="#B0BEC5"
        value={answer}
        onChangeText={setAnswer}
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
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  imagePickerBtn: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
  },
  placeholderText: {
    color: Colors.textSecondary,
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
  },
});
