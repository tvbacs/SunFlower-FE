import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { HeaderButton } from '../../components/common/HeaderButton';
import { Radius, Shadows } from '../../constants/designTokens';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';

import Icon from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { ENDPOINTS } from '../../constants/endpoints';
import { useAuthStore } from '../../store/authStore';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

dayjs.locale('vi');

const { width } = Dimensions.get('window');

interface StatsData {
  totalVocabs: number;
  learnedCount: number;
  levels: {
    '1': number;
    '2': number;
    '3': number;
    '4': number;
    '5': number;
    '6': number;
    'Nhớ sâu': number;
  };
  due_count: number;
  weeklyData: number[]; // [T2, T3, T4, T5, T6, T7, CN]
}

export const StatsScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const token = useAuthStore(state => state.token);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<StatsData | null>(null);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (token) {
      fetchStats();
    }
  }, [token]);

  const fetchStats = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setStats(res.data.data);
        startAnimations();
      }
    } catch (error) {
      console.log('Error fetching stats', error);
    } finally {
      setLoading(false);
    }
  };

  const startAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const getWeekDays = () => {
    const today = dayjs();
    const currentDayOfWeek = today.day() === 0 ? 7 : today.day();
    const monday = today.subtract(currentDayOfWeek - 1, 'day');

    return Array.from({ length: 7 }).map((_, i) => {
      const date = monday.add(i, 'day');
      return {
        dayLabel: i === 6 ? 'CN' : `T${i + 2}`,
        dateString: date.format('DD'),
        isToday: date.format('YYYY-MM-DD') === today.format('YYYY-MM-DD'),
        index: i
      };
    });
  };

  const weekDays = typeof stats?.weeklyData !== 'undefined' ? getWeekDays() : [];
  
  // Tìm giá trị cao nhất để tính tỉ lệ chiều cao biểu đồ
  const maxWeeklyValue = Math.max(...(stats?.weeklyData || [0]), 1); // Tránh chia cho 0

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: Colors.background }]}>
        <SunFlowerLoading size={120} message="Đang tải thống kê..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <HeaderButton 
          type="back" 
          onPress={() => navigation.goBack()} 
        />
        <Text style={styles.headerTitle}>Hành trình học tập</Text>
        <View style={{ width: 44 }} />
      </View>

      <Animated.ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
      >
        {/* CALENDAR STRIP */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionHeader}>{dayjs().format('MMMM, YYYY')}</Text>
          <View style={styles.calendarStrip}>
            {weekDays.map((day) => {
              const learnedCount = stats?.weeklyData ? stats.weeklyData[day.index] : 0;
              const fillHeight = (learnedCount / maxWeeklyValue) * 60; // Chiều cao tối đa 60px

              return (
                <View key={day.index} style={styles.dayCol}>
                  <Text style={[styles.dayName, day.isToday && styles.activeDayName]}>{day.dayLabel}</Text>
                  
                  <Text style={[styles.dateSmallLabel, day.isToday && styles.activeDateSmallLabel]}>
                    {day.dateString}
                  </Text>

                  {/* BAR CHART STYLE CALENDAR */}
                  <View style={styles.dayBarTrack}>
                    <View style={[
                      styles.dayBarFill, 
                      { 
                        height: Math.max(fillHeight, learnedCount > 0 ? 8 : 0),
                        backgroundColor: day.isToday 
                          ? '#FFB800' // Vàng Sunflower cho ngày hiện tại
                          : (learnedCount >= 20 
                              ? '#10B981' // Xanh lá cho thành tích cao
                              : (learnedCount > 0 ? '#3B82F6' : '#E2E8F0')),
                        ...Platform.select({ ios: { shadowColor: day.isToday ? '#FFB800' : 'transparent', shadowOffset: { width: 0, height: 4 }, shadowOpacity: day.isToday ? 0.3 : 0, shadowRadius: 4 }, default: { elevation: day.isToday ? 3 : 0, shadowColor: day.isToday ? '#FFB800' : 'transparent' } }),
                      }
                    ]} />
                  </View>

                  <View style={styles.miniCountWrapper}>
                    {learnedCount > 0 ? (
                      <Text style={[
                        styles.miniCountText, 
                        { color: day.isToday ? '#F59E0B' : (learnedCount >= 20 ? '#10B981' : '#3B82F6') }
                      ]}>
                        {learnedCount}
                      </Text>
                    ) : (
                      <View style={styles.miniDot} />
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* SUMMARY CARDS */}
        <View style={styles.summaryGrid}>
          <View style={[styles.statCard, { backgroundColor: '#E0F2FE' }]}>
            <View style={styles.iconCircle}>
              <Icon name="book" size={20} color="#0284C7" />
            </View>
            <Text style={styles.statVal}>{stats?.learnedCount || 0}</Text>
            <Text style={styles.statLabel}>Từ đã học</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#FEE2E2' }]}>
            <View style={[styles.iconCircle, { backgroundColor: '#FECACA' }]}>
              <Icon name="alarm" size={20} color="#DC2626" />
            </View>
            <Text style={[styles.statVal, { color: '#DC2626' }]}>{stats?.due_count || 0}</Text>
            <Text style={styles.statLabel}>Cần ôn tập</Text>
          </View>
        </View>

        {/* CHART SECTION */}
        <View style={styles.chartSection}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.sectionTitle}>Cấp độ trí nhớ</Text>
              <Text style={styles.sectionSub}>Phân bố theo mức độ ghi nhớ</Text>
            </View>
            <View style={{ opacity: 0.5 }}>
              <Icon name="stats-chart" size={20} color={Colors.primary} />
            </View>

          </View>

          <View style={styles.chartWrapper}>
            <View style={styles.barsArea}>
              {[
                { label: 'L1', key: '1', color: '#94A3B8' },
                { label: 'L2', key: '2', color: '#FCD34D' },
                { label: 'L3', key: '3', color: '#FB923C' },
                { label: 'L4', key: '4', color: '#4ADE80' },
                { label: 'L5', key: '5', color: '#38BDF8' },
                { label: 'L6', key: '6', color: '#C084FC' },
                { label: 'Sâu', key: 'Nhớ sâu', color: Colors.primary },
              ].map((bar, idx) => {
                const val = stats?.levels[bar.key as keyof typeof stats.levels] || 0;
                const maxCount = Math.max(...Object.values(stats?.levels || {}) as number[], 1);
                const heightPct = val > 0 ? Math.max((val / maxCount) * 100, 8) : 0;

                return (
                  <View key={idx} style={styles.barCol}>
                    {val > 0 && <Text style={styles.barValText}>{val}</Text>}
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { height: `${heightPct}%`, backgroundColor: bar.color }]} />
                    </View>
                    <Text style={styles.barLabel}>{bar.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

      </Animated.ScrollView>
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    backgroundColor: '#F8F9FA',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A202C',
    letterSpacing: -0.5,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
  sectionContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.card,
    padding: 20,
    marginBottom: 20,
    ...Shadows.standard,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1A202C',
    marginBottom: 20,
    textTransform: 'capitalize',
  },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayCol: {
    alignItems: 'center',
    width: (width - 80) / 7,
  },
  dayName: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  activeDayName: {
    color: '#FFB800',
  },
  dayBarTrack: {
    width: 14,
    height: 60,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    justifyContent: 'flex-end',
    marginBottom: 8,
    overflow: 'hidden',
  },
  dayBarFill: {
    width: '100%',
    borderRadius: 10,
  },
  dateSmallLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 8,
  },
  activeDateSmallLabel: {
    color: '#FFB800',
    fontWeight: '900',
  },
  miniCountWrapper: {
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniCountText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.primary,
  },
  miniDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#E2E8F0',
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.card,
    padding: 20,
    ...Shadows.standard,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#BAE6FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statVal: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0369A1',
    letterSpacing: -1,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  chartSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.card,
    padding: 24,
    ...Shadows.standard,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A202C',
  },
  sectionSub: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '600',
  },
  chartWrapper: {
    height: 180,
    justifyContent: 'flex-end',
  },
  barsArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: '100%',
  },
  barCol: {
    alignItems: 'center',
    width: (width - 100) / 7,
  },
  barValText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    marginBottom: 6,
  },
  barTrack: {
    width: 12,
    height: 120,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 10,
  },
  barLabel: {
    marginTop: 10,
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
  }
});

