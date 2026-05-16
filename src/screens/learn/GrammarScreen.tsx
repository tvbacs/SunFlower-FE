import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect } from 'react';
import { Text } from "../../components/common/CustomText";
import { View, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { useNavigation } from '@react-navigation/native';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';
import { Skeleton } from '../../components/common/Skeleton';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { Radius, Shadows } from '../../constants/designTokens';

export const GrammarScreen = () => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [grammarTypes, setGrammarTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const token = useAuthStore(state => state.token);
  const navigation = useNavigation<any>();

  useEffect(() => {
    fetchGrammarTypes();
  }, []);

  const fetchGrammarTypes = async () => {
    try {
      const res = await axios.get(`${ENDPOINTS.API_URL}/grammar/types`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setGrammarTypes(res.data.data);
      }
    } catch (error) {
      console.log('Error fetching grammar types:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchGrammarTypes();
    setRefreshing(false);
  };

  const navigateToLesson = (topicName: string) => {
    navigation.navigate('GrammarLesson', { topicArea: topicName });
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card} 
      onPress={() => navigateToLesson(item.name)}
      activeOpacity={0.8}
    >
      <View style={styles.cardContent}>
        <View style={styles.textContainer}>
          <Text style={styles.cardTitle}>{item.name}</Text>
          <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
        </View>
        <View style={styles.iconContainer}>
          <Ionicons name="chevron-forward" size={24} color={Colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.mainWrapper}>
      {/* Decorative Background Elements */}
      <View style={[styles.bgCircle, { backgroundColor: Colors.primary, opacity: 0.05, top: -50, left: -50 }]} />
      <View style={styles.bgCircle2} />
      
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={28} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>📖 Học Ngữ Pháp</Text>
          <View style={{ width: 28 }} />
        </View>
        
        <View style={styles.container}>
          <Text style={styles.subtitle}>Chọn một chủ đề để bắt đầu bài học do AI thiết kế riêng cho bạn.</Text>
          
          {loading ? (
            <View style={styles.centered}>
              <SunFlowerLoading size={100} message="Đang tải chủ đề..." />
            </View>
          ) : (
            <FlatList
              data={grammarTypes}
              keyExtractor={(item) => item._id}
              renderItem={renderItem}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor="#FFD600"
                  colors={['#FFD600']}
                />
              }
            />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  mainWrapper: {
    flex: 1,
    backgroundColor: Colors.background,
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
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
  },
  backBtn: {
    padding: 4,
  },
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 20,
    lineHeight: 22,
    paddingHorizontal: 20, // Bù lại padding container
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.card,
    marginBottom: 12, // Đồng bộ 12px
    padding: 20,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    ...Shadows.standard,
    overflow: 'visible', // Fix shadow cut
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textContainer: {
    flex: 1,
    paddingRight: 15,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F9FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
});