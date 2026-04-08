import React from 'react';
import {
  View, StyleSheet, TouchableOpacity,
  FlatList, Dimensions,
} from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { BASIC_GRAMMAR, TOEIC_GRAMMAR, GrammarCategory } from '../../data/grammarData';

const { width } = Dimensions.get('window');

const COLORS = ['#F97316', '#EF4444', '#F59E0B', '#EA580C', '#DC2626', '#B45309', '#FACC15', '#FB923C'];

// ─── Dữ liệu hiển thị ────────────────────────────────────────────────────────

const BASIC_ITEMS = BASIC_GRAMMAR.lessons.map((l, index) => ({
  id: l.id,
  title: l.title,
  subtitle: l.subtitle ?? '',
  icon: l.icon ?? 'book-outline',
  color: COLORS[index % COLORS.length],
}));

const TOEIC_ITEMS = TOEIC_GRAMMAR.map((part) => ({
  id: part.id,
  title: part.title,
  subtitle: part.subtitle,
  icon: part.icon,
  color: part.color,
  lessons: part.lessons,
}));

// ─── Component card ───────────────────────────────────────────────────────────

const ListCard = ({ item, index, isBasic, onPress, styles, Colors }: any) => (
  <TouchableOpacity 
    style={styles.card} 
    onPress={onPress} 
    activeOpacity={0.75}
  >
    <View style={[styles.iconBox, { backgroundColor: item.color + '15' }]}>
      {isBasic ? (
        <Text style={{ fontSize: 22, fontWeight: '900', color: item.color }}>{index}</Text>
      ) : (
        <Ionicons name={item.icon} size={28} color={item.color} />
      )}
    </View>
    <View style={styles.cardText}>
      <Text style={[styles.cardTitle, { color: Colors.primary, textAlign: 'center' }]}>{item.title}</Text>
    </View>
    <View style={[styles.chevronBox, { backgroundColor: Colors.primary + '10' }]}>
      <Ionicons name="chevron-forward" size={20} color={Colors.primary} />
    </View>
  </TouchableOpacity>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const GrammarCategoryScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { category, title } = route.params as { category: 'basic' | 'toeic'; title: string };

  const isBasic = category === 'basic';
  const data = isBasic ? BASIC_ITEMS : TOEIC_ITEMS;

  const headerColor = isBasic ? '#F97316' : '#F97316';
  const headerIcon = isBasic ? 'book' : 'ribbon';

  const handlePress = (item: any) => {
    if (isBasic) {
      // Tìm lesson gốc để lấy content
      const lesson = BASIC_GRAMMAR.lessons.find((l) => l.id === item.id);
      navigation.navigate('GrammarLesson', {
        topicArea: item.title,
        lessonId: item.id,
        content: lesson?.content ?? null,
      });
    } else {
      // Part TOEIC → danh sách bài trong part đó
      navigation.navigate('GrammarPartDetail', {
        partId: item.id,
        title: item.title,
        subtitle: item.subtitle,
        color: item.color,
        lessons: item.lessons,
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: headerColor + '25' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={28} color={Colors.text} />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
          <Text style={styles.headerSub}>
            {isBasic
              ? `${data.length} chủ đề ngữ pháp`
              : 'Chọn Part để xem bài học'}
          </Text>
        </View>
      </View>

      {/* List */}
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <ListCard 
            item={item} 
            index={index + 1} 
            isBasic={isBasic} 
            styles={styles} 
            Colors={Colors}
            onPress={() => handlePress(item)} 
          />
        )}
        ListFooterComponent={<View style={{ height: 30 }} />}
      />
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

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
      borderBottomWidth: 1,
    },
    backBtn: { padding: 4 },
    headerIconBox: {
      width: 42,
      height: 42,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '800',
      color: Colors.text,
    },
    headerSub: {
      fontSize: 13,
      color: Colors.textSecondary,
      marginTop: 2,
    },

    list: {
      paddingHorizontal: 20,
      paddingTop: 16,
    },

    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.white,
      borderRadius: 18,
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
    iconBox: {
      width: 52,
      height: 52,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
    cardText: { flex: 1 },
    cardTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: Colors.text,
      marginBottom: 3,
    },
    cardSub: {
      fontSize: 13,
      color: Colors.textSecondary,
      fontWeight: '500',
    },
    chevronBox: {
      width: 34,
      height: 34,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
