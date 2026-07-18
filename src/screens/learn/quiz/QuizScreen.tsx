import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  Alert,
  Vibration,
  Animated,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HeaderButton } from '../../../components/common/HeaderButton';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, CommonActions } from '@react-navigation/native';
import axios from 'axios';
import * as Speech from 'expo-speech';
import { ENDPOINTS } from '../../../constants/endpoints';
import { Colors } from '../../../constants/colors';
import { useAuthStore } from '../../../store/authStore';
import { playCorrectSound, playFailSound, playApplauseSound } from '../../../utils/sound';
import { speak, stopSpeech } from '../../../utils/speech';
import { SunFlowerLoading } from '../../../components/common/SunFlowerLoading';

// Imported modular pieces
import { getStyles } from './QuizStyles';
import { ResultPopup } from './components/ResultPopup';
import { PreviewModal } from './components/PreviewModal';
import { SurveyModal } from './components/SurveyModal';
import { useVocabEditStore } from '../../../store/vocabEditStore';
import { useSettingsStore } from '../../../store/settingsStore';

import stringSimilarity from 'string-similarity';

// --- FUZZY MATCHING HELPERS ---
const getSimilarity = (s1: string, s2: string) => {
  if (!s1 || !s2) return 0;
  return stringSimilarity.compareTwoStrings(s1, s2);
};

// --- SYNONYM TYPING HELPERS ---
const generateHintForWord = (word: string): string =>
  word.split(' ').map(w => w ? w[0] + '_'.repeat(Math.max(1, w.length - 1)) : '').join(' ');

const generateSynonymHint = (synonyms: string[]): string =>
  synonyms.map(s => generateHintForWord(s)).join(' = ');

const getDynamicSynonymHint = (synonyms: string[], level: number): string => {
  if (!synonyms) return '';
  return synonyms.map((s, idx) => {
    if (idx < level) {
      return s;
    }
    return generateHintForWord(s);
  }).join(' = ');
};

const hasVietnameseTones = (s: string) =>
  /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(s);

const getQuestionPriority = (type: string) => {
  switch (type) {
    case 'image_to_target_word': return 1;
    case 'meaning_to_word': return 2;
    case 'recall': return 2;
    case 'word_to_meaning': return 3;
    case 'synonym_recognition_grid': return 3;
    case 'synonym_typing': return 4;
    case 'meaning_typing': return 5;
    default: return 6;
  }
};

export const QuizScreen = ({ route, navigation }: any) => {
  const { topicId, mode } = route.params || {};
  const insets = useSafeAreaInsets();
  const token = useAuthStore(state => state.token);
  const styles = useMemo(() => getStyles(Colors), []);

  // --- STATE ---
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<number[]>([]);
  const [isAnswering, setIsAnswering] = useState(false);
  const [quizHint, setQuizHint] = useState('');
  const [synonymRevealLevel, setSynonymRevealLevel] = useState(0);
  const [showSurvey, setShowSurvey] = useState(false);
  const [showResultPopup, setShowResultPopup] = useState(false);
  const [isLastAnswerCorrect, setIsLastAnswerCorrect] = useState(false);
  const [lastUserAnswerText, setLastUserAnswerText] = useState('');
  const [lastExpectedAnswerText, setLastExpectedAnswerText] = useState('');
  const [isSkipped, setIsSkipped] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [skippingVocabId, setSkippingVocabId] = useState<string | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [isSubmittingSession, setIsSubmittingSession] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [hasPlayedMinigame, setHasPlayedMinigame] = useState(false);
  // Số câu đúng/tổng thực tế (từ lastAnswerMap, không bị thổi phồng bởi reinforcement)
  const [displayCorrect, setDisplayCorrect] = useState(0);
  const [displayTotal, setDisplayTotal] = useState(0);
  const shouldShowResultOnFocusRef = useRef(false);
  const isFinishedRef = useRef(false);
  const hasExitedRef = useRef(false); // tracks when user pressed X to exit
  const removeFlaggedVocab = useVocabEditStore(state => state.removeFlaggedVocab);
  const flaggedVocabs = useVocabEditStore(state => state.flaggedVocabs);

  // Hard Word tracking: maps vocab_id -> number of times wrong in this session
  const [wrongCountMap, setWrongCountMap] = useState<Record<string, number>>({});
  // Real-time memory level tracking for UI display
  const [memoryLevelMap, setMemoryLevelMap] = useState<Record<string, number>>({});

  // === NEW LEARNING FEATURES ===
  // Streak tracking
  const [streakCount, setStreakCount] = useState(0);
  const [showStreakCelebration, setShowStreakCelebration] = useState(false);
  const [pendingStreakMilestone, setPendingStreakMilestone] = useState<number | null>(null);
  const streakMilestone = useRef(0);
  const streakAnim = useRef(new Animated.Value(0)).current;
  const firePulseAnim = useRef(new Animated.Value(1)).current;
  const xpPulseAnim = useRef(new Animated.Value(1)).current;

  // Active Recall Revealer: hide MCQ options until user consciously reveals them
  const [optionsRevealed, setOptionsRevealed] = useState(false);
  const revealTimerRef = useRef<any>(null);

  // Recovery Loop: after wrong answer, ask user to type the word once
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [recoveryTarget, setRecoveryTarget] = useState('');
  const [recoveryMeaning, setRecoveryMeaning] = useState('');
  const [recoveryType, setRecoveryType] = useState('');
  const [recoveryCorrect, setRecoveryCorrect] = useState<boolean | null>(null);
  const recoveryShakeAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const triggerSurveyShake = () => {
    Animated.sequence([
      Animated.timing(surveyShakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(surveyShakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(surveyShakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(surveyShakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  // Survey & Preview States
  const [showPreview, setShowPreview] = useState(false);
  const [showReviewSurvey, setShowReviewSurvey] = useState(false);
  const [showSurveyTransition, setShowSurveyTransition] = useState(false);
  const [uniqueVocabs, setUniqueVocabs] = useState<any[]>([]);
  const [surveyIndex, setSurveyIndex] = useState(0);
  const [surveyTypedAnswer, setSurveyTypedAnswer] = useState('');
  const [surveyHint, setSurveyHint] = useState('');
  const [surveyHintStage, setSurveyHintStage] = useState(0);
  const [isSurveyAnimating, setIsSurveyAnimating] = useState(false);
  const surveyShakeAnim = useRef(new Animated.Value(0)).current;
  const surveySlideAnim = useRef(new Animated.Value(0)).current;

  // MiniGame States
  const [showMinigame, setShowMinigame] = useState(false);
  const [selectedWords, setSelectedWords] = useState<number[]>([]);
  const [sentencePrefix, setSentencePrefix] = useState('');
  const [sentenceSuffix, setSentenceSuffix] = useState('');


  // Refs & Sound
  const sessionAnswersRef = useRef<{ vocab_id: string, is_correct: boolean }[]>([]);
  const currentEffectiveAnswerRef = useRef<string>('');
  const speakTimerRef = useRef<any>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Animation for results screen - Ranking Style
  const blob1Anim = useRef(new Animated.Value(0)).current;
  const blob2Anim = useRef(new Animated.Value(0)).current;
  const blob3Anim = useRef(new Animated.Value(0)).current;

  const actualSynonymParts = useMemo(() => {
    const q = questions[currentIndex];
    if (!q) return [];
    const rawSyn = q.synonym || '';
    const fromTarget = (q.target_word || '').includes('=') ? q.target_word.split('=').slice(1).join(', ') : '';
    const combined = [rawSyn, fromTarget].filter(Boolean).join(', ');
    // Lọc bỏ các từ tiếng Việt (có ký tự dấu) — chỉ hiển thị từ đồng nghĩa tiếng Anh
    const hasVietnamese = (s: string) => /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(s);
    return combined.split(/[=/;,]+/).map((s: string) => s.trim()).filter(s => s && !hasVietnamese(s));
  }, [questions, currentIndex]);

  const hasSynonyms = actualSynonymParts.length > 0;

  // Fire icon pulsing loop
  useEffect(() => {
    let loop: any = null;
    if (streakCount >= 5) {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(firePulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
          Animated.timing(firePulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      loop.start();
    } else {
      firePulseAnim.setValue(1);
    }
    return () => { if (loop) loop.stop(); };
  }, [streakCount]);

  useEffect(() => {
    if (isFinished) {
      const createLoop = (anim: Animated.Value, duration: number) => {
        return Animated.loop(
          Animated.sequence([
            Animated.timing(anim, { toValue: 1, duration, useNativeDriver: true }),
            Animated.timing(anim, { toValue: 0, duration, useNativeDriver: true }),
          ])
        );
      };

      const anim1 = createLoop(blob1Anim, 5000);
      const anim2 = createLoop(blob2Anim, 8000);
      const anim3 = createLoop(blob3Anim, 6500);

      anim1.start();
      anim2.start();
      anim3.start();

      const xpLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(xpPulseAnim, { toValue: 1.06, duration: 1000, useNativeDriver: true }),
          Animated.timing(xpPulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        ])
      );
      xpLoop.start();

      return () => {
        anim1.stop();
        anim2.stop();
        anim3.stop();
        xpLoop.stop();
      };
    } else {
      xpPulseAnim.setValue(1);
    }
  }, [isFinished]);

  const fetchSession = async () => {
    try {
      setLoading(true);
      setIsFinished(false);
      setCurrentIndex(0);
      setScore(0);
      setWrongCountMap({});
      sessionAnswersRef.current = [];
      let url = `${ENDPOINTS.API_URL}/vocabulary/session?`;
      const quizLimit = useSettingsStore.getState().quizLimit || 5;
      if (topicId === 'golden' || mode === 'golden_time') url += `mode=golden_time&limit=${quizLimit}`;
      else if (mode === 'review') url += `mode=review&topic_id=${topicId}&limit=${quizLimit}`;
      else url += `topic_id=${topicId}&limit=${quizLimit}${mode === 'new' ? '&mode=new' : ''}`;


      const { data } = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 60000
      });

      if (data.success) {
        let sessionQuestions = data.data;
        const isReviewSession = mode === 'review' || mode === 'golden_time' || topicId === 'golden';

        // Remove unwanted question types (always)
        sessionQuestions = sessionQuestions.filter((q: any) =>
          q.question_type !== 'listen_and_write' &&
          q.question_type !== 'fill_blank' &&
          q.question_type !== 'synonym_match' &&
          q.question_type !== 'synonym_recognition_grid'
        );


        // Initialize local memory level map
        const initialMap: any = {};
        sessionQuestions.forEach((q: any) => {
          if (q.vocab_id) initialMap[q.vocab_id] = q.memory_level || 0;
        });
        setMemoryLevelMap(initialMap);

        // === INJECT SYNONYM TYPING QUESTIONS ===
        // Thêm 1 câu synonym_typing cho mỗi từ có >= 2 đồng nghĩa
        const seenVocabsSynonym = new Set<string>();
        const synonymTypingQs: any[] = [];
        sessionQuestions.forEach((q: any) => {
          if (!q.vocab_id || seenVocabsSynonym.has(q.vocab_id)) return;
          const firstWord = (q.root_word || q.target_word || '').split('=')[0].trim();
          const rawSyns = q.synonym
            ? q.synonym.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean)
            : [];
          const fromTarget = (q.root_word || '').includes('=')
            ? q.root_word.split('=').map((s: string) => s.trim()).filter(Boolean)
            : [];
          const allSyns = [...new Set([firstWord, ...rawSyns, ...fromTarget])]
            .filter(s => s && !hasVietnameseTones(s));
          if (allSyns.length >= 2) {
            seenVocabsSynonym.add(q.vocab_id);
            synonymTypingQs.push({
              question_type: 'synonym_typing',
              vocab_id: q.vocab_id,
              target_word: q.target_word,
              native_meaning: q.native_meaning,
              synonym: q.synonym,
              synonym_list: allSyns,
              synonym_hints: generateSynonymHint(allSyns),
              question: `Viết tất cả từ có nghĩa là: "${q.native_meaning}"`,
              answer: allSyns.join(' = '),
              memory_level: q.memory_level || 0,
              pronunciation: q.pronunciation,
              image_url: q.image_url,
              type: q.type,
              example_target: q.example_target,
              example_native: q.example_native,
              description: q.description,
            });
          }
        });

        // Hợp nhất các câu hỏi
        sessionQuestions = [...sessionQuestions, ...synonymTypingQs];

        // Sắp xếp các câu hỏi theo thứ tự độ khó/vòng học (Round)
        sessionQuestions.sort((a: any, b: any) => {
          const priorityA = getQuestionPriority(a.question_type);
          const priorityB = getQuestionPriority(b.question_type);

          // Sắp xếp theo Round trước
          if (priorityA !== priorityB) return priorityA - priorityB;

          // Trong cùng Round, giữ thứ tự từ vựng nhất quán
          const idA = (a.vocab_id || '').toString();
          const idB = (b.vocab_id || '').toString();
          return idA.localeCompare(idB);
        });

        setQuestions([...sessionQuestions]);


        const seen = new Set();
        const unique: any[] = [];
        sessionQuestions.forEach((q: any) => {
          if (q.vocab_id && !seen.has(q.vocab_id)) {
            seen.add(q.vocab_id);
            const rawSynonyms = q.synonym ? q.synonym.split(/[=/;,]+/) : (q.target_word?.includes('=') ? q.target_word.split('=').slice(1) : []);
            unique.push({
              id: q.vocab_id,
              word: (q.root_word || q.target_word || '').split('=')[0].trim(),
              meaning: q.native_meaning,
              image_url: q.image_url,
              pronunciation: q.pronunciation,
              type: q.type,
              synonyms: rawSynonyms.map((s: any) => s.trim()).filter(Boolean)
            });
          }
        });

        const uniqueSliced = unique.slice(0, 50); // Increased limit to ensure all session words are shown
        setUniqueVocabs(uniqueSliced);

        if (isReviewSession && uniqueSliced.length > 0) {
          setShowReviewSurvey(true);
        } else if (!isReviewSession && uniqueSliced.length > 0) {
          setShowPreview(true);
        }
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Lỗi', 'Không thể lấy bài học.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  // Skip a word in PreviewModal — fetch a replacement vocab from API
  const handleSkipVocab = async (vocabId: string) => {
    if (skippingVocabId) return;
    setSkippingVocabId(vocabId);
    try {
      const { data } = await axios.get(
        `${ENDPOINTS.API_URL}/vocabulary/session?topic_id=${topicId}&exclude_ids=${vocabId}&limit=1`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (data.success && data.data?.length > 0) {
        const newQ = data.data[0];
        const newVocab = {
          id: newQ.vocab_id,
          word: (newQ.root_word || newQ.target_word || '').split('=')[0].trim(),
          meaning: newQ.native_meaning,
          image_url: newQ.image_url,
          pronunciation: newQ.pronunciation,
          type: newQ.type,
          synonyms: newQ.synonym ? newQ.synonym.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean) : []
        };
        // Replace in uniqueVocabs list
        setUniqueVocabs(prev => prev.map(v => v.id === vocabId ? newVocab : v));
        // Remove old vocab questions and add new ones (filtering out unwanted questions)
        const filteredNewQs = data.data.filter((q: any) =>
          q.question_type !== 'listen_and_write' &&
          q.question_type !== 'fill_blank' &&
          q.question_type !== 'synonym_match' &&
          q.question_type !== 'synonym_recognition_grid'
        );

        // Also check if we need to add a synonym_typing question for the new vocab
        const synonymTypingQs: any[] = [];
        const seenVocabsSynonym = new Set<string>();
        filteredNewQs.forEach((q: any) => {
          if (!q.vocab_id || seenVocabsSynonym.has(q.vocab_id)) return;
          const firstWord = (q.root_word || q.target_word || '').split('=')[0].trim();
          const rawSyns = q.synonym
            ? q.synonym.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean)
            : [];
          const fromTarget = (q.root_word || '').includes('=')
            ? q.root_word.split('=').map((s: string) => s.trim()).filter(Boolean)
            : [];
          const allSyns = [...new Set([firstWord, ...rawSyns, ...fromTarget])]
            .filter(s => s && !hasVietnameseTones(s));
          if (allSyns.length >= 2) {
            seenVocabsSynonym.add(q.vocab_id);
            synonymTypingQs.push({
              question_type: 'synonym_typing',
              vocab_id: q.vocab_id,
              target_word: q.target_word,
              native_meaning: q.native_meaning,
              synonym: q.synonym,
              synonym_list: allSyns,
              synonym_hints: generateSynonymHint(allSyns),
              question: `Viết tất cả từ có nghĩa là: "${q.native_meaning}"`,
              answer: allSyns.join(' = '),
              memory_level: q.memory_level || 0,
              pronunciation: q.pronunciation,
              image_url: q.image_url,
              type: q.type,
              example_target: q.example_target,
              example_native: q.example_native,
              description: q.description,
            });
          }
        });

        const finalNewQuestions = [...filteredNewQs, ...synonymTypingQs];

        setQuestions(prev => {
          const updated = [
            ...prev.filter((q: any) => q.vocab_id !== vocabId),
            ...finalNewQuestions
          ];
          return updated.sort((a: any, b: any) => {
            const priorityA = getQuestionPriority(a.question_type);
            const priorityB = getQuestionPriority(b.question_type);
            if (priorityA !== priorityB) return priorityA - priorityB;
            const idA = (a.vocab_id || '').toString();
            const idB = (b.vocab_id || '').toString();
            return idA.localeCompare(idB);
          });
        });
      }
    } catch (e) {
      console.log('Skip vocab error', e);
    } finally {
      setSkippingVocabId(null);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [topicId, mode]);

  useFocusEffect(
    useCallback(() => {
      if (shouldShowResultOnFocusRef.current) {
        // Coming back from MatchingGame — show result
        setIsTransitioning(false);
        setIsFinished(true);
        shouldShowResultOnFocusRef.current = false;
        playApplauseSound();
      } else if (hasExitedRef.current) {
        // User pressed X and came back (screen still in stack) — restart fresh
        hasExitedRef.current = false;
        fetchSession();
      }
    }, [fetchSession])
  );

  useEffect(() => {
    if (questions.length > 0) {
      const progress = (currentIndex) / questions.length;
      Animated.timing(progressAnim, {
        toValue: progress,
        duration: 400,
        useNativeDriver: false,
      }).start();

      const q = questions[currentIndex];

      // Auto-speak when moving to a new question
      if (!showPreview && !showReviewSurvey && q && (q.question_type === 'meaning_to_word' || q.question_type === 'word_to_meaning' || q.question_type === 'image_to_target_word' || q.question_type === 'recall')) {
        if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
        const wordToSpeak = q.root_word ? q.root_word : (q.answer || q.target_word);
        speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 100);
      }

      if (q && q.question_type === 'fill_blank') {
        initSentenceBuilder(q);
      }
    }
  }, [currentIndex, questions, showPreview, showReviewSurvey]);

  // Reset Active Recall state on each new question
  useEffect(() => {
    setOptionsRevealed(false);
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    // Auto-reveal after 1.5 seconds so user has time to think first
    revealTimerRef.current = setTimeout(() => setOptionsRevealed(true), 1500);
    return () => { if (revealTimerRef.current) clearTimeout(revealTimerRef.current); };
  }, [currentIndex]);


  const initSentenceBuilder = (q: any) => {
    setSelectedWords([]);
    setSentencePrefix('');
    setSentenceSuffix('');
    setTypedAnswer('');

    // Only process if there's an actual sentence
    if (!q.sentence) return;

    let sentenceToProcess = q.sentence.replace(/_{2,}/g, '____').replace(/\.{2,}/g, '____');
    const primaryAnswer = q.answer.split('=')[0].trim();
    const allCandidates: string[] = q.accepted_answers ? q.accepted_answers.map((a: string) => a.trim()) : [primaryAnswer];
    const hasBlank = sentenceToProcess.includes('____');
    let foundWordInSentence = primaryAnswer;

    if (!hasBlank) {
      let matched = false;
      // Combine target, root, and answer as candidates
      const candidates = [
        primaryAnswer,
        (q.target_word || '').split('=')[0].trim(),
        (q.root_word || '').split('=')[0].trim()
      ].filter((v, i, a) => v && a.indexOf(v) === i);

      for (const candidate of candidates) {
        if (!candidate) continue;
        const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Added 'd' for cases like refuse -> refused
        const regex = new RegExp(`\\b${escaped}(d|ed|s|es|ing|ly)?\\b`, 'i');
        const match = sentenceToProcess.match(regex);
        if (match) {
          foundWordInSentence = match[0];
          sentenceToProcess = sentenceToProcess.replace(match[0], '____');
          matched = true;
          break;
        }
      }

      // If still not matched, try a last-resort substring match
      if (!matched) {
        const lastResort = candidates[0];
        if (sentenceToProcess.toLowerCase().includes(lastResort.toLowerCase())) {
          const index = sentenceToProcess.toLowerCase().indexOf(lastResort.toLowerCase());
          foundWordInSentence = sentenceToProcess.substring(index, index + lastResort.length);
          sentenceToProcess = sentenceToProcess.substring(0, index) + '____' + sentenceToProcess.substring(index + lastResort.length);
          matched = true;
        }
      }

      if (!matched) {
        setSentencePrefix(sentenceToProcess);
        setSentenceSuffix(' (Can\'t find blank)');
      }
    }

    // Always use the root/answer word for the bank and answer check,
    // NOT the inflected form found in the sentence (e.g. user knows "wipe", not "wiped").
    const rootAnswer = q.answer.split('=')[0].trim();
    currentEffectiveAnswerRef.current = rootAnswer;

    setTypedAnswer('');

    if (sentenceToProcess.includes('____')) {
      const parts = sentenceToProcess.split('____');
      setSentencePrefix(parts[0] || '');
      setSentenceSuffix(parts[1] || '');
    }
  };



  const handleSelectOption = async (index: number) => {
    if (isAnswering || selectedOption !== null) return;
    setIsAnswering(true);
    setSelectedOption(index);
    const q = questions[currentIndex];

    // Determine what the user selected in text:
    const optionDataSelected = q.options_rich ? q.options_rich[index] : q.options[index];
    const selectedTextRaw = (typeof optionDataSelected === 'string' ? optionDataSelected : (optionDataSelected?.text || '')).replace(/[{}]/g, '');
    setLastUserAnswerText(selectedTextRaw);

    const correctIndex = q.correct_index ?? -1;
    let expectedRaw = '';

    if (correctIndex !== -1 && (q.options || q.options_rich)) {
      const expectedOptionData = q.options_rich ? q.options_rich[correctIndex] : q.options[correctIndex];
      expectedRaw = (typeof expectedOptionData === 'string' ? expectedOptionData : (expectedOptionData?.text || '')).replace(/[{}]/g, '');
    } else {
      expectedRaw = (q.answer || '').replace(/[{}]/g, '');
    }

    let isCorrect = index === q.correct_index;

    // Robust fallback: Check actual string content if the indices are misaligned due to shuffling
    if (!isCorrect) {
      const optionData = q.options_rich ? q.options_rich[index] : q.options[index];
      const selectedText = (typeof optionData === 'string' ? optionData : (optionData?.text || '')).split('=')[0].trim().toLowerCase();
      const expectedAnswerStr = expectedRaw.split('=')[0].trim().toLowerCase();

      if (selectedText && expectedAnswerStr && selectedText === expectedAnswerStr) {
        isCorrect = true;
      }
    }

    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
      const newStreak = streakCount + 1;
      setStreakCount(newStreak);

      // Real-time UI update for memory level
      if (q.vocab_id && !q.isReinforcement) {
        setMemoryLevelMap(prev => ({
          ...prev,
          [q.vocab_id]: Math.min(5, (prev[q.vocab_id] || 0) + 1)
        }));
      }
    } else {
      playFailSound();
      triggerShake();
      setStreakCount(0);
      if (q.vocab_id) {
        setWrongCountMap(prev => ({ ...prev, [q.vocab_id]: (prev[q.vocab_id] || 0) + 1 }));
      }
    }
    setLastExpectedAnswerText(expectedRaw);
    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);
    setTimeout(() => setShowResultPopup(true), 650);
    // Speak root_word if it exists for phrases/cloze, otherwise use the answer/targetPart
    const targetPart = (q.question_type === 'image_to_target_word' || q.question_type === 'fill_blank') ? q.answer.split('=')[0].trim() : q.target_word.split('=')[0].trim();
    const wordToSpeak = q.root_word ? q.root_word.split('=')[0].trim() : targetPart;

    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 680);
  };

  const handleSelectMultiOption = (index: number) => {
    if (isAnswering) return;
    setSelectedOptions(prev => prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]);
  };

  const handleMultiChoiceSubmit = async () => {
    if (isAnswering || selectedOptions.length === 0) return;
    setIsAnswering(true);
    const q = questions[currentIndex];

    // Determine what the user selected
    const selectedTexts = selectedOptions.map(idx => {
      const optData = q.options_rich ? q.options_rich[idx] : q.options[idx];
      return (typeof optData === 'string' ? optData : optData.text).replace(/[{}]/g, '');
    });
    setLastUserAnswerText(selectedTexts.join(' + '));

    let realCorrectIndices = q.correct_indices || (q.correct_index !== undefined ? [q.correct_index] : []);

    if (q.question_type === 'synonym_match') {
      const mainWord = q.target_word.split('=')[0].trim().toLowerCase();
      const synonyms = (q.synonym || '').split(/[=/;,]+/).map((s: string) => s.trim().toLowerCase()).filter(Boolean);

      const computedIndices: number[] = [];
      const opts = q.options_rich || q.options.map((t: string) => ({ text: t }));
      opts.forEach((opt: any, idx: number) => {
        const optText = (typeof opt === 'string' ? opt : opt.text).split('=')[0].trim().toLowerCase();
        if (synonyms.includes(optText)) {
          computedIndices.push(idx);
        }
      });
      if (computedIndices.length > 0) {
        realCorrectIndices = computedIndices;
      }
    }

    const sortedSelected = [...selectedOptions].sort();
    const sortedCorrect = [...realCorrectIndices].sort();
    const isCorrect = sortedSelected.length === sortedCorrect.length && sortedSelected.every((val, index) => val === sortedCorrect[index]);

    const expectedTexts = sortedCorrect.map(idx => {
      const optData = q.options_rich ? q.options_rich[idx] : q.options[idx];
      return (typeof optData === 'string' ? optData : optData.text).replace(/[{}]/g, '');
    });
    setLastExpectedAnswerText(expectedTexts.join(' + '));

    // Save for UI highlighting
    q.correct_indices = realCorrectIndices;

    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
      const newStreak = streakCount + 1;
      setStreakCount(newStreak);

    } else {
      playFailSound();
      triggerShake();
      setStreakCount(0);
      if (q.vocab_id) {
        setWrongCountMap(prev => ({ ...prev, [q.vocab_id]: (prev[q.vocab_id] || 0) + 1 }));
      }
    }
    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);
    setTimeout(() => setShowResultPopup(true), 650);
    speak(q.target_word.split('=')[0].trim());
  };

  const handleSynonymTypingSubmit = async () => {
    if (isAnswering || !typedAnswer.trim()) return;
    setIsAnswering(true);
    setLastUserAnswerText(typedAnswer);
    const q = questions[currentIndex];
    const synonymList: string[] = q.synonym_list || [];
    const normalize = (s: string) => (s || '').toLowerCase().trim().normalize('NFC')
      .replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();

    // Tách input theo dấu '=', dấu phẩy ',', hoặc dấu chấm phẩy ';'
    const userParts = typedAnswer.split(/[=,;]+/).map((p: string) => normalize(p)).filter(Boolean);

    // Kiểm tra từng synonym kỳ vọng có trong input không (fuzzy 80%+)
    const matched: string[] = [];
    const missed: string[] = [];
    synonymList.forEach((expected: string) => {
      const normExpected = normalize(expected);
      const found = userParts.some(part => {
        if (part === normExpected) return true;
        return getSimilarity(part, normExpected) >= 0.8;
      });
      if (found) matched.push(expected);
      else missed.push(expected);
    });

    const isCorrect = missed.length === 0;
    if (isCorrect) {
      setLastExpectedAnswerText(synonymList.join(' = '));
    } else {
      setLastExpectedAnswerText(
        `✅ ${matched.join(', ')}${missed.length > 0 ? ` | ❌ Thiếu: ${missed.join(', ')}` : ''}`
      );
    }

    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
      setStreakCount(s => s + 1);
      if (q.vocab_id && !q.isReinforcement) {
        setMemoryLevelMap(prev => ({ ...prev, [q.vocab_id]: Math.min(5, (prev[q.vocab_id] || 0) + 1) }));
      }
    } else {
      playFailSound();
      triggerShake();
      setStreakCount(0);
      if (q.vocab_id) setWrongCountMap(prev => ({ ...prev, [q.vocab_id]: (prev[q.vocab_id] || 0) + 1 }));
    }
    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);
    setTimeout(() => setShowResultPopup(true), 650);
    speak((q.target_word || '').split('=')[0].trim());
  };

  const handleTypingSubmit = async () => {
    if (isAnswering || !typedAnswer.trim()) return;
    setIsAnswering(true);
    setLastUserAnswerText(typedAnswer);
    const q = questions[currentIndex];
    let isCorrect = false;

    if (q.question_type === 'meaning_typing') {
      const normalize = (s: string) => (s || '').toLowerCase().trim().normalize('NFC').replace(/\u00A0/g, ' ').replace(/[.,?!:;]/g, ' ').replace(/\s+/g, ' ').trim();
      const removeAccents = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");
      
      const fuzzyVN = (s: string) => {
        let t = removeAccents(normalize(s));
        t = t.replace(/gi/g, 'd').replace(/v/g, 'd').replace(/tr/g, 'ch').replace(/s/g, 'x').replace(/gh/g, 'g').replace(/ngh/g, 'ng');
        return t;
      };

      const userClean = normalize(typedAnswer);
      const userNoTone = removeAccents(userClean);
      const userFuzzy = fuzzyVN(typedAnswer);

      const allPossibleAnswers = q.all_meanings || (q.answer || '').split(/[=,;]+/).map((p: string) => p.trim()).filter(Boolean);

      isCorrect = allPossibleAnswers.some((ans: string) => {
        const ansClean = normalize(ans);
        const ansNoTone = removeAccents(ansClean);
        const ansFuzzy = fuzzyVN(ans);

        // 1. Khớp hoàn toàn, không dấu hoặc khớp fuzzy (nhầm d/gi, s/x...)
        if (userClean === ansClean || userNoTone === ansNoTone || userFuzzy === ansFuzzy) return true;

        // 2. Một cái chứa cái kia (ví dụ "hỏng" vs "bị hỏng")
        // Chỉ áp dụng nếu chuỗi đủ dài để tránh khớp nhầm các từ cực ngắn
        if (ansClean.length > 2 && userClean.length > 2) {
          if (ansClean.includes(userClean) || userClean.includes(ansClean) ||
            ansNoTone.includes(userNoTone) || userNoTone.includes(ansNoTone)) return true;
        }

        // 3. Fuzzy match (80% similarity)
        const sim = getSimilarity(userClean, ansClean);
        if (sim >= 0.8) return true;

        // 4. Keyword based check: nếu khớp >= 65% số từ quan trọng (giảm từ 70% xuống 65%)
        const ansWords = ansClean.split(' ').filter(w => w.length > 1 && !['về', 'của', 'là', 'một', 'những', 'các', 'bị', 'được', 'lên', 'xuống', 'trong', 'ngoài'].includes(w));
        const userWords = userClean.split(' ').filter(w => w.length > 1);

        if (ansWords.length > 0 && userWords.length > 0) {
          const matchedWords = ansWords.filter(aw => userWords.some(uw => aw === uw || removeAccents(aw) === removeAccents(uw)));

          // Nếu user gõ ít từ nhưng khớp được từ khóa chính của 1 câu dài (ví dụ "chồng" trong "đặt chồng lên nhau")
          if (userWords.length <= 2 && matchedWords.length >= 1 && ansWords.length >= 3) {
            // Kiểm tra xem từ khớp có phải là từ quan trọng không (độ dài > 3 hoặc không phải hư từ)
            if (matchedWords.some(mw => mw.length >= 4)) return true;
          }

          if (matchedWords.length / ansWords.length >= 0.65) return true;
        }

        return false;
      });

      setLastExpectedAnswerText(q.answer.split('=')[0].trim());
    } else {
      // LOGIC CHO TIẾNG ANH (Recall, Image to Target, Listen and Write, Fill Blank)
      // BẮT BUỘC ĐÚNG 100% (Trừ in hoa in thường và khoảng trắng thừa)
      const normalizeEng = (s: string) => (s || '').toLowerCase().trim().normalize('NFC').replace(/\u00A0/g, ' ').replace(/[.,!?;]$/, '').replace(/\s+/g, ' ').trim();

      const userText = normalizeEng(typedAnswer);
      const targetToMatch = (q.question_type === 'fill_blank' && currentEffectiveAnswerRef.current)
        ? currentEffectiveAnswerRef.current
        : (q.answer || '').split('=')[0].trim();

      const requiredAnswer = normalizeEng(targetToMatch);

      // Kiểm tra: đúng nếu khớp với đáp án chính HOẶC bất kỳ biến thể nào trong all_variations
      const isMatchBase = userText === requiredAnswer;
      const isMatchVariation = (q.all_variations && Array.isArray(q.all_variations))
        ? q.all_variations.some((v: string) => normalizeEng(v) === userText)
        : false;

      isCorrect = isMatchBase || isMatchVariation;

      setLastExpectedAnswerText(targetToMatch);
    }
    if (isCorrect) {
      setScore(s => s + 1);
      playCorrectSound();
      const newStreak = streakCount + 1;
      setStreakCount(newStreak);

      // Real-time UI update for memory level
      if (q.vocab_id && !q.isReinforcement) {
        setMemoryLevelMap(prev => ({
          ...prev,
          [q.vocab_id]: Math.min(5, (prev[q.vocab_id] || 0) + 1)
        }));
      }
    } else {
      playFailSound();
      triggerShake();
      setStreakCount(0);
      if (q.vocab_id) {
        setWrongCountMap(prev => ({ ...prev, [q.vocab_id]: (prev[q.vocab_id] || 0) + 1 }));
      }
    }
    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);
    setTimeout(() => setShowResultPopup(true), 650);
    const targetPart = (q.question_type === 'image_to_target_word' || q.question_type === 'fill_blank') ? q.answer.split('=')[0].trim() : (q.target_word || '').split('=')[0].trim();
    const wordToSpeak = q.root_word ? q.root_word.split('=')[0].trim() : targetPart;

    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 680);
  };

  const handleSurveySubmit = () => {
    if (isSurveyAnimating || !surveyTypedAnswer.trim()) return;
    const currentVocab = uniqueVocabs[surveyIndex];
    if (!currentVocab) return;
    const normalize = (s: string) => (s || '').toLowerCase().trim().normalize('NFC').replace(/\u00A0/g, ' ').replace(/[.,!?;]$/, '').replace(/\s+/g, ' ').trim();
    const input = normalize(surveyTypedAnswer);
    const correctAnswers = [
      normalize(currentVocab.word),
      ...currentVocab.synonyms.map((s: string) => normalize(s))
    ];
    const isMatched = correctAnswers.includes(input);

    if (isMatched) {
      playCorrectSound();
      if (surveyIndex < uniqueVocabs.length - 1) {
        setIsSurveyAnimating(true);
        Animated.timing(surveySlideAnim, {
          toValue: -400,
          duration: 200,
          useNativeDriver: true
        }).start(() => {
          setSurveyIndex(prev => prev + 1);
          setSurveyTypedAnswer('');
          setSurveyHint('');
          setSurveyHintStage(0);
          surveySlideAnim.setValue(400);
          Animated.spring(surveySlideAnim, {
            toValue: 0,
            friction: 8,
            tension: 50,
            useNativeDriver: true
          }).start(() => setIsSurveyAnimating(false));
        });
      } else {
        playApplauseSound();
        setShowSurveyTransition(true);
      }
    } else {
      playFailSound();
      triggerSurveyShake();
      setIsSurveyAnimating(false);
    }
  };

  const handleShowSurveyHint = () => {
    const currentVocab = uniqueVocabs[surveyIndex];
    if (!currentVocab) return;
    const word = currentVocab.word.replace(/[{}]/g, '');
    const nextStage = (surveyHintStage + 1) % 3;
    if (nextStage === 0) {
      setSurveyHint('');
      setSurveyHintStage(0);
    } else if (nextStage === 1) {
      const hint = word.split('').map((char: string, index: number) => {
        if (char === ' ') return '  ';
        if (index === 0) return char;
        return '_';
      }).join(' ');
      setSurveyHint(hint);
      setSurveyHintStage(1);
    } else {
      setSurveyHint(word.split('').join(' '));
      setSurveyHintStage(2);
    }
  };

  const handleNextQuestion = () => {
    stopSpeech();
    if (speakTimerRef.current) clearTimeout(speakTimerRef.current);

    let willAdd = false;
    if (!isLastAnswerCorrect && !isSkipped) {
      const q = questions[currentIndex];
      setQuestions(prev => [...prev, { ...q, isReinforcement: true }]);
      willAdd = true;
    }

    proceedToNext(willAdd);
  };

  const proceedToNext = (willAdd = false) => {
    setShowResultPopup(false);
    setShowRecovery(false);
    setRecoveryAnswer('');
    setRecoveryMeaning('');
    setRecoveryType('');
    setRecoveryCorrect(null);
    setQuizHint('');
    setSynonymRevealLevel(0);
    setIsAnswering(false);

    const effectiveLength = questions.length + (willAdd ? 1 : 0);

    if (currentIndex + 1 < effectiveLength) {
      setCurrentIndex(c => c + 1);
      setSelectedOption(null);
      setSelectedOptions([]);
      setTypedAnswer('');


    } else {
      const finalScore = sessionAnswersRef.current.filter(a => a.is_correct).length;
      finishSession(finalScore);
    }
  };

  const handleRecoverySubmit = () => {
    const normalize = (s: string) => (s || '').toLowerCase().trim().normalize('NFC').replace(/\u00A0/g, ' ').replace(/[.,!?;]$/, '').replace(/\s+/g, ' ').trim();
    const clean = normalize(recoveryAnswer);
    const target = normalize(recoveryTarget);
    const isOk = clean === target;
    setRecoveryCorrect(isOk);
    if (isOk) {
      playCorrectSound();
      setTimeout(() => proceedToNext(), 700);
    } else {
    }
  };

  const finishSession = async (finalScore?: number) => {
    setIsTransitioning(true);
    // 1. Chuẩn bị dữ liệu — chỉ lấy kết quả cuối cùng của mỗi từ (loại bỏ reinforcement)
    const lastAnswerMap = new Map<string, boolean>();
    sessionAnswersRef.current.forEach(a => {
      // Luôn ghi đè: nếu từ xuất hiện nhiều lần, lấy lần trả lời gần nhất
      lastAnswerMap.set(a.vocab_id, a.is_correct);
    });

    const deduplicatedWords = Array.from(lastAnswerMap.entries()).map(([vocab_id, is_correct]) => ({
      vocab_id,
      is_correct_overall: is_correct
    }));

    // Tính số câu đúng/tổng THỰC TẾ (không bị thổi phồng bởi reinforcement)
    const uniqueTotal = lastAnswerMap.size;
    const uniqueCorrect = Array.from(lastAnswerMap.values()).filter(Boolean).length;
    setDisplayCorrect(uniqueCorrect);
    setDisplayTotal(uniqueTotal);

    const totalCorrect = uniqueCorrect;

    // 2. Tính XP NGAY tại frontend — không đợi server để tránh mất XP khi Render cold-start
    const localPointsEarned = mode !== 'review' && totalCorrect > 0
      ? totalCorrect * 2  // 2 XP mỗi câu đúng (= POINTS.QUIZ_CORRECT trên server)
      : 0;
    setPointsEarned(localPointsEarned);

    // 3. Submit lên server trong background với retry
    const performSubmitWithRetry = async (retries = 3) => {
      setSubmitError(false);
      for (let i = 0; i < retries; i++) {
        try {
          const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/session/submit`, {
            total_correct: totalCorrect,
            words: deduplicatedWords,
            mode
          }, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 60000
          });

          if (res.data?.success && typeof res.data?.data?.points_earned === 'number') {
            setPointsEarned(res.data.data.points_earned);
          }
          setSubmitError(false);
          console.log('Submit session success');
          return true;
        } catch (error: any) {
          console.error(`Submit attempt ${i + 1} failed:`, error.message);
          if (i === retries - 1) setSubmitError(true);
          // Wait before retry (exponential-ish backoff)
          await new Promise(resolve => setTimeout(resolve, (i + 1) * 2000));
        }
      }
      return false;
    };

    // Gọi submit nhưng không await nó để navigation được ngay
    performSubmitWithRetry();


    // 4. CHUYỂN MÀN HÌNH NGAY LẬP TỨC
    if (!hasPlayedMinigame && questions.length > 0) {
      setHasPlayedMinigame(true);
      shouldShowResultOnFocusRef.current = true;
      setIsFinished(false);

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
      setIsTransitioning(false);
      setIsFinished(true);
      playApplauseSound();
    }
  };

  const handleEditVocab = (vocab: any) => {
    navigation.navigate('EditVocab', {
      vocabId: vocab.id,
      topicId: vocab.topic_id || topicId,
      initialData: {
        targetWord: vocab.target_word,
        nativeMeaning: vocab.native_meaning,
        type: vocab.type,
        pronunciation: vocab.pronunciation,
        exampleTarget: vocab.example_target,
        exampleNative: vocab.example_native,
        imageUrl: vocab.image_url,
        description: vocab.description,
      }
    });
  };

  const handleFinish = () => {
    stopSpeech();
    // Quay về màn hình gốc của Learn tab trước để giải phóng QuizScreen
    navigation.navigate('VocabLearn');
    // Sau đó chuyển sang tab Home
    navigation.navigate('Main', { screen: 'Home' });
  };

  if (isFinished) {
    const scale1 = blob1Anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] });
    const scale2 = blob2Anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] });
    const move1 = blob3Anim.interpolate({ inputRange: [0, 1], outputRange: [0, 20] });

    return (
      <View style={[styles.container, { backgroundColor: '#FFF', overflow: 'hidden' }]}>
        {/* Decorative Background Elements (Light/Colorful) */}
        <View style={{ position: 'absolute', top: -100, right: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: Colors.secondary + '15' }} />
        <View style={{ position: 'absolute', bottom: -50, left: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: Colors.primary + '10' }} />

        <View style={[styles.resultContainer, { paddingHorizontal: 24, paddingTop: 10 }]}>
          {isSubmittingSession ? (
            <View style={{ alignItems: 'center' }}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={[styles.resultTitle, { marginTop: 20, color: Colors.primary }]}>Đang hoàn tất...</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center', width: '100%' }}>
              {/* Mascot Image */}
              <Image 
                source={require('../../../../assets/avtcongratulation.png')} 
                style={{ width: 220, height: 220, marginBottom: -25 }} 
                resizeMode="contain" 
              />

              <View style={[styles.glassCard, { 
                backgroundColor: '#FFF', 
                borderColor: '#F1F5F9',
                shadowColor: '#000',
                shadowOpacity: 0.1,
                padding: 24,
                elevation: 10
              }]}>
                <View style={{
                  backgroundColor: '#FFFBEB',
                  padding: 18,
                  borderRadius: 40,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#FEF3C7'
                }}>
                  <Ionicons name="trophy" size={50} color="#FFD700" />
                </View>

                <Text style={[styles.resultTitle, { color: '#1E293B', fontSize: 22 }]}>Hoàn thành xuất sắc!</Text>
                <Text style={[styles.resultScore, { color: '#64748B' }]}>Bạn đã đúng {displayCorrect}/{displayTotal} câu hỏi</Text>

                {pointsEarned >= 0 && (
                  <Animated.View style={{ transform: [{ scale: xpPulseAnim }], width: '100%', alignItems: 'center' }}>
                    <TouchableOpacity 
                      onPress={handleFinish}
                      style={{
                        backgroundColor: Colors.secondary,
                        paddingHorizontal: 36,
                        paddingVertical: 14,
                        borderRadius: 20,
                        marginTop: 24,
                        borderWidth: 1,
                        borderBottomWidth: 5,
                        borderColor: '#D97706',
                        minWidth: 180,
                        alignItems: 'center'
                      }}
                    >
                      <Text style={{ color: '#1A1A1A', fontWeight: '900', fontSize: 24 }}>
                        {pointsEarned > 0 ? `+${pointsEarned} XP` : 'TIẾP TỤC'}
                      </Text>
                    </TouchableOpacity>
                  </Animated.View>
                )}
              </View>
            </View>
          )}
        </View>
      </View>
    );
  }





  if (isTransitioning) return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <SunFlowerLoading size={110} message="Đang lưu kết quả..." />
    </View>
  );

  if (loading) return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <SunFlowerLoading size={120} message="Đang chuẩn bị bài học..." />
    </View>
  );


  if (showSurveyTransition) {
    return (
      <View style={[styles.container, { backgroundColor: '#FFF', overflow: 'hidden' }]}>
        <View style={{ position: 'absolute', top: -100, right: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: Colors.secondary + '15' }} />
        <View style={{ position: 'absolute', bottom: -50, left: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: Colors.primary + '10' }} />

        <View style={[styles.resultContainer, { paddingHorizontal: 24, paddingTop: 10 }]}>
          <View style={{ alignItems: 'center', width: '100%' }}>
            <Image 
              source={require('../../../../assets/avtcongratulation.png')} 
              style={{ width: 220, height: 220, marginBottom: -25 }} 
              resizeMode="contain" 
            />

            <View style={[styles.glassCard, { 
              backgroundColor: '#FFF', 
              borderColor: '#F1F5F9',
              shadowColor: '#000',
              shadowOpacity: 0.1,
              padding: 24,
              elevation: 10
            }]}>
              <View style={{
                backgroundColor: '#EFF6FF',
                padding: 18,
                borderRadius: 40,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: '#DBEAFE'
              }}>
                <Ionicons name="rocket" size={50} color="#3B82F6" />
              </View>

              <Text style={[styles.resultTitle, { color: '#1E293B', fontSize: 22, textAlign: 'center' }]}>Khảo sát hoàn tất!</Text>
              <Text style={[styles.resultScore, { color: '#64748B', textAlign: 'center', paddingHorizontal: 10 }]}>Tuyệt vời! Bạn đã khởi động xong, bắt đầu làm bài nhé?</Text>

              <View style={{ width: '100%', alignItems: 'center', marginTop: 10 }}>
                <TouchableOpacity 
                  onPress={() => {
                    setShowSurveyTransition(false);
                    setShowReviewSurvey(false);
                  }}
                  style={{
                    backgroundColor: Colors.secondary,
                    paddingHorizontal: 36,
                    paddingVertical: 18,
                    borderRadius: 30,
                    width: '100%',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderBottomWidth: 5,
                    borderColor: '#D97706',
                    marginTop: 10
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={{ color: '#1A1A1A', fontWeight: '900', fontSize: 20 }}>
                    BẮT ĐẦU NGAY
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (showReviewSurvey) return (
    <SurveyModal
      uniqueVocabs={uniqueVocabs}
      surveyIndex={surveyIndex}
      surveyTypedAnswer={surveyTypedAnswer}
      setSurveyTypedAnswer={setSurveyTypedAnswer}
      surveyHint={surveyHint}
      surveyShakeAnim={surveyShakeAnim}
      surveySlideAnim={surveySlideAnim}
      handleSurveySubmit={handleSurveySubmit}
      handleShowSurveyHint={handleShowSurveyHint}
      isSurveyAnimating={isSurveyAnimating}
      Colors={Colors}
      styles={styles}
    />
  );

  if (showPreview) return (
    <PreviewModal
      uniqueVocabs={uniqueVocabs}
      speak={speak}
      onStart={() => setShowPreview(false)}
      onSkipVocab={handleSkipVocab}
      skippingVocabId={skippingVocabId}
      insets={insets}
      Colors={Colors}
      styles={styles}
    />
  );

  const currentQ = questions[currentIndex];
  if (!currentQ) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      </View>
    );
  }

  const isTypingMode = currentQ.question_type === 'meaning_to_word' || currentQ.question_type === 'image_to_target_word' || currentQ.question_type === 'fill_blank' || currentQ.question_type === 'recall' || currentQ.question_type === 'meaning_typing' || currentQ.question_type === 'synonym_typing';
  const isSynonymTypingMode = currentQ.question_type === 'synonym_typing';

  const hasOptions = currentQ.options && currentQ.options.length > 0;
  const isSynonymMode = currentQ.question_type === 'synonym_match' || currentQ.question_type === 'synonym_recognition_grid';
  const isRecallMode = currentQ.question_type === 'recall';

  const isTypingMeaning = (currentQ.question_type === 'word_to_meaning' || currentQ.question_type === 'recall') &&
    (currentQ.answer === currentQ.native_meaning);

  const shouldShowSynonyms = !isSynonymMode && !hasOptions && !showReviewSurvey;


  const memLevel = currentQ.vocab_id ? (memoryLevelMap[currentQ.vocab_id] ?? currentQ.memory_level ?? 0) : 0;
  const memLevelConfig = [
    { emoji: '🌱', label: 'Mới học', color: '#10B981', bg: '#F0FDF4' },
    { emoji: '🌿', label: 'Đang nhớ', color: '#059669', bg: '#F0FDF4' },
    { emoji: '🌳', label: 'Khá nhớ', color: '#047857', bg: '#F0FDF4' },
    { emoji: '⭐', label: 'Thuộc tốt', color: '#D97706', bg: '#FFFBEB' },
    { emoji: '🏆', label: 'Thành thạo', color: '#B45309', bg: '#FFFBEB' },
    { emoji: '💎', label: 'Xuất sắc', color: '#7C3AED', bg: '#F5F3FF' },
  ][Math.min(memLevel, 5)];



  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={{ flex: 1, transform: [{ translateX: shakeAnim }] }}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ marginRight: 15 }}>
              <HeaderButton
                type="close"
                onPress={() => { stopSpeech(); hasExitedRef.current = true; navigation.goBack(); }}
              />
            </View>

            <View style={styles.progressBarOuter}>
              <View style={[
                styles.progressBarBg,
                {
                  borderColor: Colors.secondary,
                  borderWidth: 2,
                  backgroundColor: '#FFFDE7',
                  height: 16,
                  borderRadius: 12,
                  shadowColor: Colors.secondary,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  elevation: 4
                }
              ]}>
                <Animated.View style={[
                  styles.progressBarFill,
                  {
                    width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                    backgroundColor: Colors.secondary,
                    borderRadius: 12
                  }
                ]}>
                    <Animated.View style={{
                      position: 'absolute',
                      right: -15,
                      top: -14,
                      zIndex: 30,
                      flexDirection: 'row',
                      alignItems: 'center',
                      transform: [{ scale: firePulseAnim }]
                    }}>
                      <Image 
                        source={require('../../../../assets/avtsunflower.png')} 
                        style={{ width: 34, height: 34 }} 
                        resizeMode="contain" 
                      />
                    </Animated.View>
                </Animated.View>
              </View>
            </View>

            {/* Padding for symmetry */}
            <View style={{ width: 10 }} />
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
            {/* Question Header & Image */}
            <View style={styles.questionContainer}>

              {/* === BADGE ROW: Memory Level + Hard Word + Streak === */}



              {currentQ.image_url && currentQ.image_url.startsWith('http') && currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'meaning_typing' ? (
                <View style={{ width: '100%', alignItems: 'center' }}>
                  <Image source={{ uri: currentQ.image_url }} style={styles.qImage} resizeMode="cover" />
                </View>
              ) : (
                <View style={{ height: 10 }} />
              )}

              {/* Global Instruction for Meaning Typing */}
              {currentQ.question_type === 'meaning_typing' && (
                <View style={{ width: '100%', alignItems: 'center', marginTop: 10, marginBottom: 5 }}>
                  <Text style={{ fontSize: 18, fontWeight: '900', color: '#D97706', textTransform: 'uppercase', letterSpacing: 2 }}>
                    Dịch từ này
                  </Text>
                </View>
              )}

              {/* Question text row */}
              {currentQ.question_type === 'meaning_typing' ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingHorizontal: 12 }}>
                  <Image
                    source={require('../../../../assets/pointright.png')}
                    style={{ width: 150, height: 170, borderRadius: 20, backgroundColor: 'transparent', marginLeft: -10 }}
                    resizeMode="contain"
                  />
                  <View style={{
                    flex: 1,
                    backgroundColor: '#FFF',
                    borderRadius: 20,
                    borderWidth: 2,
                    borderColor: '#E2E8F0',
                    padding: 16,
                    marginLeft: 15,
                    position: 'relative',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 5,
                    elevation: 2
                  }}>
                    {/* Triangle for speech bubble */}
                    <View style={{
                      position: 'absolute',
                      left: -8,
                      top: '40%',
                      width: 0,
                      height: 0,
                      borderTopWidth: 6,
                      borderTopColor: 'transparent',
                      borderBottomWidth: 6,
                      borderBottomColor: 'transparent',
                      borderRightWidth: 8,
                      borderRightColor: '#E2E8F0'
                    }} />

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Text style={{ fontSize: 26, fontWeight: '900', color: Colors.primary }}>{currentQ.target_word}</Text>
                      {currentQ.type ? (
                        <View style={{ backgroundColor: Colors.primary + '15', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ color: Colors.primary, fontSize: 13, fontWeight: '800', fontStyle: 'italic' }}>{currentQ.type}</Text>
                        </View>
                      ) : null}
                      <TouchableOpacity onPress={() => speak(currentQ.target_word)}>
                        <Ionicons name="volume-high" size={20} color={Colors.primary} />
                      </TouchableOpacity>
                    </View>

                    {/* Synonyms inside bubble */}
                    {actualSynonymParts.length > 0 && (
                      <View style={{ marginTop: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                        <Text style={{ fontSize: 12, color: '#94A3B8', fontWeight: '700' }}>≈ </Text>
                        {actualSynonymParts.slice(0, 3).map((s: string, idx: number) => (
                          <TouchableOpacity key={idx} onPress={() => speak(s)}>
                            <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '600', textDecorationLine: 'underline' }}>
                              {s}{idx < Math.min(actualSynonymParts.length, 3) - 1 ? ',' : ''}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              ) : (
                <>
                  {currentQ.question_type !== 'fill_blank' &&
                    currentQ.question_type !== 'synonym_match' &&
                    currentQ.question_type !== 'word_to_meaning' &&
                    currentQ.question_type !== 'synonym_recognition_grid' &&
                    currentQ.question &&
                    !currentQ.question.includes('Gõ từ tiếng Anh') &&
                    !currentQ.question.includes('Hoàn thành cụm từ') && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: 5 }}>
                        <Text style={[
                          (!currentQ.image_url || !currentQ.image_url.startsWith('http')) ? styles.noImageQuestionText : styles.questionText,
                          { flexShrink: 1, textAlign: 'center' }
                        ]}>
                          {currentQ.question}
                        </Text>
                      </View>
                    )}
                </>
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
                    <Text style={styles.wordShowcaseHint}>Chọn nghĩa đúng</Text>
                  </View>
                  <TouchableOpacity style={styles.wordShowcaseAudioBtn} onPress={() => speak(currentQ.target_word)}>
                    <Ionicons name="volume-high" size={26} color={Colors.primary} />
                  </TouchableOpacity>
                </View>
              ) : null}

              {currentQ.question_type === 'synonym_recognition_grid' ? (
                <View style={[styles.mcqHeader, { paddingVertical: 20, paddingHorizontal: 20, backgroundColor: Colors.primary + '08', borderRadius: 24, borderBottomWidth: 1, borderBottomColor: Colors.primary + '15', marginBottom: 10 }]}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 10, opacity: 0.7, textAlign: 'center' }}>Chọn các từ phù hợp với nghĩa:</Text>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: '#D97706', textAlign: 'center', marginBottom: 4, lineHeight: 30 }}>
                    {currentQ.native_meaning}
                  </Text>
                </View>
              ) : null}

              {/* Consolidated Hint Card */}
              {currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'meaning_typing' && !isSynonymMode && !isSynonymTypingMode &&
                (currentQ.native_meaning || (shouldShowSynonyms && hasSynonyms) || currentQ.pronunciation) &&
                !(currentQ.question_type === 'fill_blank' && !hasSynonyms) ? (
                <View style={currentQ.question_type === 'fill_blank' ? { marginTop: 8, marginBottom: 0 } : [styles.hintBlock, { marginTop: 15, flexDirection: 'row', alignItems: 'center' }]}>
                  <View style={{ flex: currentQ.question_type === 'fill_blank' ? 0 : 1, width: currentQ.question_type === 'fill_blank' ? '100%' : 'auto', paddingRight: 0 }}>
                    {currentQ.native_meaning && currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'fill_blank' && currentQ.question_type !== 'meaning_typing' && (
                      <View style={[styles.nativeMeaningContainer, { marginBottom: 8 }]}>
                        <Text style={styles.nativeMeaning}>
                          <Text style={{ fontWeight: '800', color: '#64748B', fontSize: 14 }}>VNese : </Text>
                          {isTypingMeaning ? '???' : currentQ.native_meaning}
                          {currentQ.type ? (
                            <Text style={{ color: '#64748B', fontWeight: '500', fontSize: 14 }}> ({currentQ.type})</Text>
                          ) : null}
                        </Text>
                      </View>
                    )}

                    {shouldShowSynonyms && (!!currentQ.synonym || currentQ.target_word?.includes('=')) && (
                      <View style={currentQ.question_type === 'fill_blank' ? { marginBottom: 12 } : {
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
                          <Text style={{ fontSize: 11, fontWeight: '800', color: currentQ.question_type === 'fill_blank' ? '#64748B' : '#92400E', textTransform: 'uppercase', letterSpacing: 1 }}>≈ Từ đồng nghĩa</Text>
                        </View>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, justifyContent: 'flex-start' }}>
                          {actualSynonymParts.map((s: string, i: number) => (
                            <TouchableOpacity 
                              key={i} 
                              onPress={() => speak(s)}
                              style={{
                                backgroundColor: Colors.secondary,
                                paddingHorizontal: 12,
                                paddingVertical: 5,
                                borderRadius: 20,
                                shadowColor: '#D97706',
                                shadowOffset: { width: 0, height: 1 },
                                shadowOpacity: 0.3,
                                shadowRadius: 3,
                                elevation: 2,
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 4
                              }}
                            >
                              <Ionicons name="volume-medium" size={12} color="#000" />
                              <Text style={{ fontSize: 14, color: '#000', fontWeight: '800', letterSpacing: 0.3 }}>{s}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    )}

                    {/* Pronunciation & Audio (Hidden in fill_blank to increase difficulty) */}
                    {currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'fill_blank' && currentQ.question_type !== 'synonym_recognition_grid' && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: (currentQ.example_target || currentQ.sentence || currentQ.sentence_vi) ? 10 : 0 }}>
                        <TouchableOpacity
                          onPress={() => speak(currentQ.target_word)}
                          style={{ padding: 8, backgroundColor: '#FFF', borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 8 }}
                        >
                          <Ionicons name="volume-medium" size={18} color={Colors.primary} />
                        </TouchableOpacity>
                        <View style={{ marginLeft: 12, flex: 1, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <View>
                            <Text style={{ fontSize: 11, color: '#A0522D', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 1 }}>Phát âm:</Text>
                            <Text style={[styles.popupPronun, { marginLeft: 0, color: '#5D4037', fontWeight: '600' }]}>
                              {currentQ.pronunciation ? currentQ.pronunciation.split('=')[0].trim() : '/.../'}
                            </Text>
                          </View>
                        </View>
                      </View>
                    )}

                  </View>

                  {(currentQ.image_url && currentQ.image_url.startsWith('http') && currentQ.question_type === 'fill_blank' && hasSynonyms && false) ? (
                    <View style={{ marginLeft: 4 }}>
                      <Image
                        source={{ uri: currentQ.image_url }}
                        style={{ width: 85, height: 85, borderRadius: 14, backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#E2E8F0' }}
                        resizeMode="cover"
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* Input Area */}
            {isTypingMode ? (
              <View style={styles.typingSection}>
                {/* ===== SYNONYM TYPING MODE ===== */}
                {isSynonymTypingMode ? (
                  <View>
                    {/* Header */}
                    <View style={{ backgroundColor: '#F0FDF4', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1.5, borderColor: '#86EFAC' }}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: '#16A34A', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Các từ gợi ý:</Text>
                      <Text style={{ fontSize: 16, fontWeight: '700', color: '#15803D', fontFamily: 'monospace', lineHeight: 26 }}>
                        {getDynamicSynonymHint(currentQ.synonym_list, synonymRevealLevel)}
                      </Text>
                    </View>

                    {/* Format instruction */}
                    <Text style={{ fontSize: 12, color: '#94A3B8', fontWeight: '600', marginBottom: 8, textAlign: 'center' }}>
                      Nhập các từ cách nhau bằng dấu  <Text style={{ fontWeight: '900', color: '#64748B' }}>=</Text>
                    </Text>

                    {/* Input & Hint Button */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                      <View style={[styles.inputWrapper, { flex: 1, marginTop: 0 }]}>
                        <TextInput
                          style={styles.typingInput}
                          placeholder="Từ 1 = Từ 2 = ..."
                          placeholderTextColor="#CBD5E1"
                          value={typedAnswer}
                          onChangeText={setTypedAnswer}
                          autoCapitalize="none"
                          autoCorrect={false}
                          autoFocus
                          onSubmitEditing={handleSynonymTypingSubmit}
                        />
                      </View>
                      <TouchableOpacity
                        style={{
                          marginLeft: 12,
                          width: 64,
                          height: 64,
                          borderRadius: 20,
                          backgroundColor: synonymRevealLevel === 0 ? '#FFFBEB' : '#FEF3C7',
                          justifyContent: 'center',
                          alignItems: 'center',
                          borderWidth: 1.5,
                          borderColor: synonymRevealLevel === 0 ? '#FEF3C7' : '#FDE68A',
                          position: 'relative'
                        }}
                        onPress={() => {
                          const maxLevel = (currentQ.synonym_list || []).length;
                          if (synonymRevealLevel < maxLevel) {
                            setSynonymRevealLevel(prev => prev + 1);
                          }
                        }}
                        disabled={isAnswering}
                      >
                        <Ionicons
                          name={synonymRevealLevel === 0 ? "bulb-outline" : "eye-outline"}
                          size={28}
                          color={synonymRevealLevel === 0 ? "#D97706" : "#B45309"}
                        />
                        {(currentQ.synonym_list || []).length > 0 && (
                          <View style={{
                            position: 'absolute',
                            top: -6,
                            right: -6,
                            backgroundColor: synonymRevealLevel === (currentQ.synonym_list || []).length ? '#94A3B8' : '#EF4444',
                            borderRadius: 10,
                            minWidth: 20,
                            height: 20,
                            justifyContent: 'center',
                            alignItems: 'center',
                            paddingHorizontal: 4,
                            borderWidth: 1.5,
                            borderColor: '#FFF'
                          }}>
                            <Text style={{ color: '#FFF', fontSize: 10, fontWeight: '900' }}>
                              {synonymRevealLevel}/{(currentQ.synonym_list || []).length}
                            </Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    </View>

                    {/* Submit */}
                    <TouchableOpacity
                      style={[styles.submitTypingBtn, !typedAnswer.trim() && styles.submitTypingBtnDisabled]}
                      onPress={handleSynonymTypingSubmit}
                      disabled={isAnswering || !typedAnswer.trim()}
                    >
                      {isAnswering
                        ? <ActivityIndicator color="#fff" />
                        : <Text style={[styles.submitTypingText, !typedAnswer.trim() && styles.submitTypingTextDisabled]}>Kiểm tra đồng nghĩa</Text>}
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                {currentQ.question_type === 'fill_blank' ? (
                  <View style={styles.sentenceBuilderContainer}>
                    <Text style={styles.sentenceViMain}>
                      {currentQ.sentence_vi || currentQ.example_native}
                    </Text>

                    <View style={[styles.sentenceResultArea, { padding: 16, justifyContent: 'center', alignItems: 'center' }]}>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}>
                        {sentencePrefix.split(' ').map((word: string, i: number) => (
                          <Text key={`pre-${i}`} style={[styles.wordChipText, { color: Colors.text, marginRight: 4, marginBottom: 4 }]}>
                            {word}
                          </Text>
                        ))}

                        <TextInput
                          style={[
                            styles.targetBlank,
                            typedAnswer ? styles.targetBlankFilled : null,
                            isAnswering && isLastAnswerCorrect && styles.targetBlankCorrect,
                            isAnswering && !isLastAnswerCorrect && styles.targetBlankWrong,
                            { fontSize: 18, fontWeight: '800', color: Colors.primary, textAlign: 'center', paddingHorizontal: 12 }
                          ]}
                          value={typedAnswer}
                          onChangeText={setTypedAnswer}
                          placeholder="....."
                          placeholderTextColor="#94A3B8"
                          autoCapitalize="none"
                          autoCorrect={false}
                          onSubmitEditing={handleTypingSubmit}
                          autoFocus={true}
                        />

                        {sentenceSuffix.split(' ').map((word: string, i: number) => (
                          <Text key={`post-${i}`} style={[styles.wordChipText, { color: sentenceSuffix.includes("Can't find blank") ? '#EF4444' : Colors.text, marginRight: 4, marginBottom: 4 }]}>
                            {word}
                          </Text>
                        ))}
                      </View>
                    </View>

                  </View>
                ) : (
                  <>
                    {quizHint ? (
                      <View style={styles.inlineHintBox}>
                        <Text style={styles.inlineHintText}>{quizHint}</Text>
                      </View>
                    ) : null}

                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
                      <View style={[styles.inputWrapper, { flex: 1, marginTop: 0 }]}>
                        <TextInput
                          style={styles.typingInput}
                          placeholder="Câu trả lời"
                          placeholderTextColor="#CBD5E1"
                          value={typedAnswer}
                          onChangeText={setTypedAnswer}
                          autoCapitalize="none"
                          autoCorrect={false}
                          onSubmitEditing={handleTypingSubmit}
                        />
                      </View>
                      {currentQ.question_type !== 'recall' && (
                        <TouchableOpacity
                          style={{
                            marginLeft: 12,
                            width: 64,
                            height: 64,
                            borderRadius: 20,
                            backgroundColor: !quizHint ? '#FFFBEB' : '#FEF3C7',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderWidth: 1.5,
                            borderColor: !quizHint ? '#FEF3C7' : '#FDE68A'
                          }}
                          onPress={() => {
                            const fullWord = (currentQ.ai_target || currentQ.answer.split('=')[0].trim());
                            const hintLength = Math.ceil(fullWord.length / 3);
                            const revealed = fullWord.slice(0, hintLength);
                            setQuizHint(revealed + ' ___');
                          }}
                        >
                          <Ionicons
                            name={!quizHint ? "bulb-outline" : "eye-outline"}
                            size={28}
                            color={!quizHint ? "#D97706" : "#B45309"}
                          />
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
                  </>
                )}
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
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}>
                          <Text
                            style={[
                              styles.gridOptionText,
                              (isWrongOpt || isCorrectOpt) ? { color: isCorrectOpt ? '#000' : '#DC2626' } : { color: '#1E293B' },
                              { fontSize: 16, fontWeight: '800', textAlign: 'center', flex: 1 }
                            ]}
                            numberOfLines={2}
                          >
                            {optText.split('=')[0].trim()}
                          </Text>

                          {(isCorrectOpt || isWrongOpt) && (
                            <View style={{ marginLeft: 12 }}>
                              <Ionicons name={isCorrectOpt ? "checkmark-circle" : "close-circle"} size={24} color={isCorrectOpt ? "#000" : "#DC2626"} />
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <>
                  {currentQ.question_type === 'synonym_recognition_grid' ? (
                    <View style={styles.synonymGrid}>
                      {currentQ.options.map((opt: string, idx: number) => {
                        const isSelected = selectedOptions.includes(idx);
                        let cardStyle: any = styles.synonymGridCard;
                        let textStyle: any = styles.synonymGridCardText;

                        if (isSelected) {
                          cardStyle = [styles.synonymGridCard, styles.synonymGridCardSelected];
                        }

                        if (isAnswering) {
                          const isCorrect = currentQ.correct_indices?.includes(idx);
                          if (isCorrect) {
                            cardStyle = [styles.synonymGridCard, styles.synonymGridCardCorrect];
                            textStyle = [styles.synonymGridCardText, styles.synonymGridCardTextWhite];
                          } else if (isSelected) {
                            cardStyle = [styles.synonymGridCard, styles.synonymGridCardWrong];
                            textStyle = [styles.synonymGridCardText, styles.synonymGridCardTextWhite];
                          }
                        }

                        return (
                          <TouchableOpacity
                            key={idx}
                            style={cardStyle}
                            activeOpacity={0.7}
                            onPress={() => handleSelectMultiOption(idx)}
                            disabled={isAnswering}
                          >
                            {isSelected && !isAnswering && (
                              <View style={{ position: 'absolute', top: 8, right: 8 }}>
                                <Ionicons name="checkmark-circle" size={18} color="#2563EB" />
                              </View>
                            )}
                            {isAnswering && (isSelected || currentQ.correct_indices?.includes(idx)) && (
                              <View style={{ position: 'absolute', top: 8, right: 8 }}>
                                <Ionicons
                                  name={currentQ.correct_indices?.includes(idx) ? "checkmark-circle" : "close-circle"}
                                  size={18}
                                  color={currentQ.correct_indices?.includes(idx) ? "#2563EB" : "#DC2626"}
                                />
                              </View>
                            )}
                            <Text style={textStyle}>{opt}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  ) : (
                    <View style={{ position: 'relative' }}>
                      {!optionsRevealed && !isAnswering && selectedOption === null && (
                        <TouchableOpacity
                          activeOpacity={0.9}
                          onPress={() => {
                            if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
                            setOptionsRevealed(true);
                          }}
                          style={{
                            position: 'absolute',
                            top: 0, left: 24, right: 24, bottom: 0,
                            backgroundColor: 'rgba(255,255,255,0.95)',
                            zIndex: 10,
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 24,
                            borderWidth: 2,
                            borderColor: Colors.primary + '50',
                          }}
                        >
                          <View style={{ backgroundColor: Colors.primary + '15', padding: 16, borderRadius: 40, marginBottom: 12 }}>
                            <Ionicons name="bulb-outline" size={36} color={Colors.primary} />
                          </View>
                          <Text style={{ fontSize: 17, fontWeight: '800', color: '#1E293B', textAlign: 'center', marginBottom: 6 }}>
                            Nghĩ đáp án trước khi xem!
                          </Text>
                          <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748B', textAlign: 'center' }}>
                            (Chạm để hiện hoặc đợi 1.5s)
                          </Text>
                        </TouchableOpacity>
                      )}
                      <View
                        style={[styles.optionsContainer, !optionsRevealed && !isAnswering && selectedOption === null && { opacity: 0.15 }]}
                        pointerEvents={!optionsRevealed && !isAnswering && selectedOption === null ? "none" : "auto"}
                      >
                        {(currentQ.options_rich || currentQ.options.map((t: string) => ({ text: t, image_url: null }))).map((opt: any, idx: number) => {
                          const optText = typeof opt === 'string' ? opt : opt.text;
                          const optImg = typeof opt === 'string' ? null : opt.image_url;

                          const isSynonymModeLocal = currentQ.question_type === 'synonym_match' || currentQ.question_type === 'synonym_recognition_grid';
                          let btnStyle: any = styles.optionBtn;
                          let textStyle: any = styles.optionText;

                          if (isSynonymModeLocal) {
                            const isSelected = selectedOptions.includes(idx);
                            if (isSelected) {
                               btnStyle = [styles.optionBtn, { borderColor: Colors.secondary, borderWidth: 2, backgroundColor: Colors.secondary + '20' }];
                            }

                            if (isAnswering) {
                              const isCorrect = currentQ.correct_indices?.includes(idx);
                              if (isCorrect) {
                                btnStyle = [styles.optionBtn, styles.optionCorrect];
                                textStyle = [styles.optionText, { color: '#FFFFFF' }];
                              } else if (isSelected) {
                                btnStyle = [styles.optionBtn, styles.optionWrong];
                                textStyle = [styles.optionText, styles.optionTextWhite];
                              }
                            }
                          } else {
                            if (selectedOption !== null) {
                              let isCurrentCorrect = (idx === currentQ.correct_index);

                              // Text match fallback
                              if (!isCurrentCorrect) {
                                const selectedTextTrimmed = optText.split('=')[0].trim().toLowerCase();
                                const expectedAnswerTrimmed = (currentQ.answer || '').split('=')[0].trim().toLowerCase();
                                if (selectedTextTrimmed && expectedAnswerTrimmed && selectedTextTrimmed === expectedAnswerTrimmed) {
                                  isCurrentCorrect = true;
                                }
                              }

                              if (isCurrentCorrect) {
                                btnStyle = [styles.optionBtn, styles.optionCorrect];
                                textStyle = [styles.optionText, { color: '#FFFFFF' }];
                              } else if (idx === selectedOption) {
                                btnStyle = [styles.optionBtn, styles.optionWrong];
                                textStyle = [styles.optionText, styles.optionTextWhite];
                              }
                            }
                          }

                          return (
                            <TouchableOpacity
                              key={idx}
                              style={[btnStyle, { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20 }]}
                              activeOpacity={0.7}
                              onPress={() => isSynonymModeLocal ? handleSelectMultiOption(idx) : handleSelectOption(idx)}
                              disabled={isAnswering || selectedOption !== null}
                            >
                              <Text style={[textStyle, { flex: 1, textAlign: 'center', fontWeight: '700' }]}>{optText.split('=')[0].trim()}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  )}

                  {isSynonymMode && (
                    <TouchableOpacity
                      style={[styles.submitTypingBtn, (selectedOptions.length === 0 || isAnswering) && styles.submitTypingBtnDisabled, { marginTop: 20, marginHorizontal: 24, width: 'auto' }]}
                      onPress={handleMultiChoiceSubmit}
                      disabled={selectedOptions.length === 0 || isAnswering}
                    >
                      <Text style={styles.submitTypingText}>Kiểm tra đáp án</Text>
                    </TouchableOpacity>
                  )}
                </>
              )
            )}
          </ScrollView>

          <ResultPopup
            visible={showResultPopup}
            isLastAnswerCorrect={isLastAnswerCorrect}
            isSkipped={isSkipped}
            currentQ={currentQ}
            lastUserAnswerText={lastUserAnswerText}
            expectedAnswerText={lastExpectedAnswerText}
            wrongCount={currentQ ? (wrongCountMap[currentQ.vocab_id] || 0) : 0}
            handleNextQuestion={handleNextQuestion}
            onDismiss={() => setShowResultPopup(false)}
            styles={styles}
            navigation={navigation}
          />
          {isSubmittingSession && (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.8)', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }]}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={{ marginTop: 12, fontWeight: '700', color: Colors.primary }}>Đang lưu kết quả...</Text>
            </View>
          )}

          {submitError && (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.95)', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: 30 }]}>
              <View style={{ backgroundColor: '#FEE2E2', padding: 20, borderRadius: 40, marginBottom: 20 }}>
                <Ionicons name="cloud-offline-outline" size={64} color="#EF4444" />
              </View>
              <Text style={{ fontSize: 20, fontWeight: '900', color: '#1E293B', textAlign: 'center', marginBottom: 8 }}>Lỗi kết nối server</Text>
              <Text style={{ fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 30, lineHeight: 20 }}>
                Server Render đang gặp sự cố (quá tải hoặc khởi động chậm). Đừng lo, kết quả của bạn vẫn còn đây!
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setSubmitError(false);
                  const finalScore = sessionAnswersRef.current.filter(a => a.is_correct).length;
                  finishSession(finalScore);
                }}
                style={{
                  backgroundColor: Colors.secondary,
                  paddingHorizontal: 30,
                  paddingVertical: 16,
                  borderRadius: 16,
                  width: '100%',
                  shadowColor: Colors.secondary,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 6
                }}
              >
                <Text style={{ color: '#1A1A1A', fontWeight: '900', textAlign: 'center', fontSize: 16 }}>Thử lại ngay</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setSubmitError(false);
                  setIsFinished(true);
                  playApplauseSound();
                }}
                style={{ marginTop: 20, padding: 10 }}
              >
                <Text style={{ color: '#94A3B8', fontWeight: '700', fontSize: 14 }}>Bỏ qua (Không lưu điểm)</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
