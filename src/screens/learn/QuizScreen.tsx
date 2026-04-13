import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator, Image, Modal, ScrollView, KeyboardAvoidingView, Platform, Alert, Animated, Vibration } from 'react-native';
import { Text, TextInput } from "../../components/common/CustomText";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useAlert } from '../../contexts/AlertContext';
import { playCorrectSound, playApplauseSound, playFailSound } from '../../utils/sound';
import { speak, stopSpeech, speakSlow } from '../../utils/speech';
import { CommonActions, useFocusEffect } from '@react-navigation/native';
import { ENDPOINTS } from '../../constants/endpoints';
import { SunFlowerLoading } from '../../components/common/SunFlowerLoading';
import { useTheme } from '../../contexts/ThemeContext';
import { useCallback } from 'react';

export const QuizScreen = ({ route, navigation }: any) => {
  const { Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);
  const insets = useSafeAreaInsets();

  const { showAlert } = useAlert();
  const { topicId, mode } = route.params;
  const token = useAuthStore(state => state.token);
  const learningLanguage = useSettingsStore(state => state.learningLanguage) || 'en';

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
    // If the text comes in as "Main = Syn", take the first part. 
    // But usually our updated backend sends the specific word.
    const cleanText = text.includes('=') ? text.split('=')[0].trim() : text.trim();
    speak(cleanText);
  };

  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [pointsEarned, setPointsEarned] = useState(0);
  const shouldShowResultOnFocusRef = useRef(false);

  const [progressCorrect, setProgressCorrect] = useState(0);
  const [originalSessionSize, setOriginalSessionSize] = useState(0);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<number[]>([]);
  const [typedAnswer, setTypedAnswer] = useState('');

  const [isAnswering, setIsAnswering] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isSubmittingSession, setIsSubmittingSession] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [showResultPopup, setShowResultPopup] = useState(false);
  const [isLastAnswerCorrect, setIsLastAnswerCorrect] = useState(false);
  const [isSkipped, setIsSkipped] = useState(false);

  // Use a ref to guarantee synchronous updates of answers
  const sessionAnswersRef = useRef<{ vocab_id: string, is_correct: boolean }[]>([]);
  const [hasPlayedMinigame, setHasPlayedMinigame] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [uniqueVocabs, setUniqueVocabs] = useState<any[]>([]);

  const [cannotHear, setCannotHear] = useState(false);
  const [currentHint, setCurrentHint] = useState('');

  // Review Survey States
  const [showReviewSurvey, setShowReviewSurvey] = useState(false);
  const [surveyIndex, setSurveyIndex] = useState(0);
  const [surveyTypedAnswer, setSurveyTypedAnswer] = useState('');
  const [isSurveyAnimating, setIsSurveyAnimating] = useState(false);
  const [surveyShakeAnim] = useState(new Animated.Value(0));
  const [surveySlideAnim] = useState(new Animated.Value(0));
  const [surveyHint, setSurveyHint] = useState('');
  const [surveyHintStage, setSurveyHintStage] = useState(0); // 0: none, 1: underscores, 2: full word

  // Animation for progress bar
  const animatedProgressValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const percent = questions.length > 0 ? (currentIndex / questions.length) * 100 : 0;
    Animated.timing(animatedProgressValue, {
      toValue: Math.min(percent, 100),
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [currentIndex, questions.length]);

  // Sentence Builder States
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [wordPool, setWordPool] = useState<string[]>([]);
  const [sentencePrefix, setSentencePrefix] = useState('');
  const [sentenceSuffix, setSentenceSuffix] = useState('');

  useEffect(() => {
    fetchSession();
  }, []);

  const speakTimerRef = useRef<any>(null);

  useEffect(() => {
    const q = questions[currentIndex];
    if (q && q.question_type === 'listen_and_write' && q.target_word) {
      setCannotHear(false);
      if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
      speakTimerRef.current = setTimeout(() => speak(q.answer || q.target_word), 200);
    }

    // Initialize Sentence Builder
    if (q && q.question_type === 'fill_blank' && q.sentence) {
      initSentenceBuilder(q);
    }
  }, [currentIndex, questions]);

  const initSentenceBuilder = (q: any) => {
    setSelectedWords([]);
    setSentencePrefix('');
    setSentenceSuffix('');

    // Change placeholder to ____ as requested
    let sentenceToProcess = q.sentence.replace(/_{2,}/g, '____').replace(/\.{2,}/g, '____');

    // Tập hợp tất cả từ có thể xuất hiện trong câu (từ chính + synonyms)
    const primaryAnswer = q.answer.split('=')[0].trim();
    const allCandidates: string[] = q.accepted_answers
      ? q.accepted_answers.map((a: string) => a.trim())
      : [primaryAnswer];

    const hasBlank = sentenceToProcess.includes('____');
    let foundWordInSentence = primaryAnswer; // Từ thực sự tìm thấy trong câu

    if (!hasBlank) {
      // Tìm bất kỳ synonym nào trong câu
      let matched = false;
      for (const candidate of allCandidates) {
        if (!candidate) continue;
        const escapedTarget = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escapedTarget}(s|es|ed|ing|ly)?\\b`, 'i');
        const match = sentenceToProcess.match(regex);
        if (match) {
          foundWordInSentence = match[0];
          sentenceToProcess = sentenceToProcess.replace(match[0], '____');
          matched = true;
          break;
        }
      }

      if (!matched) {
        // Fallback: nếu không tìm thấy bất kỳ synonym nào, hiển thị cả câu
        setSentencePrefix(sentenceToProcess);
        setSentenceSuffix('');
        return;
      }
    }

    if (sentenceToProcess.includes('____')) {
      const parts = sentenceToProcess.split('____');
      setSentencePrefix(parts[0] || '');
      setSentenceSuffix(parts[1] || '');

      // Get distractors from backend q.distractors_en (preferred)
      let distractors: string[] = q.distractors_en ? [...q.distractors_en] : [];

      // Fallback if backend didn't provide enough distractors
      if (distractors.length < 3) {
        const otherVocabs = questions
          .filter(item => item.vocab_id !== q.vocab_id)
          .map(item => item.target_word.split('=')[0].trim());

        const shuffledOthers = [...new Set(otherVocabs)]
          .filter(w => w.toLowerCase() !== primaryAnswer.toLowerCase() && !distractors.includes(w))
          .sort(() => 0.5 - Math.random());

        distractors.push(...shuffledOthers.slice(0, 3 - distractors.length));
      }

      // Đáp án trong pool là từ chính (primary answer, tức là q.answer)
      // để người dùng nhìn thấy từ cần điền đúng là từ nào
      const pool = [primaryAnswer, ...distractors].sort(() => 0.5 - Math.random());
      setWordPool(pool);
    } else {
      // Fallback for full sentence builder (e.g., if targetWord not found)
      const words = sentenceToProcess.split(/\s+/).filter(Boolean);
      const distractors: string[] = [];
      const otherVocabs = questions
        .filter(item => item.vocab_id !== q.vocab_id)
        .map(item => item.target_word.split('=')[0].trim());
      const shuffledOthers = [...new Set(otherVocabs)]
        .filter(w => !words.includes(w))
        .sort(() => 0.5 - Math.random());
      distractors.push(...shuffledOthers.slice(0, 2));

      const pool = [...words, ...distractors].sort(() => 0.5 - Math.random());
      setWordPool(pool);
    }
  };


  const fetchSession = async () => {
    try {
      const { data } = await axios.get(`${ENDPOINTS.API_URL}/vocabulary/session?topic_id=${topicId}&mode=${mode}&lang=${learningLanguage}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (data.success) {
        setQuestions(data.data);
        setOriginalSessionSize(data.data.length);

        // Extract unique vocabs for preview
        const unique: any[] = [];
        const seen = new Set();
        data.data.forEach((q: any) => {
          if (q.vocab_id && !seen.has(q.vocab_id)) {
            seen.add(q.vocab_id);
            const rawSynonyms = q.synonym 
              ? q.synonym.split(/[=/;,]+/) 
              : (q.target_word?.includes('=') ? q.target_word.split('=').slice(1) : []);
              
            unique.push({
              id: q.vocab_id,
              word: q.target_word?.split('=')[0].trim(),
              meaning: q.native_meaning,
              type: q.type,
              pronunciation: q.pronunciation?.split(/[= ]/)[0].trim(),
              image_url: q.image_url,
              synonyms: rawSynonyms.map((s: any) => s.trim()).filter(Boolean),
              is_first_time: q.is_first_time,
            });
          }
        });
        const uniqueSliced = unique.slice(0, 5);
        setUniqueVocabs(uniqueSliced);

        // Màn hình xem trước cho từ mới
        const allBrandNew = uniqueSliced.length > 0 && uniqueSliced.every(v => v.is_first_time === true);
        setShowPreview(mode === 'new' && allBrandNew);

        // Màn hình khảo sát cho từ ôn tập (Review hoặc Golden Time)
        const isReviewSession = mode === 'review' || mode === 'golden_time' || topicId === 'golden';
        if (isReviewSession && uniqueSliced.length > 0) {
          setShowReviewSurvey(true);
        }
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Lỗi', 'Không thể lấy bài tập.');
      navigation.goBack();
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
      if (!isSynonymQ) setScore(s => s + 1);
      playCorrectSound();
    } else {
      playFailSound();
      setQuestions(prev => {
        if (isSynonymQ) {
          return [...prev, q];
        }
        const extraList = [q];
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
    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });

    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);

    const wordToSpeak = (q.question_type === 'image_to_target_word' || q.question_type === 'fill_blank')
      ? q.answer.split('=')[0].trim()
      : q.target_word.split('=')[0].trim();

    setTimeout(() => setShowResultPopup(true), 650);
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 680);
  };

  const handleSelectMultiOption = (index: number) => {
    if (isAnswering) return;
    setSelectedOptions(prev => {
      if (prev.includes(index)) {
        return prev.filter(i => i !== index);
      } else {
        return [...prev, index];
      }
    });
  };

  const handleMultiChoiceSubmit = async () => {
    if (isAnswering) return;
    const q = questions[currentIndex];
    if (selectedOptions.length === 0) return;

    setIsAnswering(true);

    const sortedSelected = [...selectedOptions].sort();
    const sortedCorrect = [...q.correct_indices].sort();

    const isCorrect = sortedSelected.length === sortedCorrect.length &&
                      sortedSelected.every((val, index) => val === sortedCorrect[index]);

    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
    } else {
      playFailSound();
      setQuestions(prev => {
        return [...prev, q];
      });
    }

    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);

    const wordToSpeak = q.target_word.split('=')[0].trim();
    setTimeout(() => setShowResultPopup(true), 650);
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 680);
  };

  const handleTypingSubmit = async () => {
    if (isAnswering) return;
    const q = questions[currentIndex];

    // Check if enough data to submit
    if (!typedAnswer.trim()) return;

    setIsAnswering(true);

    let isCorrect = false;
    if (q.question_type === 'fill_blank') {
      const userText = typedAnswer.toLowerCase().trim().replace(/[.,!?;]$/, '');
      // Chỉ chấp nhận đúng từ được chọn (q.answer) — bắt buộc nhập chính xác từ đó
      const requiredAnswer = q.answer.split('=')[0].trim().toLowerCase().replace(/[.,!?;]$/, '');
      isCorrect = userText === requiredAnswer;
    } else {
      const cleanAnswer = typedAnswer.replace(/[\s_]+$/g, '').trim().toLowerCase();
      // Chỉ chấp nhận đúng từ được chọn (q.answer) — bắt buộc nhập chính xác từ đó
      const mainAnswer = q.answer.split('=')[0].trim().toLowerCase();
      isCorrect = cleanAnswer === mainAnswer;
    }

    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
    } else {
      playFailSound();
      setQuestions(prev => [...prev, q]);
    }
    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });

    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);

    const wordToSpeak = (q.question_type === 'image_to_target_word' || q.question_type === 'fill_blank')
      ? q.answer.split('=')[0].trim()
      : (q.target_word || '').split('=')[0].trim();

    setTimeout(() => setShowResultPopup(true), 650);
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    if (wordToSpeak) {
      speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 680);
    }
  };

  const handleSurveySubmit = () => {
    if (isSurveyAnimating || !surveyTypedAnswer.trim()) return;
    
    const currentVocab = uniqueVocabs[surveyIndex];
    if (!currentVocab) return;

    const input = surveyTypedAnswer.trim().toLowerCase();
    const correctAnswers = [
      currentVocab.word.toLowerCase(),
      ...currentVocab.synonyms.map((s: string) => s.toLowerCase())
    ];

    const isCorrect = correctAnswers.includes(input);

    if (isCorrect) {
      playCorrectSound();
      if (surveyIndex < uniqueVocabs.length - 1) {
        setIsSurveyAnimating(true);
        // Slide out to left
        Animated.timing(surveySlideAnim, {
          toValue: -400,
          duration: 200,
          useNativeDriver: true
        }).start(() => {
          setSurveyIndex(prev => prev + 1);
          setSurveyTypedAnswer('');
          setSurveyHint('');
          setSurveyHintStage(0);
          // Position to right
          surveySlideAnim.setValue(400);
          // Slide in from right
          Animated.spring(surveySlideAnim, {
            toValue: 0,
            friction: 8,
            tension: 50,
            useNativeDriver: true
          }).start(() => setIsSurveyAnimating(false));
        });
      } else {
        setShowReviewSurvey(false);
      }
    } else {
      playFailSound();
      // Shake animation
      setIsSurveyAnimating(true);
      Animated.sequence([
        Animated.timing(surveyShakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(surveyShakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(surveyShakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(surveyShakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start(() => setIsSurveyAnimating(false));
    }
  };

  const handleShowSurveyHint = () => {
    const currentVocab = uniqueVocabs[surveyIndex];
    if (!currentVocab) return;
    
    const word = currentVocab.word;
    const nextStage = (surveyHintStage + 1) % 3;
    
    if (nextStage === 0) {
      setSurveyHint('');
      setSurveyHintStage(0);
    } else if (nextStage === 1) {
      // Stage 1: Just underscores
      const underscores = word.split('').map((char: string) => {
        if (char === ' ') return '  ';
        return '_';
      }).join(' ');
      setSurveyHint(underscores);
      setSurveyHintStage(1);
    } else {
      // Stage 2: Full word
      setSurveyHint(word.split('').join(' '));
      setSurveyHintStage(2);
    }
  };

  const handleSkip = () => {
    const q = questions[currentIndex];
    Vibration.vibrate(100);

    setIsLastAnswerCorrect(false);
    setIsSkipped(true);

    // Skip without penalty
    const wordToSpeak = (q.question_type === 'image_to_target_word' || q.question_type === 'fill_blank')
      ? q.answer.split('=')[0].trim()
      : q.target_word.split('=')[0].trim();

    setShowResultPopup(true);
    speak(wordToSpeak);
  };

  const handleNextQuestion = async () => {
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    stopSpeech();

    setShowResultPopup(false);
    setSelectedOption(null);
    setSelectedOptions([]);
    setTypedAnswer('');
    setCannotHear(false);
    setIsSkipped(false);

    const isLastQ = currentIndex >= questions.length - 1;

    const shouldFinish = isLastQ;

    // Reset hint for next question
    setCurrentHint('');

    if (shouldFinish) {
      if (isTransitioning) return; // Ngăn người dùng nhấn tiếp tục liên tục khi đang lưu
      if (!hasPlayedMinigame) {
        setIsTransitioning(true);

        const success = await finishSession();
        
        setIsTransitioning(false);

        if (!success) {
          return; // Dừng lại ở đây, cho phép người dùng ấn "Tiếp tục" lần nữa khi mạng ổn định
        }

        setHasPlayedMinigame(true);
        shouldShowResultOnFocusRef.current = true;

        const uniqueVocabsMap = new Map();
        questions.forEach(q => {
          if (!uniqueVocabsMap.has(q.vocab_id)) {
            uniqueVocabsMap.set(q.vocab_id, {
              _id: q.vocab_id,
              target_word: q.target_word,
              native_meaning: q.native_meaning,
              type: q.type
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
      } else {
        setIsFinished(true);
        playApplauseSound();
      }
    } else {
      setCurrentIndex(c => c + 1);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (shouldShowResultOnFocusRef.current) {
        setIsFinished(true);
        shouldShowResultOnFocusRef.current = false;
        playApplauseSound();
      }
    }, [])
  );

  const finishSession = async () => {
    if (isSubmittingSession) return false;
    setIsSubmittingSession(true);

    try {
      const lastAnswerMap = new Map<string, boolean>();
      sessionAnswersRef.current.forEach(ans => {
        if (!ans.vocab_id) return;
        const cleanId = String(ans.vocab_id).replace(/_retry$/, '');
        // Validate if it's likely a MongoDB ID (24 hex chars)
        if (!/^[0-9a-fA-F]{24}$/.test(cleanId)) return;

        lastAnswerMap.set(cleanId, ans.is_correct);
      });

      const words = Array.from(lastAnswerMap.entries()).map(([vocab_id, is_correct_overall]) => ({
        vocab_id,
        is_correct_overall
      }));

      if (words.length === 0 && score === 0) {
        setIsSubmittingSession(false);
        return true;
      }

      let res;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/session/submit`, {
            total_correct: score,
            words,
            mode
          }, {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Connection': 'close' // Tránh lỗi Dead Socket OS ngầm huỷ sau khi app vào background quá lâu
            },
            timeout: 15000 
          });
          break;
        } catch (postErr: any) {
          if (attempt === 1 && postErr.message === 'Network Error') {
            console.log('Bắt lỗi Dead Socket Network Error, tự động retry...');
            await new Promise(resolve => setTimeout(resolve, 500));
            continue;
          }
          throw postErr;
        }
      }

      if (res && res.data && res.data.success && res.data.data && res.data.data.points_earned !== undefined) {
        setPointsEarned(res.data.data.points_earned);
      }
      return true;
    } catch (err: any) {
      console.log('Error submitting session', err);
      Alert.alert('Lỗi Kết Nối', `Không thể lưu kết quả bài học do mạng yếu hoặc gián đoạn. Vui lòng kiểm tra lại kết nối và nhấn "Tiếp Tục" lần nữa!`);
      return false;
    } finally {
      setIsSubmittingSession(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <SunFlowerLoading size={60} />
        <Text style={{ marginTop: 15, color: Colors.textSecondary, fontWeight: '600' }}>Đang tải bài tập...</Text>
      </View>
    );
  }

  if (isTransitioning) {
    const isReview = mode === 'review';
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' }]}>
        <SunFlowerLoading size={60} />
        {!isReview && <Text style={{ marginTop: 25, color: Colors.primary, fontWeight: '700', fontSize: 18 }}>Đang lưu tiến trình...</Text>}
        <Text style={{ marginTop: isReview ? 25 : 8, color: Colors.textSecondary, fontWeight: '500', fontSize: 14 }}>Chuẩn bị vào Minigame</Text>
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
              <SunFlowerLoading size={50} />
              <Text style={[styles.resultTitle, { marginTop: 20 }]}>Đang lưu kết quả...</Text>
            </>
          ) : (
            <>
              <Ionicons name="trophy" size={80} color="#FFD700" />
              <Text style={styles.resultTitle}>Chúc mừng!</Text>
              <Text style={styles.resultScore}>Bạn đúng {score}/{questions.length} câu</Text>
              {pointsEarned > 0 && (
                <Text style={styles.resultPoints}>+{pointsEarned} điểm XP</Text>
              )}

              <TouchableOpacity style={[styles.doneBtn, { marginTop: 30, backgroundColor: '#E0E0E0' }]} onPress={handleFinish}>
                <Text style={[styles.doneBtnText, { color: Colors.text }]}>Quay lại</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  const currentQ = questions[currentIndex];
  const isReinforcement = currentIndex >= originalSessionSize && originalSessionSize > 0;
  // Mastery-based progress
  const progressPercent = originalSessionSize > 0
    ? Math.min((progressCorrect / originalSessionSize) * 100, 100)
    : 0;

  const isListenMode = currentQ.question_type === 'listen_and_write';
  const isTypingMode = !currentQ.options || currentQ.options.length === 0;

  if (showReviewSurvey && uniqueVocabs.length > 0) {
    const currentV = uniqueVocabs[surveyIndex];
    return (
      <KeyboardAvoidingView style={[styles.container, { backgroundColor: '#F8FAFC' }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.headerHalfPill}>
           <Text style={{ fontSize: 18, fontWeight: '900', color: Colors.primary }}>Khảo sát ôn tập</Text>
           <View style={{ marginLeft: 15, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: Colors.primary + '15', borderRadius: 12 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: Colors.primary }}>{surveyIndex + 1} / {uniqueVocabs.length}</Text>
           </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 24, alignItems: 'center' }}>
          <Animated.View style={{ 
            width: '100%', 
            alignItems: 'center',
            transform: [
              { translateX: surveyShakeAnim }, // For incorrect shake
              { translateX: surveySlideAnim }  // For item transition slide
            ]
          }}>
            <View style={{ width: '100%', alignItems: 'center', marginBottom: 30 }}>
              {currentV.image_url ? (
                <Image source={{ uri: currentV.image_url }} style={{ width: '100%', height: 220, borderRadius: 24, backgroundColor: '#f0f0f0' }} resizeMode="cover" />
              ) : (
                <View style={{ width: '100%', height: 200, borderRadius: 24, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' }}>
                  <Ionicons name="image-outline" size={60} color="#CBD5E1" />
                </View>
              )}
            </View>

            <View style={{ backgroundColor: '#fff', padding: 20, borderRadius: 24, width: '100%', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 }}>
               <Text style={{ fontSize: 14, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Nghĩa của từ là:</Text>
               <Text style={{ fontSize: 24, fontWeight: '800', color: '#1E293B', textAlign: 'center' }}>{currentV.meaning}</Text>
            </View>

            <View style={{ width: '100%', marginTop: 30 }}>
              {surveyHint ? (
                <View style={{ marginBottom: 16, alignItems: 'center' }}>
                  <Text style={{ fontSize: 22, fontWeight: '700', color: Colors.primary, letterSpacing: 4 }}>
                    {surveyHint}
                  </Text>
                </View>
              ) : null}

              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={[styles.inputWrapper, { flex: 1, height: 64, borderWidth: 1.5, borderColor: '#F1F5F9' }]}>
                  <TextInput
                    style={[styles.typingInput, { fontSize: 18, textAlign: 'center' }]}
                    placeholder="Đoán từ tiếng Anh..."
                    placeholderTextColor="#94A3B8"
                    value={surveyTypedAnswer}
                    onChangeText={setSurveyTypedAnswer}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onSubmitEditing={handleSurveySubmit}
                    autoFocus={true}
                  />
                </View>

                <TouchableOpacity 
                  onPress={handleShowSurveyHint}
                  style={{ 
                    marginLeft: 12, 
                    width: 64, 
                    height: 64, 
                    borderRadius: 20, 
                    backgroundColor: surveyHintStage === 0 ? '#FFFBEB' : (surveyHintStage === 1 ? '#FEF3C7' : Colors.primary + '15'), 
                    justifyContent: 'center', 
                    alignItems: 'center',
                    borderWidth: 1.5,
                    borderColor: surveyHintStage === 0 ? '#FEF3C7' : (surveyHintStage === 1 ? '#FDE68A' : Colors.primary + '30')
                  }}
                >
                  <Ionicons 
                    name={surveyHintStage === 0 ? "bulb-outline" : (surveyHintStage === 1 ? "eye-outline" : "eye")} 
                    size={28} 
                    color={surveyHintStage === 0 ? "#D97706" : (surveyHintStage === 1 ? "#B45309" : Colors.primary)} 
                  />
                </TouchableOpacity>
              </View>

              <Text style={{ marginTop: 12, fontSize: 13, color: '#94A3B8', textAlign: 'center', fontStyle: 'italic' }}>
                Gợi ý: Bạn có thể nhập từ gốc hoặc từ đồng nghĩa
              </Text>
            </View>
          </Animated.View>

          <TouchableOpacity 
            style={[styles.submitTypingBtn, !surveyTypedAnswer.trim() && styles.submitTypingBtnDisabled, { marginTop: 30, height: 64 }]}
            onPress={handleSurveySubmit}
            disabled={!surveyTypedAnswer.trim() || isSurveyAnimating}
          >
            <Text style={styles.submitTypingText}>KIỂM TRA</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  if (showPreview && uniqueVocabs.length > 0) {
    return (
      <View style={[styles.container, { backgroundColor: '#F8FAFC' }]}>
        <View style={styles.headerHalfPill}>
           <Text style={{ fontSize: 20, fontWeight: '900', color: '#F59E0B' }}>Sẵn sàng học chưa?</Text>
        </View>
        
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 10 }}>
          <View style={styles.previewStepInfo}>
            <View style={styles.previewStepIcon}>
              <Ionicons name="book" size={24} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.previewStepTitle}>Xem trước bài học</Text>
              <Text style={styles.previewStepSub}>Lướt nhanh qua {uniqueVocabs.length} từ bạn sắp gặp nhé!</Text>
            </View>
          </View>

          {uniqueVocabs.map((v, idx) => (
            <Animated.View 
              key={v.id} 
              style={[styles.previewCard, { opacity: 1 }]}
            >
              <View style={styles.previewCardLeft}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Text style={styles.previewWord}>{v.word}</Text>
                  {v.type ? (
                    <View style={styles.previewTypeBadge}>
                      <Text style={styles.previewTypeBadgeText}>{v.type}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.previewPronun}>{v.pronunciation || '/.../'}</Text>
                <Text style={styles.previewMeaning}>{v.meaning}</Text>
                
                {v.synonyms && v.synonyms.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    <Text style={{ fontSize: 13, color: '#D97706', fontWeight: 'bold' }}>≈</Text>
                    {v.synonyms.map((s: string, i: number) => (
                      <View key={i} style={{ backgroundColor: 'rgba(217,119,6,0.1)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                        <Text style={{ fontSize: 11, color: '#B45309', fontWeight: '700' }}>{s}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
              <TouchableOpacity 
                style={styles.previewAudioBtn}
                onPress={() => speak(v.word)}
              >
                <Ionicons name="volume-medium" size={24} color={Colors.primary} />
              </TouchableOpacity>
            </Animated.View>
          ))}
        </ScrollView>

        <View style={[styles.previewFooter, { paddingBottom: (insets.bottom || 0) + 66 }]}>
          <TouchableOpacity 
            style={styles.previewStartBtn}
            onPress={() => {
              setShowPreview(false);
            }}
          >
            <Text style={styles.previewStartBtnText}>Bắt đầu ngay</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Header / Progress Bar */}
      <View style={styles.headerHalfPill}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="close" size={28} color={Colors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.progressBarOuter}>
          <View style={styles.progressBarBg}>
            <Animated.View style={[
              styles.progressBarFill,
              {
                width: animatedProgressValue.interpolate({
                  inputRange: [0, 100],
                  outputRange: ['0%', '100%']
                })
              }
            ]}>
              {/* Floating Sunflower head */}
              <View style={styles.flowerIndicator}>
                <Ionicons name="flower" size={18} color="#FFD54F" />
              </View>
            </Animated.View>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Question Header & Image */}
        <View style={styles.questionContainer}>

          {currentQ.image_url && currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'listen_and_write' && currentQ.question_type !== 'fill_blank' ? (
            <Image source={{ uri: currentQ.image_url }} style={styles.qImage} resizeMode="cover" />
          ) : null}

          {/* Question text row */}
          {currentQ.question_type !== 'fill_blank' && currentQ.question_type !== 'synonym_match' && currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'image_to_target_word' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', width: '100%', marginTop: 5 }}>
              <Text style={[styles.questionText, { flexShrink: 1 }]}>
                {currentQ.question}
              </Text>
            </View>
          )}

          {currentQ.question_type === 'fill_blank' && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: 10 }}>
              <Text style={[styles.questionText, { textAlign: 'center', fontWeight: '800', color: Colors.primary, textTransform: 'uppercase', letterSpacing: 1 }]}>Hoàn thành câu dưới đây:</Text>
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

          {/* For synonym_match */}
          {currentQ.question_type === 'synonym_match' ? (
            <View style={[styles.mcqHeader, { paddingVertical: 15, paddingHorizontal: 20, backgroundColor: Colors.primary + '08', borderRadius: 20 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary, textTransform: 'uppercase', letterSpacing: 1.5 }}>Từ đồng nghĩa</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity
                  style={[styles.mcqAudioBtn, { backgroundColor: Colors.primary + '15' }]}
                  onPress={() => playPronunciation(currentQ.target_word)}
                >
                  <Ionicons name="volume-high" size={24} color={Colors.primary} />
                </TouchableOpacity>
                <View style={{ marginLeft: 12 }}>
                  <Text style={[styles.mcqWord, { color: Colors.primary }]}>{currentQ.target_word.split('=')[0].trim()}</Text>
                  {currentQ.type ? <Text style={styles.mcqWordType}>{currentQ.type}</Text> : null}
                </View>
              </View>
              <Text style={[styles.mcqLabel, { color: Colors.primary, marginTop: 8, opacity: 0.8 }]}>Chọn từ đồng nghĩa với từ trên</Text>
            </View>
          ) : null}

          {/* Consolidated Hint Card */}
          {currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'synonym_match' && currentQ.question_type !== 'listen_and_write' && (currentQ.native_meaning || currentQ.synonym || currentQ.pronunciation) && (
            <View style={[styles.hintBlock, { marginTop: 15, flexDirection: 'row', alignItems: 'center' }]}>
              <View style={{ flex: 1, paddingRight: (currentQ.image_url && currentQ.question_type === 'fill_blank') ? 12 : 0 }}>
                {currentQ.native_meaning && currentQ.question_type !== 'word_to_meaning' && (
                  <View style={[styles.nativeMeaningContainer, { marginBottom: 8 }]}>
                    {isReinforcement && currentQ.target_word && !isTypingMode && !isListenMode ? (
                      <Text style={[styles.nativeMeaning, { color: Colors.primary, fontSize: 20, fontWeight: '800' }]}>
                        {currentQ.target_word.split('=')[0].trim()}
                      </Text>
                    ) : (
                      <Text style={styles.nativeMeaning}>
                        <Text style={{ fontWeight: '800', color: '#64748B', fontSize: 14 }}>VNese : </Text>
                        {currentQ.native_meaning}
                        {currentQ.type ? (
                          <Text style={{ color: '#64748B', fontWeight: '500', fontSize: 14 }}> ({currentQ.type})</Text>
                        ) : null}
                      </Text>
                    )}
                  </View>
                )}

                {(!!currentQ.synonym || currentQ.target_word?.includes('=')) && currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'fill_blank' && currentQ.question_type !== 'recall' && (
                  <View style={{
                    marginBottom: 12,
                    backgroundColor: '#FFFBEB',
                    borderRadius: 14,
                    borderWidth: 1.5,
                    borderColor: '#FCD34D',
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    shadowColor: '#F59E0B',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.15,
                    shadowRadius: 6,
                    elevation: 3,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#92400E', textTransform: 'uppercase', letterSpacing: 1 }}>≈ Từ đồng nghĩa</Text>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                      {(() => {
                        const synStr = currentQ.synonym || '';
                        let parts = synStr.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean);
                        
                        // Nếu không có từ đồng nghĩa nào, có thể gợi ý concept khác nếu cần, 
                        // nhưng theo yêu cầu mới chỉ hiện từ đồng nghĩa ở khung này.
                        if (parts.length === 0) return null;

                        return parts.map((s: string, i: number) => (
                          <View key={i} style={{
                            backgroundColor: '#F59E0B',
                            paddingHorizontal: 12,
                            paddingVertical: 5,
                            borderRadius: 20,
                            shadowColor: '#D97706',
                            shadowOffset: { width: 0, height: 1 },
                            shadowOpacity: 0.3,
                            shadowRadius: 3,
                            elevation: 2,
                          }}>
                            <Text style={{ fontSize: 14, color: '#FFF', fontWeight: '800', letterSpacing: 0.3 }}>{s}</Text>
                          </View>
                        ));
                      })()}
                    </View>
                  </View>
                )}

                {currentQ.question_type !== 'recall' && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: (currentQ.example_target || currentQ.sentence || currentQ.sentence_vi) ? 10 : 0 }}>
                    <TouchableOpacity
                    onPress={() => playPronunciation(currentQ.target_word)}
                    style={{ padding: 8, backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 }}
                  >
                    <Ionicons name="volume-medium" size={18} color={Colors.primary} />
                  </TouchableOpacity>
                  <View style={{ marginLeft: 12, flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <View>
                      <Text style={{ fontSize: 11, color: '#A0522D', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 1 }}>Phát âm:</Text>
                      <Text style={[styles.popupPronun, { marginLeft: 0, color: '#5D4037', fontWeight: '600' }]}>
                        {currentQ.chosen_pronun
                          ? currentQ.chosen_pronun
                          : '/.../'}
                      </Text>
                    </View>
                  </View>
                </View>
                )}

              </View>

              {(currentQ.image_url && currentQ.question_type === 'fill_blank') ? (
                <View style={{ marginLeft: 4 }}>
                  <Image
                    source={{ uri: currentQ.image_url }}
                    style={{ width: 85, height: 85, borderRadius: 14, backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#FFF9C4' }}
                    resizeMode="cover"
                  />
                </View>
              ) : null}
            </View>
          )}
        </View>

        {/* Input Area */}
        {isListenMode ? (
          <View style={styles.listenSection}>
            <View style={styles.listenAudioCard}>
              <View style={styles.audioWaveContainer}>
                <Ionicons name="stats-chart" size={40} color="rgba(255,255,255,0.3)" />
                <Ionicons name="stats-chart" size={60} color="rgba(255,255,255,0.4)" />
                <Ionicons name="stats-chart" size={40} color="rgba(255,255,255,0.3)" />
              </View>

              <TouchableOpacity
                style={styles.listenBigBtn}
                onPress={() => speak(currentQ.answer || currentQ.target_word)}
                activeOpacity={0.7}
              >
                <View style={styles.listenBigBtnInner}>
                  <Ionicons name="volume-high" size={40} color={Colors.primary} />
                </View>
              </TouchableOpacity>

              <Text style={styles.listenInstruction}>Chạm để nghe lại</Text>
            </View>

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
                <Text style={styles.fallbackWord}>{currentQ.answer || currentQ.target_word}</Text>
                <Text style={styles.fallbackSub}>{currentQ.native_meaning}</Text>
              </View>
            )}

            {currentHint ? (
              <View style={styles.inlineHintBox}>
                <Text style={styles.inlineHintText}>{currentHint}</Text>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <View style={[styles.inputWrapper, { flex: 1, marginTop: 0 }]}>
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
              </View>
              <TouchableOpacity
                style={styles.hintBtn}
                onPress={() => {
                  const fullWord = currentQ.answer.split('=')[0].trim();
                  const indicesToShow = new Set([0, 1]);
                  if (fullWord.length > 4) indicesToShow.add(3);
                  if (fullWord.length > 6) indicesToShow.add(5);
                  if (fullWord.length > 8) indicesToShow.add(7);
                  
                  const interleaved = fullWord.split('').map((char: string, i: number) => {
                    if (char === ' ') return '  ';
                    return indicesToShow.has(i) ? char : '_';
                  }).join(' ');
                  setCurrentHint(interleaved);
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
              {isAnswering ? <ActivityIndicator color="#fff" /> : <Text style={[styles.submitTypingText, !typedAnswer.trim() && styles.submitTypingTextDisabled]}>Kiểm tra</Text>}
            </TouchableOpacity>
          </View>
        ) : isTypingMode ? (
          <View style={styles.typingSection}>
            {currentQ.question_type === 'fill_blank' ? (
              <View style={styles.sentenceBuilderContainer}>
                {/* Vi translation moved outside and made bold */}
                <Text style={styles.sentenceViMain}>
                  {currentQ.sentence_vi || currentQ.example_native}
                </Text>

                {/* Result Area - Now a Typing Area for Fill Blank */}
                <View style={[styles.sentenceResultArea, { padding: 16, justifyContent: 'center', alignItems: 'center' }]}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}>
                    {sentencePrefix.split(' ').map((word: string, i: number) => (
                      <Text key={`pre-${i}`} style={[styles.wordChipText, { color: Colors.text, marginRight: 4, marginBottom: 4 }]}>
                        {word}
                      </Text>
                    ))}

                    <TextInput
                      style={[
                        styles.wordChipSelected,
                        {
                          minWidth: 120,
                          borderWidth: 1.5,
                          borderColor: Colors.primary,
                          backgroundColor: '#FFF',
                          borderRadius: 8,
                          height: 44,
                          paddingHorizontal: 12,
                          fontSize: 18,
                          fontWeight: '700',
                          color: Colors.primary,
                          textAlign: 'center',
                          marginRight: 4,
                          marginBottom: 4,
                          shadowColor: Colors.primary,
                          shadowOffset: { width: 0, height: 2 },
                          shadowOpacity: 0.1,
                          shadowRadius: 4,
                          elevation: 2
                        }
                      ]}
                      placeholder="....."
                      placeholderTextColor="#CCC"
                      value={typedAnswer}
                      onChangeText={setTypedAnswer}
                      autoCapitalize="none"
                      autoCorrect={false}
                      onSubmitEditing={handleTypingSubmit}
                      autoFocus={true}
                    />

                    {sentenceSuffix.split(' ').map((word: string, i: number) => (
                      <Text key={`post-${i}`} style={[styles.wordChipText, { color: Colors.text, marginRight: 4, marginBottom: 4 }]}>
                        {word}
                      </Text>
                    ))}
                  </View>
                </View>




              </View>
            ) : (
              <>
                {currentHint ? (
                  <View style={styles.inlineHintBox}>
                    <Text style={styles.inlineHintText}>{currentHint}</Text>
                  </View>
                ) : null}

                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
                  <View style={[styles.inputWrapper, { flex: 1, marginTop: 0 }]}>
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
                  </View>
                  {currentQ.question_type !== 'recall' && (
                    <TouchableOpacity
                      style={styles.hintBtn}
                      onPress={() => {
                        const fullWord = (currentQ.ai_target || currentQ.answer.split('=')[0].trim());
                        const hintLength = Math.ceil(fullWord.length / 3);
                        const revealed = fullWord.slice(0, hintLength);
                        setCurrentHint(revealed + ' ___');
                      }}
                    >
                      <Text style={styles.hintText}>Gợi ý</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            )}

            <TouchableOpacity
              style={[
                styles.submitTypingBtn,
                !typedAnswer.trim() && styles.submitTypingBtnDisabled
              ]}
              onPress={handleTypingSubmit}
              disabled={isAnswering || !typedAnswer.trim()}
            >
              {isAnswering ? <ActivityIndicator color="#fff" /> : <Text style={[styles.submitTypingText, !typedAnswer.trim() && styles.submitTypingTextDisabled]}>Kiểm tra</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          currentQ.question_type === 'word_to_meaning' ? (
            <View style={styles.gridOptionsContainer}>
              {(currentQ.options_rich || currentQ.options.map((t: string) => ({ text: t, image_url: null }))).map((opt: any, idx: number) => {
                const optText = typeof opt === 'string' ? opt : opt.text;
                const optImg = typeof opt === 'string' ? null : opt.image_url;
                let isCorrectOpt = selectedOption !== null && idx === currentQ.correct_index;
                let isWrongOpt = selectedOption !== null && idx === selectedOption && !isCorrectOpt;
                return (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.75}
                    onPress={() => handleSelectOption(idx)}
                    disabled={selectedOption !== null}
                    style={[
                      styles.gridOptionBtn,
                      isCorrectOpt && styles.gridOptionCorrect,
                      isWrongOpt && styles.gridOptionWrong,
                    ]}
                  >
                    <View style={{ borderRadius: 24, overflow: 'hidden', flex: 1 }}>
                      {optImg ? (
                        <Image source={{ uri: optImg }} style={styles.gridOptionImg} resizeMode="cover" />
                      ) : (
                        <View style={styles.gridOptionImgPlaceholder}>
                          <Ionicons name={optImg ? "image-outline" : "text-outline"} size={28} color={isCorrectOpt ? '#fff' : isWrongOpt ? '#fff' : '#CBD5E1'} />
                        </View>
                      )}
                      <View style={styles.gridOptionBody}>
                        {isCorrectOpt && <Ionicons name="checkmark-circle" size={16} color="#fff" style={{ marginBottom: 2 }} />}
                        {isWrongOpt && <Ionicons name="close-circle" size={16} color="#fff" style={{ marginBottom: 2 }} />}
                        <Text
                          style={[
                            styles.gridOptionText,
                            isWrongOpt && { color: '#fff' },
                            isCorrectOpt && { color: '#fff' }
                          ]}
                          numberOfLines={3}
                        >
                          {optText.split('=')[0].trim()}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : currentQ.question_type === 'synonym_match' ? (
            <View style={styles.optionsContainer}>
              {(currentQ.options_rich || currentQ.options.map((t: string) => ({ text: t, image_url: null }))).map((opt: any, idx: number) => {
                const optText = typeof opt === 'string' ? opt : opt.text;
                const isSelected = selectedOptions.includes(idx);
                let btnStyle: any = styles.optionBtn;
                let textStyle: any = styles.optionText;

                if (isAnswering) {
                   const isCorrectOpt = currentQ.correct_indices.includes(idx);
                   if (isCorrectOpt) {
                      btnStyle = [styles.optionBtn, styles.optionCorrect];
                      textStyle = [styles.optionText, { color: '#FFFFFF' }];
                   } else if (isSelected) {
                      btnStyle = [styles.optionBtn, styles.optionWrong];
                      textStyle = [styles.optionText, styles.optionTextWhite];
                   }
                } else if (isSelected) {
                    btnStyle = [styles.optionBtn, { borderColor: Colors.primary, backgroundColor: Colors.white }];
                    textStyle = [styles.optionText, { color: Colors.primary }];
                }

                return (
                  <TouchableOpacity
                    key={idx}
                    style={[btnStyle, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                    activeOpacity={0.7}
                    onPress={() => handleSelectMultiOption(idx)}
                    disabled={isAnswering}
                  >
                    <Text style={[textStyle, { flex: 1, textAlign: 'left' }]}>{optText.split('=')[0].trim()}</Text>
                    {isSelected && !isAnswering && <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />}
                  </TouchableOpacity>
                );
              })}
              
              <TouchableOpacity
                style={[
                  styles.submitTypingBtn,
                  selectedOptions.length === 0 && styles.submitTypingBtnDisabled
                ]}
                onPress={handleMultiChoiceSubmit}
                disabled={isAnswering || selectedOptions.length === 0}
              >
                {isAnswering ? <ActivityIndicator color="#fff" /> : <Text style={[styles.submitTypingText, selectedOptions.length === 0 && styles.submitTypingTextDisabled]}>Kiểm tra</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.optionsContainer}>
              {(currentQ.options_rich || currentQ.options.map((t: string) => ({ text: t, image_url: null }))).map((opt: any, idx: number) => {
                const optText = typeof opt === 'string' ? opt : opt.text;
                const optImg = typeof opt === 'string' ? null : opt.image_url;
                let btnStyle: any = styles.optionBtn;
                let textStyle: any = styles.optionText;
                if (selectedOption !== null) {
                  if (idx === currentQ.correct_index) {
                    btnStyle = [styles.optionBtn, styles.optionCorrect];
                    textStyle = [styles.optionText, { color: '#FFFFFF' }];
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
                    {optImg && !isReinforcement ? (
                      <Image
                        source={{ uri: optImg }}
                        style={[styles.optionImg, { marginLeft: 12 }]}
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
          <View style={[
            styles.popupContainer,
            { backgroundColor: '#FFFFFF' }
          ]}>
            <View style={styles.popupHeader}>
              <View style={styles.statusIconContainer}>
                <Ionicons
                  name={isLastAnswerCorrect ? "checkmark-circle" : (isSkipped ? "help-circle" : "close-circle")}
                  size={28}
                  color={isLastAnswerCorrect ? '#0084FF' : (isSkipped ? "#2196F3" : "#F44336")}
                />
              </View>
              <Text style={[styles.popupHeaderText, { color: isLastAnswerCorrect ? '#0084FF' : (isSkipped ? '#1976D2' : '#C62828') }]}>
                {isLastAnswerCorrect ? 'Tuyệt vời!' : (isSkipped ? 'Bỏ qua câu này' : 'Chưa chính xác')}
              </Text>
            </View>

            <View style={styles.wordInfoContainer}>
              <Text style={[
                styles.popupWordEn,
                { color: isLastAnswerCorrect ? '#0084FF' : (isSkipped ? '#0D47A1' : '#B71C1C'), textAlign: 'center', marginBottom: 4, fontSize: 24 }
              ]}>
                {currentQ.target_word || (typeof currentQ.answer === 'string' ? currentQ.answer : '')}
              </Text>

              {(currentQ.target_word || (typeof currentQ.answer === 'string' ? currentQ.answer : '')).includes('=') && (
                <View style={[styles.synonymsRow, { justifyContent: 'center' }]}>
                  {(currentQ.target_word || currentQ.answer).split('=').slice(1).map((s: string, i: number) => (
                    <View key={i} style={styles.synonymBadge}>
                      <Text style={styles.synonymBadgeText}>{s.trim()}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={[styles.divider, { marginVertical: 8 }]} />
              <Text style={[styles.popupWordVi, { textAlign: 'center', fontSize: 15 }]}>{currentQ.native_meaning}</Text>

              {currentQ.description ? (
                <View style={{ backgroundColor: 'rgba(59, 130, 246, 0.08)', borderRadius: 10, padding: 8, marginTop: 4 }}>
                  <Text style={{ fontSize: 13, color: '#3B82F6', fontStyle: 'italic', textAlign: 'center' }}>
                    💡 {currentQ.description}
                  </Text>
                </View>
              ) : null}

              {/* Image & Example Sentences */}
              {currentQ.image_url ? (
                <View style={{ alignItems: 'center', marginVertical: 12 }}>
                  <Image 
                    source={{ uri: currentQ.image_url }} 
                    style={{ width: 140, height: 100, borderRadius: 12, backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#EAEAEA' }} 
                    resizeMode="cover" 
                  />
                </View>
              ) : <View style={{ height: 8 }} />}

              {(currentQ.example_target || currentQ.sentence || currentQ.example_native || currentQ.sentence_vi) ? (
                <View style={{ padding: 12, backgroundColor: 'rgba(0,0,0,0.03)', borderRadius: 16 }}>
                  {(currentQ.example_target || currentQ.sentence) ? (
                    <Text style={{ fontSize: 16, color: '#334155', fontStyle: 'italic', marginBottom: 6, textAlign: 'center', fontWeight: '500' }}>
                      "{currentQ.example_target || currentQ.sentence}"
                    </Text>
                  ) : null}
                  {(currentQ.example_native || currentQ.sentence_vi) ? (
                    <Text style={{ fontSize: 14, color: '#64748B', textAlign: 'center' }}>
                      {currentQ.example_native || currentQ.sentence_vi}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>

            <View style={styles.popupFooter}>
              <TouchableOpacity
                style={[
                  styles.continueBtn,
                  { backgroundColor: isLastAnswerCorrect ? '#0084FF' : (isSkipped ? '#2196F3' : '#F44336') }
                ]}
                onPress={handleNextQuestion}
                activeOpacity={0.8}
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
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  headerHalfPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: (Platform.OS === 'ios' ? 50 : 35),
    paddingBottom: 12,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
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
    paddingRight: 10,
  },
  progressBarBg: {
    height: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    overflow: 'visible',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#0084FF', // Màu xanh sáng đồng bộ
    borderRadius: 6,
    position: 'relative',
  },
  flowerIndicator: {
    position: 'absolute',
    right: -12,
    top: -6,
    backgroundColor: '#FFF',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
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
    borderWidth: 0,
    borderColor: '#EAEAEA',
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  optionCorrect: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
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
    color: '#FFF',
  },
  typingSection: {
    paddingHorizontal: 20,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 0,
    borderColor: '#F1F5F9',
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 58,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  typingInput: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '600',
  },
  hintBtn: {
    height: 58,
    paddingHorizontal: 16,
    backgroundColor: Colors.primary,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  hintText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  skipBtn: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 10,
  },
  skipBtnText: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  hintBlock: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
    marginTop: 10,
    marginBottom: 2,
    borderWidth: 0,
    borderColor: Colors.primary + '20',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  nativeMeaningContainer: {
    flexShrink: 1,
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
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 24,
    height: 58,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  submitTypingBtnDisabled: {
    backgroundColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitTypingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  submitTypingTextDisabled: {
    color: '#94A3B8',
  },
  popupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  popupContainer: {
    borderRadius: 24,
    elevation: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    overflow: 'hidden',
    paddingTop: 12,
    paddingBottom: 5,
    width: '90%',
    alignSelf: 'center',
  },
  popupHeader: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  popupHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  bgSuccess: {
    backgroundColor: '#E0F2FE',
  },
  bgError: {
    backgroundColor: '#FFF5F5',
  },
  bgSkip: {
    backgroundColor: '#E3F2FD',
  },
  popupHeaderText: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginLeft: -4,
  },
  popupBody: {
    flex: 1,
  },
  wordInfoContainer: {
    padding: 16,
    paddingHorizontal: 24,
  },
  popupWordEn: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  popupDictRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  popupTypeBadge: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    color: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'lowercase',
  },
  popupPronun: {
    fontSize: 15,
    color: '#64748B',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  synonymsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  synonymsLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    marginRight: 4,
  },
  synonymBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  synonymBadgeText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  speakerBtn: {
    backgroundColor: '#fff',
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  popupWordVi: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  exampleBox: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginTop: 8,
  },
  exampleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  popupExample: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 22,
    fontWeight: '500',
  },
  exampleNative: {
    fontSize: 15,
    color: '#64748B',
    marginTop: 6,
    fontStyle: 'italic',
  },
  popupFooter: {
    padding: 16,
    paddingHorizontal: 24,
    paddingBottom: 15,
    backgroundColor: 'transparent',
    borderTopWidth: 0,
  },
  continueBtn: {
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  continueBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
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
    paddingVertical: 18,
    borderRadius: 20,
    marginTop: 30,
  },
  doneBtnText: {
    color: '#FFF',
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
    color: '#F57F17',
  },
  listenSection: {
    paddingHorizontal: 24,
    paddingTop: 10,
    alignItems: 'center',
  },
  listenAudioCard: {
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 30,
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
    marginBottom: 30,
    position: 'relative',
    overflow: 'hidden',
  },
  audioWaveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
    position: 'absolute',
    top: 40,
    opacity: 0.2,
  },
  listenBigBtn: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  listenBigBtnInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  listenInstruction: {
    marginTop: 20,
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    opacity: 0.9,
  },
  cannotHearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    borderRadius: 25,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.15)',
  },
  cannotHearText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fallbackWordBox: {
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primary + '08',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Colors.primary + '15',
    marginBottom: 20,
  },
  fallbackWord: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.primary,
    letterSpacing: 1,
  },
  fallbackSub: {
    fontSize: 15,
    color: Colors.primary + 'CC',
    marginTop: 6,
    fontStyle: 'italic',
  },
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
  wordShowcaseCard: {
    marginHorizontal: 12,
    marginTop: 4,
    marginBottom: 16,
    backgroundColor: Colors.primary,
    borderRadius: 24,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: Colors.primary,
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
    color: '#FFFFFF',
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
    color: '#FFFFFF',
    fontSize: 15,
    fontStyle: 'italic',
    fontWeight: '800',
  },
  wordShowcasePronun: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
    fontStyle: 'italic',
  },
  wordShowcaseHint: {
    color: 'rgba(255,255,255,0.6)',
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
  gridOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  gridOptionBtn: {
    width: '47%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 0,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  gridOptionCorrect: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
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
    fontSize: 17,
    color: '#334155',
    fontStyle: 'italic',
    fontWeight: '800',
    marginBottom: 10,
  },
  mcqLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginTop: 4,
  },
  optionImg: {
    width: 64,
    height: 64,
    borderRadius: 24,
    marginLeft: 12,
    flexShrink: 0,
  },
  inlineHintBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    marginBottom: 8,
    alignSelf: 'center',
  },
  inlineHintText: {
    fontSize: 18,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: 2,
  },
  sentenceBuilderContainer: {
    marginTop: 10,
    width: '100%',
    paddingHorizontal: 16,
  },
  sentenceViMain: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 16,
    textAlign: 'center',
    lineHeight: 26,
  },
  sentenceResultArea: {
    minHeight: 60,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 0,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    padding: 12,
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
    height: 'auto',
  },
  sentencePlaceholder: {
    color: '#94A3B8',
    fontSize: 15,
    fontStyle: 'italic',
    textAlign: 'center',
    width: '100%',
    marginTop: 35,
  },
  sentenceChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sentencePoolArea: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    gap: 10,
    paddingVertical: 10,
  },
  wordChipPool: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  wordChipSelected: {
    backgroundColor: Colors.primary + '15',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 0,
  },
  wordChipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  // Preview Screen Styles
  previewStepInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 25,
    marginTop: 5,
  },
  previewStepIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewStepTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
  },
  previewStepSub: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  previewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  previewCardLeft: {
    flex: 1,
  },
  previewWord: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.primary,
  },
  previewTypeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  previewTypeBadgeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '700',
    textTransform: 'lowercase',
  },
  previewPronun: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 6,
    fontWeight: '500',
  },
  previewMeaning: {
    fontSize: 16,
    color: '#334155',
    fontWeight: '600',
  },
  previewAudioBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewFooter: {
    paddingHorizontal: 20,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 15,
  },
  previewStartBtn: {
    backgroundColor: Colors.primary,
    height: 64,
    borderRadius: 32,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  previewStartBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
