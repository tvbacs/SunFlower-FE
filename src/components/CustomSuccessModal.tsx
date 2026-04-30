import React, { useEffect ,useRef } from 'react';
import { Modal, View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Text } from "./common/CustomText";
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../contexts/ThemeContext';

interface CustomSuccessModalProps {
  visible: boolean;
  title?: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
  type?: 'success' | 'error' | 'info';
}

export const CustomSuccessModal: React.FC<CustomSuccessModalProps> = ({
  visible,
  title = 'Thành công!',
  message,
  onConfirm,
  onCancel,
  confirmText = 'Tuyệt vời',
  cancelText = 'Hủy',
  type = 'success',
}) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const scaleValue = useRef(new Animated.Value(0)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleValue, {
          toValue: 1,
          useNativeDriver: true,
          tension: 40,
          friction: 6,
        }),
        Animated.timing(opacityValue, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleValue.setValue(0);
      opacityValue.setValue(0);
    }
  }, [visible, scaleValue, opacityValue]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel || onConfirm}>
      <Animated.View style={[styles.overlay, { opacity: opacityValue }]}>
        <Animated.View style={[styles.alertBox, { transform: [{ scale: scaleValue }] }]}>
          <View style={[
            styles.iconContainer, 
            { backgroundColor: type === 'success' ? '#E8F5E9' : type === 'error' ? '#FFEBEE' : '#E3F2FD' }
          ]}>
            <Ionicons
              name={type === 'success' ? 'checkmark-circle' : type === 'error' ? 'close-circle' : 'information-circle'}
              size={64}
              color={type === 'success' ? '#4CAF50' : type === 'error' ? '#F44336' : '#2196F3'}
            />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          
          <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
            {onCancel && (
              <TouchableOpacity
                style={[styles.btn, { flex: 1, backgroundColor: '#F1F5F9' }]}
                onPress={onCancel}
                activeOpacity={0.8}
              >
                <Text style={[styles.btnText, { color: '#64748B' }]}>{cancelText}</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity
              style={[
                styles.btn, 
                { 
                  flex: 1, 
                  backgroundColor: type === 'success' ? Colors.primary : type === 'error' ? '#F44336' : '#2196F3' 
                }
              ]}
              onPress={onConfirm}
              activeOpacity={0.8}
            >
              <Text style={styles.btnText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  alertBox: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  btn: {
    width: '100%',
    height: 56,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
