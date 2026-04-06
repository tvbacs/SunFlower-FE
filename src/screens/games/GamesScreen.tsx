import React, { useEffect, useState, useRef, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Animated, Dimensions, RefreshControl } from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Skeleton } from '../../components/common/Skeleton';
import { useFocusEffect } from '@react-navigation/native';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 60) / 2; // 2 columns with paddings

// Game Card Component with 3D press effect
const GameCard = ({ title, subtitle, icon, color, darkColor, onPress }: any) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.92,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      style={{ width: CARD_WIDTH }}
    >
      <Animated.View style={[styles.cardContainer, { transform: [{ scale }] }]}>
        {/* Layered 3D Shadow/Bottom */}
        <View style={[styles.cardShadow, { backgroundColor: darkColor }]} />
        {/* Main Card */}
        <View style={[styles.cardFront, { backgroundColor: color }]}>
          {/* Faded Background Icon for aesthetics */}
          <Ionicons name={icon} size={100} color="#FFF" style={styles.cardBgIcon} />
          
          <View style={[styles.iconWrapper, { backgroundColor: darkColor }]}>
            <Ionicons name={icon} size={36} color="#FFF" />
          </View>
          
          <View style={styles.cardTextContent}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardSubtitle}>{subtitle}</Text>
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

export const GamesScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const token = useAuthStore(state => state.token);
  const learningLanguage = useSettingsStore(state => state.learningLanguage);
  const [vocabs, setVocabs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const hasFetched = useRef(false);

  // Background Animations
  const bgAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Slow pulsing background decoration pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(bgAnim, { toValue: 1, duration: 4000, useNativeDriver: true }),
        Animated.timing(bgAnim, { toValue: 0, duration: 4000, useNativeDriver: true })
      ])
    ).start();
  }, []);

  // Reset flag khi token hoặc ngôn ngữ thay đổi để đảm bảo luôn fetch lại
  useEffect(() => {
    hasFetched.current = false;
    setLoading(true);
  }, [token, learningLanguage]);

  useFocusEffect(
    useCallback(() => {
      // Guard: chỉ fetch khi token đã sẵn sàng
      if (token && !hasFetched.current) {
        fetchVocabs();
        hasFetched.current = true;
      }
    }, [token, learningLanguage])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchVocabs(true);
    setRefreshing(false);
  };

  const fetchVocabs = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/learned`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { lang: learningLanguage }
      });
      if (res.data?.success && res.data?.data) {
        setVocabs(res.data.data);
      }
    } catch (e) {
      console.log('Error fetching games vocabs:', e);
    } finally {
      if (!isRefresh) setLoading(false);
    }
  };

  const openGame = (gameRoute: string) => {
    navigation.navigate(gameRoute, {
      vocabs: vocabs,
      title: 'Luyện tập tổng hợp'
    });
  };

  const spinInterpolation = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '45deg']
  });

  return (
    <View style={styles.mainWrapper}>
      {/* Decorative Background Elements */}
      <View style={[styles.bgCircle, { backgroundColor: Colors.primary, opacity: 0.1, top: -50, left: -50 }]} />
      <Animated.View style={[styles.bgCircle2, { transform: [{ rotate: spinInterpolation }] }]} />
      
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Trạm Trò Chơi</Text>
          <Text style={styles.headerSubtitle}>Ôn tập từ vựng qua thử thách vui nhộn!</Text>
        </View>

        <ScrollView 
          contentContainerStyle={styles.container} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={onRefresh} 
              colors={[Colors.primary]} // Android
              tintColor={Colors.primary} // iOS
            />
          }
        >
          {/* Quick Stats Banner */}
          <View style={styles.statsBanner}>
            <View style={styles.statsIconBox}>
              <Ionicons name="flame" size={28} color="#FF9800" />
            </View>
            <View style={{ flex: 1, marginLeft: 15 }}>
              <Text style={styles.statsTitle}>
                {vocabs.length > 0 ? `Bạn đã thuộc ${vocabs.length} từ!` : 'Sẵn sàng học chưa?'}
              </Text>
              <Text style={styles.statsDesc}>
                {vocabs.length > 0 ? 'Hãy luyện tập thường xuyên để không bao giờ quên nhé!' : 'Hãy bắt đầu học từ mới để mở khoá các trò chơi thú vị!'}
              </Text>
            </View>
          </View>

          {loading ? (
            <View style={styles.gamesGrid}>
              {[1, 2].map((_, i) => (
                <View key={i} style={{ width: CARD_WIDTH }}>
                  <Skeleton width="100%" height={200} borderRadius={24} />
                </View>
              ))}
            </View>
          ) : vocabs.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyCircle}>
                <Ionicons name="game-controller-outline" size={40} color="#10B981" />
              </View>
              <Text style={styles.emptyTitle}>Kho trò chơi đang khóa!</Text>
              <Text style={styles.emptyText}>Bạn cần học ít nhất một vài từ vựng mới để mở khóa các trò chơi này. Hãy quay lại trang chủ và bắt đầu học ngay nhé!</Text>
            </View>
          ) : (
            <>
              <Text style={styles.sectionTitle}>Chọn Game để Bắt Đầu</Text>
              <View style={styles.gamesGrid}>
                <GameCard 
                  title="Nối Từ" 
                  subtitle="Tốc độ & Phản xạ"
                  icon="extension-puzzle" 
                  color="#FF9800"
                  darkColor="#E65100"
                  onPress={() => openGame('MatchingGame')}
                />
                
                <GameCard 
                  title="Flashcard" 
                  subtitle="Trí nhớ Dài hạn"
                  icon="albums" 
                  color="#2196F3"
                  darkColor="#1565C0"
                  onPress={() => openGame('FlashcardGame')}
                />
              </View>
              
              <View style={styles.comingSoonCard}>
                <Ionicons name="lock-closed" size={30} color="#9CA3AF" />
                <View style={{ marginLeft: 16, flex: 1 }}>
                  <Text style={styles.comingSoonTitle}>Điền Từ Vào Chỗ Trống</Text>
                  <Text style={styles.comingSoonDesc}>Phần học đang được nâng cấp</Text>
                </View>
                <View style={styles.badgeComingSoon}>
                  <Text style={styles.badgeText}>Sắp ra mắt</Text>
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: '#F9FAFB', // Rất sáng và sạch
  },
  bgCircle: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  bgCircle2: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 100,
    backgroundColor: '#E0F2FE',
    opacity: 0.4,
    bottom: -150,
    right: -100,
  },
  header: {
    paddingTop: 30,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 6,
    fontWeight: '500',
  },
  container: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  statsBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#F3F4F6'
  },
  statsIconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center',
    alignItems: 'center'
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 4
  },
  statsDesc: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 16,
  },
  gamesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  cardContainer: {
    marginBottom: 10,
  },
  cardShadow: {
    position: 'absolute',
    top: 6,
    left: 0,
    right: 0,
    bottom: -6,
    borderRadius: 24,
  },
  cardFront: {
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    height: 200,
    justifyContent: 'space-between',
    position: 'relative',
  },
  cardBgIcon: {
    position: 'absolute',
    right: -25,
    bottom: -25,
    opacity: 0.15,
  },
  iconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  cardTextContent: {
    marginTop: 20,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFF',
    letterSpacing: -0.5,
  },
  cardSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 40,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    borderStyle: 'dashed'
  },
  emptyCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#065F46',
    marginBottom: 8
  },
  emptyText: {
    fontSize: 15,
    textAlign: 'center',
    color: '#6B7280',
    lineHeight: 22,
  },
  comingSoonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  comingSoonTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4B5563',
  },
  comingSoonDesc: {
    fontSize: 13,
    color: '#9CA3AF',
    marginTop: 2,
  },
  badgeComingSoon: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#6B7280',
    textTransform: 'uppercase'
  }
});
