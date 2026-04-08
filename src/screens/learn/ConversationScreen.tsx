import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState, useEffect, useRef } from 'react';
import { Text, TextInput } from "../../components/common/CustomText";
import { View, StyleSheet, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { getDailyConversation } from '../../api/conversation.api';
import { speak } from '../../utils/speech';
import { useTheme } from '../../contexts/ThemeContext';
import { useSettingsStore } from '../../store/settingsStore';

export const ConversationScreen = ({ navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [conversation, setConversation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [customTopic, setCustomTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const { learningLanguage } = useSettingsStore();

  const suggestedTopics = ['Tình yêu', 'Công việc', 'Du lịch', 'Thời tiết', 'Sức khỏe'];

  useEffect(() => {
    fetchConversation();
  }, [learningLanguage]);

  const fetchConversation = async (topic?: string) => {
    setIsGenerating(true);
    try {
      const res = await getDailyConversation(topic || customTopic || 'Hàng ngày', learningLanguage);
      if (res.success) {
        setConversation(res.data);
      }
    } catch (error) {
      console.error('Lỗi khi tải hội thoại:', error);
    } finally {
      setIsGenerating(false);
      setLoading(false);
    }
  };

  const playText = (text: string) => {
    // Xóa bỏ các ký tự định dạng để AI đọc tự nhiên hơn
    const cleanText = text.replace(/__/g, '').replace(/\*\*/g, '');
    speak(cleanText);
  };

  const renderText = (content: string, isA: boolean) => {
    // Tách văn bản theo cả dấu ** và __
    const parts = content.split(/(\*\*.*?\*\*|__.*?__)/g);
    return (
      <Text style={[styles.content, isA ? styles.textA : styles.textB]}>
        {parts.map((p, i) => {
          // Xử lý **bold**
          if (p.startsWith('**') && p.endsWith('**')) {
            return (
              <Text key={i} style={{ fontWeight: '900', textDecorationLine: 'underline' }}>
                {p.slice(2, -2)}
              </Text>
            );
          }
          // Xử lý __bold__ (Thay đổi theo yêu cầu người dùng)
          if (p.startsWith('__') && p.endsWith('__')) {
            return (
              <Text key={i} style={{ fontWeight: '900' }}>
                {p.slice(2, -2)}
              </Text>
            );
          }
          return p;
        })}
      </Text>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <SunFlowerLoading size={80} />
        <Text style={styles.loadingText}>Đang tạo cuộc hội thoại mới cho bạn...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Hội thoại hàng ngày</Text>
          <Text style={styles.headerSub}>Chủ đề: {conversation?.topic}</Text>
        </View>
        <TouchableOpacity onPress={() => fetchConversation()} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={22} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        ref={scrollRef}
        style={styles.chatContainer}
        contentContainerStyle={{ paddingVertical: 20 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {/* Topic Input & Suggestions */}
        <View style={styles.topicSection}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.topicInput}
              placeholder="Nhập chủ đề bạn muốn (ví dụ: Phỏng vấn...)"
              value={customTopic}
              onChangeText={setCustomTopic}
              placeholderTextColor="#999"
            />
            <TouchableOpacity 
              style={[styles.goBtn, !customTopic && { opacity: 0.5 }]} 
              onPress={() => customTopic && fetchConversation()}
              disabled={!customTopic || isGenerating}
            >
              <Ionicons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsContainer}>
            {suggestedTopics.map((t) => (
              <TouchableOpacity 
                key={t} 
                style={styles.chip} 
                onPress={() => fetchConversation(t)}
                disabled={isGenerating}
              >
                <Text style={styles.chipText}>{t}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* New: Practiced Words Display */}
          {conversation?.practiced_words && conversation.practiced_words.length > 0 && (
            <View style={styles.practicedSection}>
              <Text style={styles.practicedLabel}>Lồng ghép từ bạn đã học:</Text>
              <View style={styles.practicedList}>
                {conversation.practiced_words.map((w: string, i: number) => (
                  <View key={i} style={styles.practiceBadge}>
                    <Text style={styles.practiceBadgeText}>{w}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {isGenerating ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <SunFlowerLoading size={30} />
            <Text style={{ marginTop: 10, color: '#999' }}>AI đang soạn hội thoại...</Text>
          </View>
        ) : (
          conversation?.messages.map((msg: any, index: number) => (
            <View 
              key={index} 
              style={[
                styles.messageWrapper, 
                msg.sender === 'A' ? styles.wrapperA : styles.wrapperB
              ]}
            >
              <View style={[styles.avatar, { backgroundColor: msg.sender === 'A' ? '#2196F3' : '#FF9800' }]}>
                <Text style={styles.avatarText}>{msg.sender}</Text>
              </View>
              
              <View style={[
                styles.bubble, 
                msg.sender === 'A' ? styles.bubbleA : styles.bubbleB
              ]}>
                <View style={styles.bubbleHeader}>
                  {renderText(msg.content, msg.sender === 'A')}
                  <TouchableOpacity onPress={() => playText(msg.content)} style={styles.playBtn}>
                    <Ionicons name="volume-medium" size={20} color={msg.sender === 'A' ? '#666' : '#fff'} />
                  </TouchableOpacity>
                </View>
                <View style={styles.divider} />
                <Text style={[styles.translation, msg.sender === 'A' ? styles.textASecondary : styles.textBSecondary]}>
                  {msg.translation}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerHint}>Nhấn vào biểu tượng loa để nghe hội thoại</Text>
      </View>
    </SafeAreaView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 15,
    color: '#666',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    elevation: 2,
  },
  backBtn: {
    padding: 5,
  },
  headerInfo: {
    flex: 1,
    marginLeft: 15,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
  },
  headerSub: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
  },
  refreshBtn: {
    padding: 8,
  },
  chatContainer: {
    flex: 1,
  },
  topicSection: {
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  topicInput: {
    flex: 1,
    height: 44,
    color: '#333',
    paddingHorizontal: 5,
  },
  goBtn: {
    backgroundColor: Colors.primary,
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipsContainer: {
    marginTop: 10,
  },
  chip: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  practicedSection: {
    marginTop: 15,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E3F2FD',
  },
  practicedLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
    fontWeight: '600',
  },
  practicedList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  practiceBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  practiceBadgeText: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '700',
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'flex-end',
  },
  wrapperA: {
    justifyContent: 'flex-start',
  },
  wrapperB: {
    flexDirection: 'row-reverse',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  avatarText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  bubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  bubbleA: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E3F2FD',
  },
  bubbleB: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  content: {
    fontSize: 16,
    flex: 1,
    marginRight: 10,
    lineHeight: 22,
  },
  textA: {
    color: Colors.text,
    fontWeight: '500',
  },
  textB: {
    color: '#fff',
    fontWeight: '500',
  },
  playBtn: {
    padding: 4,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginVertical: 8,
  },
  translation: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  textASecondary: {
    color: '#666',
  },
  textBSecondary: {
    color: 'rgba(255,255,255,0.8)',
  },
  footer: {
    padding: 15,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  footerHint: {
    fontSize: 12,
    color: '#999',
  }
});
