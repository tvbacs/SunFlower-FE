import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';
import { Radius, Shadows } from '../../constants/designTokens';

interface HeaderButtonProps {
  type: 'back' | 'close';
  onPress: () => void;
  style?: ViewStyle;
  iconColor?: string;
}

export const HeaderButton: React.FC<HeaderButtonProps> = ({ 
  type, 
  onPress, 
  style,
  iconColor
}) => {
  const { Colors } = useTheme();
  
  const iconName = type === 'back' ? 'chevron-back' : 'close';

  return (
    <TouchableOpacity 
      style={[styles.button, style]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons 
        name={iconName} 
        size={28} 
        color={iconColor || Colors.text} 
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: Radius.button,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadows.standard,
  },
});
