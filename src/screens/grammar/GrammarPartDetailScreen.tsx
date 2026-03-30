import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';

export const GrammarPartDetailScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { title, subtitle, color, lessons } = route.params as {
    partId: string;
    title: string;
    subtitle: string;
    color: string;
    lessons: { id: string; title: string; subtitle?: string }[];
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: color }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color="#FFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSub}>{subtitle}</Text>
        </View>
        <View style={styles.lessonCountBadge}>
          <Text style={styles.lessonCountText}>{lessons.length} bài</Text>
        </View>
      </View>

      {/* Lesson list */}
      <FlatList
        data={lessons}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={56} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Chưa có bài học</Text>
            <Text style={styles.emptySub}>Nội dung sẽ được cập nhật sớm!</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.75}
            onPress={() =>
              navigation.navigate('GrammarLesson', { topicArea: item.title })
            }
          >
            <View style={[styles.indexBadge, { backgroundColor: color }]}>
              <Text style={styles.indexText}>{index + 1}</Text>
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {!!item.subtitle && (
                <Text style={styles.cardSub} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        )}
        ListFooterComponent={<View style={{ height: 40 }} />}
      />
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
      paddingTop: 16,
      paddingBottom: 20,
      gap: 12,
    },
    backBtn: { padding: 4 },
    headerTitle: {
      fontSize: 22,
      fontWeight: '900',
      color: '#FFF',
    },
    headerSub: {
      fontSize: 14,
      color: 'rgba(255,255,255,0.85)',
      marginTop: 2,
      fontWeight: '500',
    },
    lessonCountBadge: {
      backgroundColor: 'rgba(255,255,255,0.25)',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
    },
    lessonCountText: {
      color: '#FFF',
      fontSize: 13,
      fontWeight: '700',
    },

    list: {
      paddingHorizontal: 20,
      paddingTop: 20,
    },

    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.white,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      gap: 14,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 2,
      borderWidth: 1,
      borderColor: '#F3F4F6',
    },
    indexBadge: {
      width: 40,
      height: 40,
      borderRadius: 13,
      justifyContent: 'center',
      alignItems: 'center',
    },
    indexText: {
      color: '#FFF',
      fontSize: 16,
      fontWeight: '800',
    },
    cardText: { flex: 1 },
    cardTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: Colors.text,
      marginBottom: 3,
    },
    cardSub: {
      fontSize: 13,
      color: Colors.textSecondary,
    },

    emptyBox: {
      alignItems: 'center',
      paddingTop: 80,
      paddingHorizontal: 40,
    },
    emptyTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: Colors.text,
      marginTop: 16,
    },
    emptySub: {
      fontSize: 15,
      color: Colors.textSecondary,
      marginTop: 8,
      textAlign: 'center',
    },
  });
