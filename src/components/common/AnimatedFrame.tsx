import React, { useEffect, useRef } from 'react';
import { ImageSourcePropType, StyleProp, ImageStyle, Animated, Easing } from 'react-native';

interface Props {
  source: ImageSourcePropType;
  style?: StyleProp<ImageStyle>;
  frameId?: string;
}

export const AnimatedFrame = ({ source, style, frameId }: Props) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Reset values first to cleanly restart animation
    scale.setValue(1);
    opacity.setValue(1);
    rotation.setValue(0);

    let animation: Animated.CompositeAnimation;

    if (frameId === 'frame_fire') {
      animation = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(scale, { toValue: 1.15, duration: 400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0.95, duration: 400, easing: Easing.in(Easing.ease), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 1.05, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 1.0, duration: 300, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
          ]),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.7, duration: 300, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true })
          ])
        ])
      );
    } else if (frameId === 'frame_ice') {
      animation = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(scale, { toValue: 1.05, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0.98, duration: 1500, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
          ]),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.7, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
          ])
        ])
      );
    } else if (frameId === 'frame_gold') {
      animation = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(rotation, { toValue: -1, duration: 300, useNativeDriver: true }),
            Animated.timing(rotation, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.timing(rotation, { toValue: 0, duration: 300, useNativeDriver: true }),
            Animated.delay(1000)
          ]),
          Animated.sequence([
            Animated.timing(scale, { toValue: 1.1, duration: 600, useNativeDriver: true }),
            Animated.timing(scale, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.delay(1000)
          ])
        ])
      );
    } else {
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1, duration: 1000, useNativeDriver: true })
        ])
      );
    }

    animation.start();

    return () => animation.stop();
  }, [frameId, scale, opacity, rotation]);

  const rotateInterpolate = rotation.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-10deg', '10deg']
  });

  return (
    <Animated.Image
      source={source as any}
      style={[
        style, 
        { transform: [{ scale }, { rotate: rotateInterpolate }], opacity }
      ]}
      resizeMode="contain"
    />
  );
};
