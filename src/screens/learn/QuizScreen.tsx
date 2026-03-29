import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image, TextInput, Modal, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import { useAlert } from '../../contexts/AlertContext';
import { playCorrectSound, playApplauseSound, playFailSound } from '../../utils/sound';
import { speak, stopSpeech, speakSlow } from '../../utils/speech';
import { CommonActions } from '@react-navigation/native';
import { ENDPOINTS } from '../../constants/endpoints';
import { useTheme } from '../../contexts/ThemeContext';

export const QuizScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const { showAlert } = useAlert();
  const { topicId, mode } = route.params;
  const token = useAuthStore(state => state.token);

  const handleFinish = () => {
    if (mode === 'golden_time' || topicId === 'golden') {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: 'VocabLearn' }],
        })
      );
      navigation.navigate('Home');
    } else {
      navigation.goBack();
    }
  };

  const playPronunciation = async (text: string) => {
    // Take only the first word if synonyms separated by '='
    const cleanText = text.split('=')[0].trim();
    speak(cleanText);
  };

  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [pointsEarned, setPointsEarned] = useState(0);

  // Progress bar state — tracks actual mastery progress (+1 correct, -1 wrong)
  const [progressCorrect, setProgressCorrect] = useState(0);
  const [originalSessionSize, setOriginalSessionSize] = useState(0);
  
  // MCQ State
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  
  // Typing State
  const [typedAnswer, setTypedAnswer] = useState('');
  
  const [isAnswering, setIsAnswering] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmittingSession, setIsSubmittingSession] = useState(false);

  // Popup State
  const [showResultPopup, setShowResultPopup] = useState(false);
  const [isLastAnswerCorrect, setIsLastAnswerCorrect] = useState(false);
  
  // Track all answers for bulk submission
  const [sessionAnswers, setSessionAnswers] = useState<{ vocab_id: string, is_correct: boolean }[]>([]);
  const [hasPlayedMinigame, setHasPlayedMinigame] = useState(false);

  // Listen-and-write state
  const [cannotHear, setCannotHear] = useState(false);

  useEffect(() => {
    fetchSession();
  }, []);

  // Ref to cancel pending speak timer when user moves to next question
  const speakTimerRef = useRef<any>(null);

  // Auto-play audio when a listen_and_write question appears
  useEffect(() => {
    const q = questions[currentIndex];
    if (q && q.question_type === 'listen_and_write' && q.target_word) {
      setCannotHear(false);
      if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
      speakTimerRef.current = setTimeout(() => speak(q.target_word), 200);
    }
  }, [currentIndex]); // only on index change — NOT on questions array change to avoid re-firing



  const fetchSession = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/session?topic_id=${topicId}&mode=${mode}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setQuestions(data.data);
        // Synonym_match questions are a warm-up — don't count them in the progress bar
        setOriginalSessionSize(data.data.filter((q: any) => q.question_type !== 'synonym_match').length);
      }
    } catch (error) {
      console.error(error);
      showAlert('Lỗi', 'Không thể lấy bài tập.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = async (index: number) => {
    if (isAnswering || selectedOption !== null) return;
    setIsAnswering(true);
    setSelectedOption(index);

    const q = questions[currentIndex];
    const isCorrect = index === q.correct_index;
    const isSynonymQ = q.question_type === 'synonym_match';

    if (isCorrect) {
      setScore(s => s + 1);
      // Synonym questions are warm-up — don't affect progress bar
      if (!isSynonymQ) setProgressCorrect(p => Math.min(p + 1, originalSessionSize));
      playCorrectSound();
    } else {
      playFailSound();
      if (!isSynonymQ) setProgressCorrect(p => Math.max(0, p - 1));
      setQuestions(prev => {
        if (isSynonymQ) {
          // Synonym wrong → just re-queue itself (no typing penalty)
          return [...prev, q];
        }
        const extraList = [q];
        // Nếu câu ban đầu là trắc nghiệm, phạt gõ chữ thêm 1 lần nữa ở cuối bài cho nhớ
        if (q.question_type === 'word_to_meaning' || q.question_type === 'meaning_to_word') {
          const mainWord = q.target_word.split('=')[0].trim();
          const hintStr = Array(mainWord.length).fill('_').join(' ');
          extraList.push({
            ...q,
            _id: q._id ? `${q._id}_retry` : Math.random().toString(),
            question_type: 'image_to_target_word',
            question: `Gõ từ tiếng Anh tương ứng:\n ( ${hintStr} )`
          });
        }
        return [...prev, ...extraList];
      });
    }
    setSessionAnswers(prev => [...prev, { vocab_id: q.vocab_id, is_correct: isCorrect }]);
    
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);

    // Capture word NOW (not via useEffect) to avoid stale closure
    const wordToSpeak = (q.question_type === 'image_to_target_word' || q.question_type === 'fill_blank')
      ? q.answer.split('=')[0].trim()
      : q.target_word.split('=')[0].trim();

    // Show popup after sound effect (~650ms), then speak word immediately
    setTimeout(() => setShowResultPopup(true), 650);
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 680);
  };

  const handleTypingSubmit = async () => {
    if (!typedAnswer.trim() || isAnswering) return;
    setIsAnswering(true);

    const q = questions[currentIndex];
    // Strip hint placeholder underscores before comparing
    const cleanAnswer = typedAnswer.replace(/[\s_]+$/g, '').trim();
    const possibleAnswers = q.answer.split('=').map((a: string) => a.trim().toLowerCase());
    const isCorrect = possibleAnswers.includes(cleanAnswer.toLowerCase());

    if (isCorrect) {
      setScore(s => s + 1);
      setProgressCorrect(p => Math.min(p + 1, originalSessionSize));
      playCorrectSound();
    } else {
      playFailSound();
      setProgressCorrect(p => Math.max(0, p - 1)); // Tụt 1 nấc progress
      // Làm sai => Đẩy câu hỏi này xuống cuối danh sách để người dùng phải làm lại
      setQuestions(prev => [...prev, q]);
    }
    setSessionAnswers(prev => [...prev, { vocab_id: q.vocab_id, is_correct: isCorrect }]);
    
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);

    // Capture word NOW to avoid stale closure
    const wordToSpeak = q.target_word.split('=')[0].trim();
    setTimeout(() => setShowResultPopup(true), 650);
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 680);
  };

  const handleNextQuestion = async () => {
    // Stop any pending/ongoing speech before moving to next question
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    stopSpeech();

    setShowResultPopup(false);
    setSelectedOption(null);
    setTypedAnswer('');
    setCannotHear(false);

    const isBarFull = originalSessionSize > 0 && progressCorrect >= originalSessionSize;
    const isLastQ = currentIndex >= questions.length - 1;

    // Even if the progress bar is full, do NOT finish yet if there are synonym questions
    // still pending in the queue — let user complete them first (they re-queue on wrong answer).
    const hasPendingSynonyms = questions
      .slice(currentIndex + 1)
      .some((q: any) => q.question_type === 'synonym_match');

    const shouldFinish = isLastQ || (isBarFull && !hasPendingSynonyms);

    if (shouldFinish) {
      // IMPORTANT: await finishSession BEFORE navigating or marking finished
      // This ensures wrong_count is reset in DB before TopicDetail re-fetches via useFocusEffect
      await finishSession();
      setIsFinished(true);
      // Play applause AFTER the finish UI appears — not before (avoids sound/UI desync)
      playApplauseSound();

      if (!hasPlayedMinigame) {
        setHasPlayedMinigame(true);
        const uniqueVocabsMap = new Map();
        questions.forEach(q => {
          if (!uniqueVocabsMap.has(q.vocab_id)) {
            uniqueVocabsMap.set(q.vocab_id, {
              _id: q.vocab_id,
              target_word: q.target_word,
              native_meaning: q.native_meaning
            });
          }
        });
        const sessionVocabs = Array.from(uniqueVocabsMap.values());
        navigation.navigate('MatchingGame', { 
          topicId: topicId, 
          title: 'Củng cố kiến thức', 
          vocabs: sessionVocabs,
          duration: 15,
          mode: 'reinforcement'
        });
      }
    } else {
      setCurrentIndex(c => c + 1);
    }
  };

  const finishSession = async () => {
    setIsSubmittingSession(true);
    try {
      // Lấy lần trả lời CUỐI CÙNG của mỗi từ làm kết quả chính thức.
      // Dùng Map: key=vocab_id, value=kết quả lần cuối (overwrite mỗi lần).
      // Lý do: nếu dùng "correct === total" thì từ làm sai rồi làm lại đúng
      // vẫn bị tính là sai tổng thể → DB không được cập nhật level đúng.
      const lastAnswerMap = new Map<string, boolean>();
      sessionAnswers.forEach(ans => {
        // Bỏ qua các retry question (id có đuôi "_retry")
        const cleanId = ans.vocab_id.replace(/_retry$/, '');
        lastAnswerMap.set(cleanId, ans.is_correct);
      });

      const words = Array.from(lastAnswerMap.entries()).map(([vocab_id, is_correct_overall]) => ({
        vocab_id,
        is_correct_overall
      }));

      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/session/submit`, {
        total_correct: score,
        words,
        mode  // 'review' → không tăng level (chơi vui); 'golden_time'/'new' → tăng level bình thường
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success && res.data.data.points_earned) {
        setPointsEarned(res.data.data.points_earned);
      }
    } catch (err) {
      console.log('Error submitting session', err);
    } finally {
      setIsSubmittingSession(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={{ marginTop: 10, color: Colors.textSecondary }}>Đang tải bài tập...</Text>
      </View>
    );
  }

  if (questions.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="close" size={28} color={Colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="checkmark-done-circle" size={80} color={Colors.primary} />
          <Text style={styles.emptyTitle}>Hoàn thành mục tiêu!</Text>
          <Text style={styles.emptySub}>Không còn từ nào cần học trong chế độ này.</Text>
          <TouchableOpacity style={styles.doneBtn} onPress={handleFinish}>
            <Text style={styles.doneBtnText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isFinished) {
    return (
      <View style={styles.container}>
        <View style={styles.resultContainer}>
          {isSubmittingSession ? (
            <>
              <ActivityIndicator size="large" color="#FFD700" />
              <Text style={styles.resultTitle}>Đang lưu kết quả...</Text>
            </>
          ) : (
            <>
              <Ionicons name="trophy" size={80} color="#FFD700" />
              <Text style={styles.resultTitle}>Chúc mừng!</Text>
              <Text style={styles.resultScore}>Bạn đúng {score}/{questions.length} câu</Text>
              {pointsEarned > 0 && (
                <Text style={styles.resultPoints}>+{pointsEarned} điểm XP</Text>
              )}
              
              <TouchableOpacity
                style={[styles.doneBtn, { marginTop: 30, backgroundColor: '#8E24AA' }]}
                onPress={() => {
                  const uniqueVocabsMap = new Map();
                  questions.forEach(q => {
                    if (!uniqueVocabsMap.has(q.vocab_id)) {
                      uniqueVocabsMap.set(q.vocab_id, {
                        _id: q.vocab_id,
                        target_word: q.target_word,
                        native_meaning: q.native_meaning
                      });
                    }
                  });
                  const sessionVocabs = Array.from(uniqueVocabsMap.values());
                  navigation.navigate('MatchingGame', { 
                    topicId: topicId, 
                    title: 'Củng cố kiến thức', 
                    vocabs: sessionVocabs,
                    duration: 15,
                    mode: 'reinforcement'
                  });
                }}
              >
                <Text style={styles.doneBtnText}>Chơi lại Minigame 15s</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.doneBtn, { marginTop: 15, backgroundColor: '#E0E0E0' }]} onPress={handleFinish}>
                <Text style={[styles.doneBtnText, { color: Colors.text }]}>Quay lại</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  const currentQ = questions[currentIndex];
  const isListenMode = currentQ.question_type === 'listen_and_write';
  // Use mastery-based progress: +1 correct, -1 wrong, capped 0..originalSessionSize
  const progressPercent = originalSessionSize > 0
    ? Math.min((progressCorrect / originalSessionSize) * 100, 100)
    : 0;
  
  const isTypingMode = !currentQ.options || currentQ.options.length === 0;



  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header / Progress Bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="close" size={28} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.progressBarOuter}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]}>
              {/* Glossy shine line */}
              <View style={styles.progressBarShine} />
            </View>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Question Header & Image */}
        <View style={styles.questionContainer}>

          {currentQ.image_url && currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'listen_and_write' ? (
            <Image source={{ uri: currentQ.image_url }} style={styles.qImage} resizeMode="cover" />
          ) : null}

          {/* Question text row — hide for fill_blank, synonym_match, word_to_meaning */}
          {currentQ.question_type !== 'fill_blank' && currentQ.question_type !== 'synonym_match' && currentQ.question_type !== 'word_to_meaning' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', width: '100%', marginTop: 5 }}>
              <Text style={[styles.questionText, { flexShrink: 1 }]}>
                {currentQ.question}
              </Text>
            </View>
          )}

          {/* For word_to_meaning: premium showcase card */}
          {currentQ.question_type === 'word_to_meaning' ? (
            <View style={styles.wordShowcaseCard}>
              <View style={styles.wordShowcaseLeft}>
                <Text style={styles.wordShowcaseMain}>{currentQ.target_word.split('=')[0].trim()}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  {currentQ.type ? (
                    <View style={styles.wordTypePill}>
                      <Text style={styles.wordTypePillText}>{currentQ.type}</Text>
                    </View>
                  ) : null}
                  {currentQ.pronunciation ? (
                    <Text style={styles.wordShowcasePronun}>{currentQ.pronunciation.split('=')[0].trim()}</Text>
                  ) : null}
                </View>
                <Text style={styles.wordShowcaseHint}>Chọn nghĩa đúng ↓</Text>
              </View>
              <TouchableOpacity style={styles.wordShowcaseAudioBtn} onPress={() => playPronunciation(currentQ.target_word)}>
                <Ionicons name="volume-high" size={26} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* For synonym_match: show main word prominently, hide hint block */}
          {currentQ.question_type === 'synonym_match' ? (
            <View style={[styles.mcqHeader, { borderLeftColor: '#8B5CF6', borderLeftWidth: 4, paddingLeft: 12, backgroundColor: 'rgba(139,92,246,0.06)', borderRadius: 12 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#8B5CF6', textTransform: 'uppercase', letterSpacing: 1 }}>🔗 Từ đồng nghĩa</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity
                  style={[styles.mcqAudioBtn, { backgroundColor: 'rgba(139,92,246,0.1)' }]}
                  onPress={() => playPronunciation(currentQ.target_word)}
                >
                  <Ionicons name="volume-high" size={22} color="#8B5CF6" />
                </TouchableOpacity>
                <View style={{ marginLeft: 10 }}>
                  <Text style={[styles.mcqWord, { color: '#8B5CF6' }]}>{currentQ.target_word.split('=')[0].trim()}</Text>
                  {currentQ.type ? <Text style={styles.mcqWordType}>{currentQ.type}</Text> : null}
                </View>
              </View>
              <Text style={[styles.mcqLabel, { color: '#6D28D9', marginTop: 8 }]}>Chọn từ đồng nghĩa với từ trên</Text>
            </View>
          ) : null}

          {/* Consolidated Hint Card — SKIP for word_to_meaning, synonym_match, and listen_and_write */}
          {currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'synonym_match' && currentQ.question_type !== 'listen_and_write' && (currentQ.native_meaning || currentQ.synonym || currentQ.pronunciation) && (
            <View style={[styles.hintBlock, { marginTop: 15 }]}>
              {/* 1. Native Meaning — HIDE for word_to_meaning (would reveal the answer!) */}
              {currentQ.native_meaning && currentQ.question_type !== 'word_to_meaning' && (
                <Text style={[styles.nativeMeaning, { marginBottom: 8 }]}>
                  🇻🇳 {currentQ.native_meaning}
                  {currentQ.type ? <Text style={{fontWeight: 'normal', color: '#666'}}> ({currentQ.type})</Text> : null}
                </Text>
              )}
              {/* For word_to_meaning: show word type as minimal hint */}
              {currentQ.question_type === 'word_to_meaning' && currentQ.type && (
                <Text style={{ fontSize: 13, color: '#A0522D', fontWeight: '700', marginBottom: 6 }}>
                  Loại từ: <Text style={{ color: '#5D4037' }}>{currentQ.type}</Text>
                </Text>
              )}

              {/* 2. English Synonyms — HIDE for word_to_meaning */}
              {!!currentQ.synonym && currentQ.question_type !== 'word_to_meaning' && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: 'rgba(217,119,6,0.08)', borderRadius: 8 }}>
                  <Text style={{ fontSize: 15, color: '#D97706', fontWeight: 'bold' }}>≈</Text>
                  {currentQ.synonym.split('=').map((s: string, i: number) => (
                    <Text key={i} style={{ fontSize: 13, color: '#92400E', fontWeight: '700' }}>
                      {s.trim()}{i < currentQ.synonym.split('=').length - 1 ? ',' : ''}
                    </Text>
                  ))}
                </View>
              )}

              {/* 3. Pronunciation Row */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: (currentQ.example_target || currentQ.sentence || currentQ.sentence_vi) ? 10 : 0 }}>
                <TouchableOpacity 
                  onPress={() => playPronunciation(currentQ.target_word)} 
                  style={{ padding: 8, backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#FFECB3', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 }}
                >
                  <Ionicons name="volume-medium" size={18} color="#FFA000" />
                </TouchableOpacity>
                <View style={{ marginLeft: 12 }}>
                  <Text style={{ fontSize: 11, color: '#A0522D', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 1 }}>Phát âm:</Text>
                  <Text style={[styles.popupPronun, { marginLeft: 0, color: '#5D4037', fontWeight: '600' }]}>
                    {currentQ.chosen_pronun !== undefined ? currentQ.chosen_pronun : (currentQ.pronunciation || '/.../')}
                  </Text>
                </View>
              </View>

              {/* 4. Examples Section */}
              {(currentQ.example_target || currentQ.sentence || currentQ.sentence_vi) && (() => {
                const exampleText = currentQ.example_target || currentQ.sentence || '';
                // Build list of words to mask: target_word + all synonyms
                const wordsToMask = [
                  currentQ.target_word,
                  ...(currentQ.synonym ? currentQ.synonym.split('=') : [])
                ].map((w: string) => w?.trim()).filter(Boolean);
                
                const masked = wordsToMask.reduce((acc: string, word: string) => {
                  return acc.replace(
                    new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
                    Array(word.length).fill('_').join(' ')
                  );
                }, exampleText);

                return (
                  <View style={{ marginTop: 6, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.05)', paddingTop: 10 }}>
                    {exampleText ? (
                      <Text style={[styles.popupExample, { color: '#5D4037' }]}>
                        💡 {masked}
                      </Text>
                    ) : null}
                    {currentQ.sentence_vi || currentQ.example_native ? (
                      <Text style={[styles.popupExample, { marginTop: 4, color: '#888', fontStyle: 'italic' }]}>
                        🇻🇳 {currentQ.sentence_vi || currentQ.example_native}
                      </Text>
                    ) : null}
                  </View>
                );
              })()}
            </View>
          )}
        </View>

        {/* Input Area: Listen-and-Write, Typing, or MCQ */}
        {isListenMode ? (
          <View style={styles.listenSection}>
            {/* Big speaker + slow buttons */}
            <View style={styles.listenBtnRow}>
              <TouchableOpacity
                style={styles.listenBigBtn}
                onPress={() => speak(currentQ.target_word)}
                activeOpacity={0.8}
              >
                <Ionicons name="volume-high" size={52} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.listenSlowBtn}
                onPress={() => speakSlow(currentQ.target_word)}
                activeOpacity={0.8}
              >
                <Ionicons name="play-back" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>

            {/* Cannot hear fallback */}
            {!cannotHear ? (
              <TouchableOpacity
                style={styles.cannotHearBtn}
                onPress={() => setCannotHear(true)}
              >
                <Ionicons name="ear-outline" size={16} color="#999" />
                <Text style={styles.cannotHearText}>Không thể nghe lúc này</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.fallbackWordBox}>
                <Text style={styles.fallbackWord}>{currentQ.target_word}</Text>
                <Text style={styles.fallbackSub}>{currentQ.native_meaning}</Text>
              </View>
            )}

            {/* Input */}
            <View style={[styles.inputWrapper, { marginTop: 20 }]}>
              <TextInput
                style={styles.typingInput}
                placeholder="Viết lại từ vừa nghe..."
                placeholderTextColor="#999"
                value={typedAnswer}
                onChangeText={setTypedAnswer}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handleTypingSubmit}
              />
              <TouchableOpacity
                style={styles.hintBtn}
                onPress={() => {
                  const fullWord = currentQ.answer.split('=')[0].trim();
                  const hintLength = Math.ceil(fullWord.length / 3);
                  const revealed = fullWord.slice(0, hintLength);
                  const remaining = fullWord.length - hintLength;
                  const blanks = Array(remaining).fill('_').join(' ');
                  setTypedAnswer(revealed + blanks);
                }}
              >
                <Text style={styles.hintText}>Gợi ý</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.submitTypingBtn, !typedAnswer.trim() && styles.submitTypingBtnDisabled]}
              onPress={handleTypingSubmit}
              disabled={isAnswering || !typedAnswer.trim()}
            >
              {isAnswering ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitTypingText}>Kiểm tra</Text>}
            </TouchableOpacity>
          </View>
        ) : isTypingMode ? (
          <View style={styles.typingSection}>
            <View style={styles.inputWrapper}>
              <TextInput 
                style={styles.typingInput} 
                placeholder="Câu trả lời"
                placeholderTextColor="#999"
                value={typedAnswer}
                onChangeText={setTypedAnswer}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={handleTypingSubmit}
              />
              <TouchableOpacity 
                style={styles.hintBtn} 
                onPress={() => {
                  const fullWord = (currentQ.ai_target || currentQ.answer.split('=')[0].trim());
                  const hintLength = Math.ceil(fullWord.length / 3);
                  const revealed = fullWord.slice(0, hintLength);
                  const remaining = fullWord.length - hintLength;
                  // Show revealed letters + "_ " for each remaining char
                  const blanks = Array(remaining).fill('_').join(' ');
                  setTypedAnswer(revealed + blanks);
                }}
              >
                <Text style={styles.hintText}>Gợi ý</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[styles.submitTypingBtn, !typedAnswer.trim() && styles.submitTypingBtnDisabled]} 
              onPress={handleTypingSubmit} 
              disabled={isAnswering || !typedAnswer.trim()}
            >
              {isAnswering ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitTypingText}>Kiểm tra</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          // word_to_meaning → 2-column grid; others → horizontal list
          currentQ.question_type === 'word_to_meaning' ? (
            <View style={styles.gridOptionsContainer}>
              {(currentQ.options_rich || currentQ.options.map((t: string) => ({ text: t, image_url: null }))).map((opt: any, idx: number) => {
                const optText = typeof opt === 'string' ? opt : opt.text;
                const optImg  = typeof opt === 'string' ? null  : opt.image_url;
                let isCorrectOpt = selectedOption !== null && idx === currentQ.correct_index;
                let isWrongOpt   = selectedOption !== null && idx === selectedOption && !isCorrectOpt;
                return (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.75}
                    onPress={() => handleSelectOption(idx)}
                    disabled={selectedOption !== null}
                    style={[
                      styles.gridOptionBtn,
                      isCorrectOpt && styles.gridOptionCorrect,
                      isWrongOpt   && styles.gridOptionWrong,
                    ]}
                  >
                    {optImg ? (
                      <Image source={{ uri: optImg }} style={styles.gridOptionImg} resizeMode="cover" />
                    ) : (
                      <View style={styles.gridOptionImgPlaceholder}>
                        <Ionicons name="text-outline" size={28} color={isCorrectOpt ? '#fff' : isWrongOpt ? '#fff' : '#CBD5E1'} />
                      </View>
                    )}
                    <View style={styles.gridOptionBody}>
                      {isCorrectOpt && <Ionicons name="checkmark-circle" size={16} color="#fff" style={{ marginBottom: 2 }} />}
                      {isWrongOpt   && <Ionicons name="close-circle"     size={16} color="#fff" style={{ marginBottom: 2 }} />}
                      <Text
                        style={[
                          styles.gridOptionText,
                          (isCorrectOpt || isWrongOpt) && { color: '#fff' },
                        ]}
                        numberOfLines={3}
                      >
                        {optText.split('=')[0].trim()}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View style={styles.optionsContainer}>
              {(currentQ.options_rich || currentQ.options.map((t: string) => ({ text: t, image_url: null }))).map((opt: any, idx: number) => {
                const optText = typeof opt === 'string' ? opt : opt.text;
                const optImg  = typeof opt === 'string' ? null  : opt.image_url;
                let btnStyle: any = styles.optionBtn;
                let textStyle: any = styles.optionText;
                if (selectedOption !== null) {
                  if (idx === currentQ.correct_index) {
                    btnStyle = [styles.optionBtn, styles.optionCorrect];
                    textStyle = [styles.optionText, styles.optionTextWhite];
                  } else if (idx === selectedOption) {
                    btnStyle = [styles.optionBtn, styles.optionWrong];
                    textStyle = [styles.optionText, styles.optionTextWhite];
                  }
                }
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[btnStyle, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                    activeOpacity={0.7}
                    onPress={() => handleSelectOption(idx)}
                    disabled={selectedOption !== null}
                  >
                    <Text style={[textStyle, { flex: 1, textAlign: 'left' }]}>{optText.split('=')[0].trim()}</Text>
                    {optImg ? (
                      <Image
                        source={{ uri: optImg }}
                        style={[styles.optionImg, { marginLeft: 12, marginTop: 0 }]}
                        resizeMode="cover"
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          )
        )}
      </ScrollView>

      {/* RESULT POPUP MODAL */}
      <Modal visible={showResultPopup} transparent animationType="slide">
        <View style={styles.popupOverlay}>
          <View style={styles.popupContainer}>
            <View style={[styles.popupHeader, isLastAnswerCorrect ? styles.bgSuccess : styles.bgError]}>
              <Text style={[styles.popupHeaderText, { color: isLastAnswerCorrect ? '#58a700' : '#ea2b2b' }]}>
                {isLastAnswerCorrect ? '🎉 Tuyệt vời!' : '😢 Chưa chính xác'}
              </Text>
            </View>
            
            <ScrollView style={styles.popupBody} bounces={false}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                  {/* Main word (first before '=') */}
                  <Text style={[styles.popupWordEn, { color: isLastAnswerCorrect ? '#58a700' : '#ea2b2b' }]}>
                    {currentQ.target_word.split('=')[0].trim()}
                  </Text>
                  {/* Synonyms row (remaining words after first) */}
                  {currentQ.target_word.includes('=') && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                      {currentQ.target_word.split('=').slice(1).map((s: string, i: number) => (
                        <View key={i} style={{ backgroundColor: '#F0F0F0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                          <Text style={{ fontSize: 13, color: '#555', fontWeight: '600' }}>{s.trim()}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  <View style={styles.popupDictRow}>
                    {currentQ.type ? <Text style={styles.popupTypeBadge}>{currentQ.type}</Text> : null}
                    <Text style={styles.popupPronun}>{currentQ.pronunciation || '/.../'}</Text>
                  </View>
                </View>

                <TouchableOpacity 
                  onPress={() => playPronunciation((currentQ.question_type === 'image_to_target_word' || currentQ.question_type === 'fill_blank') ? currentQ.answer : currentQ.target_word)} 
                  style={styles.speakerBtn}
                >
                  <Ionicons name="volume-high" size={28} color="#1E88E5" />
                </TouchableOpacity>
              </View>

              <Text style={styles.popupWordVi}>🇻🇳 {currentQ.native_meaning}</Text>
              
              {currentQ.example_target ? (
                <Text style={styles.popupExample}>{currentQ.example_target}</Text>
              ) : null}
              {currentQ.example_native ? (
                <Text style={[styles.popupExample, { marginTop: 4, color: '#666', fontSize: 14 }]}>
                  Dịch nghĩa: {currentQ.example_native}
                </Text>
              ) : null}
              {currentQ.sentence_vi ? (
                <Text style={[styles.popupExample, { marginTop: 10, color: '#666' }]}>
                  Dịch nghĩa: {currentQ.sentence_vi}
                </Text>
              ) : null}
            </ScrollView>

            <View style={styles.popupFooter}>
              <TouchableOpacity 
                style={[styles.continueBtn, { backgroundColor: isLastAnswerCorrect ? '#58CC02' : '#FF4B4B' }]} 
                onPress={handleNextQuestion}
              >
                <Text style={styles.continueBtnText}>TIẾP TỤC</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
};

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB', // Light gray background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backBtn: {
    padding: 4,
    marginRight: 15,
  },
  progressBarOuter: {
    flex: 1,
    height: 18,
    justifyContent: 'center',
  },
  progressBarBg: {
    height: 14,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#FFD738', // Bright Yellow
    borderRadius: 10,
    borderBottomWidth: 3,
    borderBottomColor: '#EAB308', // Darker shadow for 3D effect
    position: 'relative',
  },
  progressBarShine: {
    position: 'absolute',
    top: 2,
    left: '5%',
    right: '5%',
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 2,
  },
  questionContainer: {
    paddingHorizontal: 24,
    alignItems: 'stretch',
    marginBottom: 25,
  },
  qImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 10,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'left',
    lineHeight: 24,
  },

  optionsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  optionBtn: {
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: '#EAEAEA',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  optionCorrect: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  optionWrong: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  optionText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'left',
  },
  optionTextWhite: {
    color: Colors.white,
  },
  typingSection: {
    paddingHorizontal: 20,
    marginTop: 0,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EAEAEA',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  typingInput: {
    flex: 1,
    fontSize: 17,
    color: Colors.text,
  },
  hintBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#FFC107',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: {
    color: '#1A1A1A',
    fontWeight: '700',
    fontSize: 14,
  },
  hintBlock: {
    backgroundColor: '#FFFDE7', // Light soft yellow
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginTop: 10,
    marginBottom: 2,
    borderWidth: 1,
    borderColor: '#FFF9C4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  nativeMeaning: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    lineHeight: 24,
  },
  wordType: {
    fontSize: 15,
    color: '#666',
    fontWeight: 'normal',
  },
  submitTypingBtn: {
    backgroundColor: '#FFC107',
    borderRadius: 16,
    height: 54,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  submitTypingBtnDisabled: {
    backgroundColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitTypingText: {
    color: '#1A1A1A',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  popupContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    minHeight: 320,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    overflow: 'hidden',
  },
  popupHeader: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'flex-start',
  },
  bgSuccess: {
    backgroundColor: '#d7ffb8',
  },
  bgError: {
    backgroundColor: '#ffdfe0',
  },
  popupHeaderText: {
    fontSize: 20,
    fontWeight: '800',
  },
  popupBody: {
    padding: 24,
  },
  popupWordEn: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  popupDictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 6,
    marginBottom: 16,
  },
  popupTypeBadge: {
    backgroundColor: '#F0F0F0',
    color: '#444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 'bold',
  },
  popupPronun: {
    fontSize: 15,
    color: '#666',
    marginLeft: 8,
    flexShrink: 1,
  },
  speakerBtn: {
    backgroundColor: '#E3F2FD',
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  popupWordVi: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  popupExample: {
    fontSize: 15,
    color: '#444',
    fontStyle: 'italic',
    lineHeight: 22,
  },
  popupFooter: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  continueBtn: {
    height: 54,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#3b82f6', // Bright Blue
  },
  continueBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 20,
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  doneBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 20,
    marginTop: 30,
  },
  doneBtnText: {
    color: Colors.white,
    fontWeight: '700',
    fontSize: 16,
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 20,
    marginBottom: 10,
  },
  resultScore: {
    fontSize: 18,
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  resultPoints: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4CAF50',
  },
  // Listen-and-Write styles
  listenSection: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  listenBtnRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: 12,
    marginBottom: 20,
  },
  listenBigBtn: {
    width: 120,
    height: 120,
    borderRadius: 24,
    backgroundColor: '#FFC107',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFC107',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  listenSlowBtn: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFA000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FFA000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  cannotHearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  cannotHearText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  fallbackWordBox: {
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF9C4',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFE082',
    marginBottom: 8,
  },
  fallbackWord: {
    fontSize: 26,
    fontWeight: '800',
    color: '#5D4037',
    letterSpacing: 1,
  },
  fallbackSub: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
    fontStyle: 'italic',
  },
  // MCQ compact header (word_to_meaning old — kept for synonym_match)
  mcqHeader: {
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  mcqAudioBtn: {
    marginBottom: 8,
    padding: 10,
    backgroundColor: '#EFF6FF',
    borderRadius: 24,
  },
  mcqWord: {
    fontSize: 30,
    fontWeight: '800',
    color: '#3b82f6',
    letterSpacing: 0.5,
    marginBottom: 4,
    textAlign: 'center',
  },

  // Word showcase card (new word_to_meaning design)
  wordShowcaseCard: {
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 16,
    backgroundColor: '#FFC107',
    borderRadius: 24,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  wordShowcaseLeft: {
    flex: 1,
  },
  wordShowcaseMain: {
    fontSize: 36,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: 0.5,
  },
  wordTypePill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  wordTypePillText: {
    color: 'rgba(0,0,0,0.75)',
    fontSize: 13,
    fontStyle: 'italic',
    fontWeight: '600',
  },
  wordShowcasePronun: {
    color: 'rgba(0,0,0,0.5)',
    fontSize: 15,
    fontStyle: 'italic',
  },
  wordShowcaseHint: {
    color: 'rgba(0,0,0,0.4)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  wordShowcaseAudioBtn: {
    backgroundColor: 'rgba(0,0,0,0.12)',
    borderRadius: 50,
    padding: 12,
    marginLeft: 12,
    alignSelf: 'flex-start',
  },

  // 2-column grid options (word_to_meaning)
  gridOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  gridOptionBtn: {
    width: '47%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  gridOptionCorrect: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  gridOptionWrong: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  gridOptionImg: {
    width: '100%',
    height: 88,
  },
  gridOptionImgPlaceholder: {
    width: '100%',
    height: 88,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridOptionBody: {
    padding: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  gridOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    lineHeight: 18,
  },
  mcqWordType: {
    fontSize: 15,
    color: '#888',
    fontStyle: 'italic',
    marginBottom: 10,
  },
  mcqLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginTop: 4,
  },
  // Option image thumbnail
  optionImg: {
    width: 64,
    height: 64,
    borderRadius: 10,
    marginLeft: 12,
    flexShrink: 0,
  },
});