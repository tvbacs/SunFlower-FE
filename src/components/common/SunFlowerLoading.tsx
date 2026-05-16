import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Text } from 'react-native';
import { Image } from 'expo-image';

interface LoadingProps {
  fullScreen?: boolean;
  size?: number;
  backgroundColor?: string;
  message?: string;
}

const MASCOT_IMAGE = require('../../../assets/welcome.png');

export const SunFlowerLoading = ({
  fullScreen = false,
  size = 100,
  backgroundColor = 'rgba(255,255,255,0.96)',
  message,
}: LoadingProps) => {
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;


  useEffect(() => {
    // Bounce mascot up/down
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounceAnim, { toValue: -12, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(bounceAnim, { toValue: 0, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.delay(100),
      ])
    ).start();

    // Squish scale on land
    Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 0.93, duration: 100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(100),
      ])
    ).start();




  }, []);



  const mascotSize = Math.max(size, 70);

  const content = (
    <View style={styles.center}>
      {/* Glow circle behind mascot */}
      <Animated.View style={[
        styles.glowCircle,
        {
          width: mascotSize * 1.1,
          height: mascotSize * 0.45,
          opacity: 0.1,
        }
      ]} />

      {/* Bouncing mascot */}
      <Animated.View style={{
        transform: [
          { translateY: bounceAnim },
          { scaleX: scaleAnim },
          { scaleY: scaleAnim }
        ]
      }}>
        <Image
          source={MASCOT_IMAGE}
          style={{ width: mascotSize, height: mascotSize }}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Shadow under mascot */}
      <Animated.View style={[
        styles.shadow,
        {
          width: mascotSize * 0.55,
          opacity: 0.15,
          transform: [{ scaleX: scaleAnim.interpolate({ inputRange: [0.93, 1], outputRange: [1.08, 0.95] }) }],
        }
      ]} />


      {message ? (
        <Text style={styles.message}>{message}</Text>
      ) : null}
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
  glowCircle: {
    position: 'absolute',
    bottom: 30,
    height: 28,
    borderRadius: 50,
    backgroundColor: '#FFD600',
  },
  shadow: {
    height: 12,
    borderRadius: 50,
    backgroundColor: '#000',
    marginTop: 2,
  },

  message: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
  },
});
