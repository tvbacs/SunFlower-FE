import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

interface LoadingProps {
  fullScreen?: boolean;
  size?: number;
  backgroundColor?: string;
}

export const SunFlowerLoading = ({ fullScreen = false, size = 60, backgroundColor = 'rgba(255,255,255,0.7)' }: LoadingProps) => {
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 2000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [rotation]);

  const rotate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const content = (
    <View style={styles.center}>
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Ionicons name="flower" size={size} color="#FFA000" />
      </Animated.View>
    </View>
  );

  if (fullScreen) {
    return (
      <View style={[styles.fullScreen, { backgroundColor }]}>
        {content}
      </View>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreen: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
