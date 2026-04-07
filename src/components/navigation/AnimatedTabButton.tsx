import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';

const AnimatedTabButton = (props: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const { accessibilityState, children, onPress, onLongPress, style } = props;
  const focused = accessibilityState?.selected;

  const scaleValue = useRef(new Animated.Value(focused ? 1.05 : 1)).current;
  const opacityValue = useRef(new Animated.Value(focused ? 1 : 0)).current;

  // Xử lý khi tab được chọn/bỏ chọn
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleValue, {
        toValue: focused ? 1.05 : 1,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.timing(opacityValue, {
        toValue: focused ? 1 : 0,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  // Hiệu ứng khi nhấn
  const handlePress = () => {
    Animated.sequence([
      Animated.spring(scaleValue, {
        toValue: 0.88,
        useNativeDriver: true,
      }),
      Animated.spring(scaleValue, {
        toValue: focused ? 1.05 : 1,
        friction: 3,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
    if (onPress) onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={handlePress}
      onLongPress={onLongPress}
      style={[styles.container, style]}
    >
      <View style={styles.content}>
        {/* White circle active background - Rendered before children */}
        <Animated.View style={[
          styles.activeBg,
          {
            opacity: opacityValue,
            transform: [
              { scale: scaleValue }
            ]
          }
        ]} />

        <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
          {children}
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeBg: {
    position: 'absolute',
    height: 56,
    width: 56,
    backgroundColor: Colors.primary,
    borderRadius: 30,
  },
});

export default AnimatedTabButton;
