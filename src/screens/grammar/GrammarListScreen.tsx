import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderButton } from '../../components/common/HeaderButton';
import React from 'react';
import { Text } from "../../components/common/CustomText";
import {  View, StyleSheet, TouchableOpacity, FlatList , Platform } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { BASIC_GRAMMAR } from '../../data/grammarData';

export const GrammarListScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HeaderButton 
          type="back" 
          onPress={() => navigation.goBack()} 
        />
        <Text style={styles.headerTitle}>Học Ngữ Pháp</Text>
        <Ionicons name="book-outline" size={24} color={Colors.primary} />
      </View>
      <View style={{ paddingHorizontal: 20, paddingBottom: 15 }}>
        <Text style={{ fontSize: 16, color: Colors.textSecondary, lineHeight: 22 }}>
          Lựa chọn một bài học bên dưới để xem lý thuyết và bài tập thực hành.
        </Text>
      </View>
      <FlatList
        data={BASIC_GRAMMAR.lessons}
        contentContainerStyle={{ padding: 20, paddingTop: 0 }}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate('GrammarLesson', {
              topicArea: item.title,
              lessonId: item.id,
              content: item.content,
            })}
          >
            <View style={[styles.iconContainer, { backgroundColor: BASIC_GRAMMAR.color + '20' }]}>
              <Ionicons name={item.icon || 'book-outline'} size={28} color={BASIC_GRAMMAR.color} />
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {item.subtitle ? <Text style={styles.cardDesc}>{item.subtitle}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={24} color="#ccc" />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: Colors.text, flex: 1, marginLeft: 16 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, padding: 16, borderRadius: 16, marginBottom: 16, ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width:0, height:2 }, shadowOpacity: 0.05, shadowRadius: 8 }, default: { elevation: 2 }, shadowColor: '#000' } }),
  iconContainer: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  cardDesc: { fontSize: 14, color: Colors.textSecondary },
});

