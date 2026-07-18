import React, { useEffect, useRef } from 'react';
import {  View, StyleSheet, Animated, Easing, Image , Platform } from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import { useTheme } from '../../contexts/ThemeContext';

export const SplashScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const player = useAudioPlayer(require('../../../assets/sounds/splasgsound.wav'));

  useEffect(() => {
    if (player) {
      try {
        player.play();
      } catch (e) {
        console.warn("Lỗi phát nhạc splash:", e);
      }
    }

    // Animation for logo and text
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 30,
        useNativeDriver: true,
      })
    ]).start();

  }, [fadeAnim, scaleAnim, player]);

  const rotate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View 
        style={[
          styles.content, 
          { 
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        <View style={styles.iconContainer}>
          <Image 
            source={require('../../../assets/welcome.png')} 
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.welcomeText}>WELCOME TO</Text>
        <Text style={styles.appName}>sunflower</Text>
        <View style={styles.taglineBox}>
          <View style={styles.line} />
          <Text style={styles.tagline}>Learn & Connect</Text>
          <View style={styles.line} />
        </View>
      </Animated.View>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF', 
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    backgroundColor: '#FFFFFF',
    width: 280,
    height: 280,
    borderRadius: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
    ...Platform.select({ ios: { shadowColor: Colors.primary, shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.15, shadowRadius: 24 }, default: { elevation: 20, shadowColor: Colors.primary } }),
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  welcomeText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 4,
    marginBottom: 8,
  },
  appName: {
    fontSize: 52,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: -1,
    marginBottom: 16,
  },
  taglineBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  line: {
    width: 20,
    height: 2,
    backgroundColor: '#E2E8F0',
    borderRadius: 1,
  },
  tagline: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
  }
});
