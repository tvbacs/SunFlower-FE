import React, { useRef } from 'react';
import {
  View, StyleSheet, TouchableOpacity,
  Animated, ScrollView, Dimensions,
} from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderButton } from '../../components/common/HeaderButton';
import { FadeInView } from '../../components/common/FadeInView';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { Radius, Shadows } from '../../constants/designTokens';

const { width } = Dimensions.get('window');

type CategoryCard = {
  id: string;
  title: string;
  subtitle: string;
  desc: string;
  icon: string;
  color: string;
  darkColor: string;
  emoji: string;
};

const CATEGORIES: CategoryCard[] = [
  {
    id: 'basic',
    title: 'Ngữ Pháp Cơ Bản',
    subtitle: 'Nền tảng vững chắc',
    desc: 'Bao quát các quy tắc nền tảng: Thì, câu điều kiện, bị động và mệnh đề quan hệ.',
    icon: 'book',
    color: '#3B82F6',
    darkColor: '#EFF6FF', // Pastel light blue
    emoji: '📚',
  },
  {
    id: 'toeic',
    title: 'Ngữ Pháp TOEIC',
    subtitle: 'Ôn luyện chuyên sâu',
    desc: 'Tập trung các điểm ngữ pháp trọng tâm xuất hiện trong đề thi TOEIC từ Part 1 đến Part 7.',
    icon: 'ribbon',
    color: '#F97316',
    darkColor: '#FFF7ED', // Pastel light orange
    emoji: '🎯',
  },
];

const AnimatedCard = ({ item, onPress, styles }: any) => {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }).start();

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={onPress}
    >
      <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconContainer, { backgroundColor: item.darkColor }]}>
              <Ionicons name={item.icon} size={28} color={item.color} />
            </View>
            <View style={styles.badgeContainer}>
              <Text style={[styles.cardSubtitle, { color: item.color }]}>{item.subtitle}</Text>
            </View>
          </View>

          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardDesc}>{item.desc}</Text>
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.ctaPill}>
              <Text style={styles.ctaText}>Bắt đầu học</Text>
            </View>

          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

export const GrammarHubScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <HeaderButton 
          type="back" 
          onPress={() => navigation.goBack()} 
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Học Ngữ Pháp</Text>
          <Text style={styles.headerSub}>Chọn chương trình học phù hợp</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {CATEGORIES.map((item, index) => (
          <FadeInView key={item.id} delay={index * 150} duration={600}>
            <AnimatedCard
              item={item}
              styles={styles}
              onPress={() =>
                navigation.navigate('GrammarCategory', { category: item.id, title: item.title })
              }
            />
          </FadeInView>
        ))}

        <View style={styles.tipBox}>
          <Ionicons name="information-circle-outline" size={20} color="#3B82F6" />
          <Text style={styles.tipText}>
            Học ngữ pháp mỗi ngày 15 phút giúp bạn tự tin hơn trong giao tiếp và thi cử.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 16,
      gap: 12,
    },
    headerTitle: {
      fontSize: 24,
      fontWeight: '800',
      color: Colors.text,
    },
    headerSub: {
      fontSize: 15,
      color: Colors.textSecondary,
      marginTop: 2,
    },
    scroll: {
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 100,
      gap: 20,
    },
    card: {
      width: '100%',
      backgroundColor: Colors.card,
      borderRadius: Radius.card,
      borderWidth: 1,
      borderColor: Colors.border || 'rgba(0,0,0,0.05)',
      ...Shadows.card,
    },
    cardContent: {
      padding: 24,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    iconContainer: {
      width: 56,
      height: 56,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
    },
    badgeContainer: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      backgroundColor: Colors.background,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'rgba(0,0,0,0.03)',
    },
    cardSubtitle: {
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    cardBody: {
      marginBottom: 24,
    },
    cardTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: Colors.text,
      marginBottom: 10,
    },
    cardDesc: {
      fontSize: 15,
      color: Colors.textSecondary,
      lineHeight: 22,
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    ctaPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.primary,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 100,
      gap: 6,
      ...Shadows.standard,
    },
    ctaText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    emojiText: {
      fontSize: 28,
      opacity: 0.9,
    },
    tipBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: '#F8FAFC',
      borderRadius: 20,
      padding: 20,
      gap: 12,
      borderWidth: 1,
      borderColor: '#E2E8F0',
      marginTop: 10,
    },
    tipText: {
      flex: 1,
      fontSize: 14,
      color: '#475569',
      lineHeight: 22,
      fontWeight: '500',
    },
  });
