import React from 'react';
import {
  View, StyleSheet, TouchableOpacity,
  FlatList, Dimensions,
} from 'react-native';
import { Text } from "../../components/common/CustomText";
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderButton } from '../../components/common/HeaderButton';
import { FadeInView } from '../../components/common/FadeInView';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { Radius, Shadows } from '../../constants/designTokens';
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
    activeOpacity={0.8}
  >
    <View style={[styles.iconBox, { backgroundColor: item.color + '15' }]}>
      {isBasic ? (
        <Text style={{ fontSize: 20, fontWeight: '900', color: item.color }}>{index}</Text>
      ) : (
        <Ionicons name={item.icon} size={24} color={item.color} />
      )}
    </View>
    <View style={styles.cardText}>
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.cardSub}>{isBasic ? 'Bài học ngữ pháp' : item.subtitle || 'Chương trình TOEIC'}</Text>
    </View>
    <View style={styles.chevronBox}>
      <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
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
        <HeaderButton 
          type="back" 
          onPress={() => navigation.goBack()} 
        />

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
          <FadeInView delay={index * 100} duration={400}>
            <ListCard 
              item={item} 
              index={index + 1} 
              isBasic={isBasic} 
              styles={styles} 
              Colors={Colors}
              onPress={() => handlePress(item)} 
            />
          </FadeInView>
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
    },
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

    list: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 40,
    },

    card: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.card,
      borderRadius: Radius.card,
      padding: 16,
      marginBottom: 16,
      gap: 16,
      borderWidth: 1,
      borderColor: Colors.border || 'rgba(0,0,0,0.05)',
      ...Shadows.card,
    },
    iconBox: {
      width: 52,
      height: 52,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
    cardText: { 
      flex: 1,
    },
    cardTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: Colors.text,
      marginBottom: 4,
    },
    cardSub: {
      fontSize: 13,
      color: Colors.textSecondary,
      fontWeight: '500',
    },
    chevronBox: {
      width: 32,
      height: 32,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#F8FAFC',
    },
  });
