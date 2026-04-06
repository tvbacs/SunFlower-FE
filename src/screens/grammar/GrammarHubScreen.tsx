import React, { useRef } from 'react';
import {
  View, StyleSheet, TouchableOpacity,
  Animated, ScrollView, Dimensions,
} from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';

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
    desc: 'Các thì, câu điều kiện, bị động, mệnh đề quan hệ và nhiều hơn nữa',
    icon: 'book',
    color: '#3B82F6',
    darkColor: '#1D4ED8',
    emoji: '📚',
  },
  {
    id: 'toeic',
    title: 'Ngữ Pháp TOEIC',
    subtitle: 'Part 1 → Part 7',
    desc: 'Chinh phục từng phần thi TOEIC với chiến lược & ngữ pháp trọng tâm',
    icon: 'ribbon',
    color: '#F97316',
    darkColor: '#C2410C',
    emoji: '🎯',
  },
];

const AnimatedCard = ({ item, onPress, styles }: any) => {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () => Animated.spring(scale, { toValue: 0.95, useNativeDriver: true }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }).start();

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={onPress}
    >
      <Animated.View style={[styles.card, { transform: [{ scale }] }]}>
        {/* Shadow layer */}
        <View style={[styles.cardShadow, { backgroundColor: item.darkColor }]} />
        {/* Main card */}
        <View style={[styles.cardFront, { backgroundColor: item.color }]}>
          {/* Background icon */}
          <Ionicons
            name={item.icon}
            size={130}
            color="#FFF"
            style={styles.cardBgIcon}
          />

          <View style={styles.cardTopRow}>
            <Text style={styles.cardEmoji}>{item.emoji}</Text>
            <View style={[styles.cardBadge, { backgroundColor: item.darkColor }]}>
              <Text style={styles.cardBadgeText}>{item.subtitle}</Text>
            </View>
          </View>

          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardDesc}>{item.desc}</Text>
          </View>

          <View style={styles.cardFooter}>
            <Text style={styles.cardCTA}>Bắt đầu ngay</Text>
            <Ionicons name="arrow-forward-circle" size={28} color="#FFF" />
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
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={Colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>📖 Học Ngữ Pháp</Text>
          <Text style={styles.headerSub}>Chọn chương trình học phù hợp</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {CATEGORIES.map((item) => (
          <AnimatedCard
            key={item.id}
            item={item}
            styles={styles}
            onPress={() =>
              navigation.navigate('GrammarCategory', { category: item.id, title: item.title })
            }
          />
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
    backBtn: { padding: 4 },
    headerTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: Colors.text,
    },
    headerSub: {
      fontSize: 14,
      color: Colors.textSecondary,
      marginTop: 2,
    },
    scroll: {
      paddingHorizontal: 20,
      paddingBottom: 40,
      gap: 20,
    },
    card: {
      width: '100%',
    },
    cardShadow: {
      position: 'absolute',
      top: 7,
      left: 0,
      right: 0,
      bottom: -7,
      borderRadius: 28,
    },
    cardFront: {
      borderRadius: 28,
      padding: 24,
      minHeight: 200,
      overflow: 'hidden',
      justifyContent: 'space-between',
    },
    cardBgIcon: {
      position: 'absolute',
      right: -30,
      bottom: -30,
      opacity: 0.1,
    },
    cardTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cardEmoji: { fontSize: 36 },
    cardBadge: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
    },
    cardBadgeText: {
      color: '#FFF',
      fontSize: 13,
      fontWeight: '700',
    },
    cardBody: { marginTop: 20 },
    cardTitle: {
      fontSize: 26,
      fontWeight: '900',
      color: '#FFF',
      letterSpacing: -0.5,
      marginBottom: 8,
    },
    cardDesc: {
      fontSize: 15,
      color: 'rgba(255,255,255,0.85)',
      lineHeight: 22,
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 20,
    },
    cardCTA: {
      fontSize: 16,
      fontWeight: '700',
      color: '#FFF',
    },
    tipBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: '#EFF6FF',
      borderRadius: 16,
      padding: 16,
      gap: 10,
      borderWidth: 1,
      borderColor: '#BFDBFE',
    },
    tipText: {
      flex: 1,
      fontSize: 14,
      color: '#1D4ED8',
      lineHeight: 21,
      fontWeight: '500',
    },
  });
