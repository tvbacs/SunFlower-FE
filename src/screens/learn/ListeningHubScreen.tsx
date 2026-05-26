import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Shadows, Radius } from '../../constants/designTokens';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

export const ListeningHubScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Luyện Nghe</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.sectionTitle}>Lựa chọn bài tập</Text>
        <Text style={styles.sectionDesc}>Cải thiện khả năng nghe tiếng Anh qua các bài tập thú vị.</Text>

        <TouchableOpacity 
          style={styles.card}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('MinimalPairsScreen')}
        >
          <View style={[styles.iconBox, { backgroundColor: '#F59E0B' + '20' }]}>
            <Ionicons name="volume-high" size={32} color="#F59E0B" />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Minimal Pairs</Text>
            <Text style={styles.cardDesc}>Luyện nghe phân biệt các cặp âm dễ nhầm lẫn (Desert vs Dessert).</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={Colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.card}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('ListeningConversationScreen')}
        >
          <View style={[styles.iconBox, { backgroundColor: '#8B5CF6' + '20' }]}>
            <Ionicons name="chatbubbles" size={32} color="#8B5CF6" />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Nghe Hội Thoại</Text>
            <Text style={styles.cardDesc}>Nghe các đoạn hội thoại ngắn và xác định chủ đề chính.</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={Colors.textSecondary} />
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFF',
    ...Shadows.standard,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  scrollContent: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 8,
  },
  sectionDesc: {
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 24,
    lineHeight: 22,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: Radius.card,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    ...Shadows.standard,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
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
});
