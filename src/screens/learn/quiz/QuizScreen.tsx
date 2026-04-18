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

// Imported modular pieces
import { getStyles } from './QuizStyles';
import { ResultPopup } from './components/ResultPopup';
import { PreviewModal } from './components/PreviewModal';
import { SurveyModal } from './components/SurveyModal';
import { useVocabEditStore } from '../../../store/vocabEditStore';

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
  const [hasPlayedMinigame, setHasPlayedMinigame] = useState(false);
  const shouldShowResultOnFocusRef = useRef(false);
  const isFinishedRef = useRef(false);
  const hasExitedRef = useRef(false); // tracks when user pressed X to exit
  const addFlaggedVocab = useVocabEditStore(state => state.addFlaggedVocab);
  const removeFlaggedVocab = useVocabEditStore(state => state.removeFlaggedVocab);
  const flaggedVocabs = useVocabEditStore(state => state.flaggedVocabs);

  // Survey & Preview States
  const [showPreview, setShowPreview] = useState(false);
  const [showReviewSurvey, setShowReviewSurvey] = useState(false);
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
  const [quizBank, setQuizBank] = useState<string[]>([]);

  // Refs & Sound
  const sessionAnswersRef = useRef<{ vocab_id: string, is_correct: boolean }[]>([]);
  const currentEffectiveAnswerRef = useRef<string>('');
  const speakTimerRef = useRef<any>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Animation for results screen - Ranking Style
  const blob1Anim = useRef(new Animated.Value(0)).current;
  const blob2Anim = useRef(new Animated.Value(0)).current;
  const blob3Anim = useRef(new Animated.Value(0)).current;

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

      return () => {
        anim1.stop();
        anim2.stop();
        anim3.stop();
      };
    }
  }, [isFinished]);

  const fetchSession = async () => {
    try {
      setLoading(true);
      setIsFinished(false);
      setCurrentIndex(0);
      setScore(0);
      sessionAnswersRef.current = [];
      let url = `${ENDPOINTS.API_URL}/vocabulary/session?`;
      if (topicId === 'golden' || mode === 'golden_time') url += `mode=golden_time`;
      else if (mode === 'review') url += `mode=review&topic_id=${topicId}`;
      else url += `topic_id=${topicId}`;

      const { data } = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (data.success) {
        let sessionQuestions = data.data;
        const isReviewSession = mode === 'review' || mode === 'golden_time' || topicId === 'golden';

        if (isReviewSession) {
          sessionQuestions = sessionQuestions.filter((q: any) => q.question_type !== 'image_to_target_word');
        }

        setQuestions(sessionQuestions);

        const seen = new Set();
        const unique: any[] = [];
        data.data.forEach((q: any) => {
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

        const uniqueSliced = unique.slice(0, 10);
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
        // Remove old vocab questions and add new ones
        setQuestions(prev => [
          ...prev.filter((q: any) => q.vocab_id !== vocabId),
          ...data.data
        ]);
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
      if (!showPreview && !showReviewSurvey && q && (q.question_type === 'meaning_to_word' || q.question_type === 'word_to_meaning' || q.question_type === 'image_to_target_word' || q.question_type === 'listen_and_write' || q.question_type === 'recall')) {
        if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
        const wordToSpeak = q.root_word ? q.root_word : (q.answer || q.target_word);
        speakTimerRef.current = setTimeout(() => speak(wordToSpeak), 100);
      }

      if (q && q.question_type === 'fill_blank') {
        initSentenceBuilder(q);
      }
    }
  }, [currentIndex, questions, showPreview, showReviewSurvey]);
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

    // Word Bank: Root answer + 4 other words from the session
    const sessionDistractors = questions
      .map((item: any) => (item.target_word || item.answer || '').split('=')[0].trim())
      .filter((w: string) => w && w.toLowerCase() !== rootAnswer.toLowerCase())
      .filter((v: string, i: number, a: string[]) => a.indexOf(v) === i) // unique
      .sort(() => Math.random() - 0.5)
      .slice(0, 4);

    const bank = [rootAnswer, ...sessionDistractors]
      .sort(() => Math.random() - 0.5);

    setQuizBank(bank);
    setTypedAnswer('');

    if (sentenceToProcess.includes('____')) {
      const parts = sentenceToProcess.split('____');
      setSentencePrefix(parts[0] || '');
      setSentenceSuffix(parts[1] || '');
    }
  };

  const handleBankPress = (word: string) => {
    setTypedAnswer(word);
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
    
    const expectedOptionData = q.options_rich ? q.options_rich[q.correct_index] : q.options[q.correct_index];
    let expectedRaw = (typeof expectedOptionData === 'string' ? expectedOptionData : (expectedOptionData?.text || '')).replace(/[{}]/g, '');

    let isCorrect = index === q.correct_index;

    // Robust fallback: Check actual string content if the indices are misaligned due to shuffling
    if (!isCorrect) {
      const optionData = q.options_rich ? q.options_rich[index] : q.options[index];
      const selectedText = (typeof optionData === 'string' ? optionData : (optionData?.text || '')).split('=')[0].trim().toLowerCase();
      const expectedAnswer = (q.answer || '').split('=')[0].trim().toLowerCase();

      if (selectedText && expectedAnswer && selectedText === expectedAnswer) {
        isCorrect = true;
      }
      if (expectedAnswer) expectedRaw = (q.answer || '').split('=')[0].trim();
    }
    
    setLastExpectedAnswerText(expectedRaw);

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
    } else {
      playFailSound();
      setQuestions(prev => [...prev, q]);
    }
    sessionAnswersRef.current.push({ vocab_id: q.vocab_id, is_correct: isCorrect });
    setIsLastAnswerCorrect(isCorrect);
    setIsAnswering(false);
    setTimeout(() => setShowResultPopup(true), 650);
    speak(q.target_word.split('=')[0].trim());
  };

  const handleTypingSubmit = async () => {
    if (isAnswering || !typedAnswer.trim()) return;
    setIsAnswering(true);
    setLastUserAnswerText(typedAnswer);
    const q = questions[currentIndex];
    let isCorrect = false;
    if (q.question_type === 'fill_blank') {
      const userText = typedAnswer.toLowerCase().trim().replace(/[.,!?;]$/, '');
      const targetToMatch = currentEffectiveAnswerRef.current || q.answer.split('=')[0].trim();
      const requiredAnswer = targetToMatch.toLowerCase().trim().replace(/[.,!?;]$/, '');
      isCorrect = userText === requiredAnswer;
    } else {
      const cleanAnswer = typedAnswer.replace(/[\s_]+$/g, '').trim().toLowerCase();
      // For fill_blank, use the actual word found in the sentence (e.g. "refused" instead of "refuse")
      const requiredAnswer = (q.question_type === 'fill_blank' && currentEffectiveAnswerRef.current) 
        ? currentEffectiveAnswerRef.current.trim().toLowerCase() 
        : q.answer.split('=')[0].trim().toLowerCase();
      
      isCorrect = cleanAnswer === requiredAnswer;
      setLastExpectedAnswerText((q.question_type === 'fill_blank' && currentEffectiveAnswerRef.current) ? currentEffectiveAnswerRef.current.trim() : q.answer.split('=')[0].trim());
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
    const input = surveyTypedAnswer.trim().toLowerCase();
    const correctAnswers = [
      currentVocab.word.toLowerCase(),
      ...currentVocab.synonyms.map((s: string) => s.toLowerCase())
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
        setShowReviewSurvey(false);
      }
    } else {
      playFailSound();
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
    
    setShowResultPopup(false);
    setQuizHint('');
    setIsAnswering(false);

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(c => c + 1);
      setSelectedOption(null);
      setSelectedOptions([]);
      setTypedAnswer('');
    } else {
      // Calculate finalScore from the ground-truth ref to avoid stale closure
      // (score state may not have committed the last answer yet)
      const finalScore = sessionAnswersRef.current.filter(a => a.is_correct).length;
      finishSession(finalScore);
    }
  };

  const finishSession = async (finalScore?: number) => {
    setIsTransitioning(true);
    setIsSubmittingSession(true);
    try {
      const words = sessionAnswersRef.current.map(a => ({
        vocab_id: a.vocab_id,
        is_correct_overall: a.is_correct
      }));
      // Use finalScore passed in (computed from ref) to avoid stale closure on score state
      const totalCorrect = finalScore !== undefined ? finalScore : score;
      const res = await axios.post(`${ENDPOINTS.API_URL}/vocabulary/session/submit`, {
        total_correct: totalCorrect,
        words,
        mode
      }, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000
      });
      
      if (res.data?.success && res.data?.data?.points_earned !== undefined) {
        setPointsEarned(res.data.data.points_earned);
      }
    } catch (error) {
      console.error('Lỗi khi submit session:', error);
    } finally {
      setIsTransitioning(false);
      setIsSubmittingSession(false);
      
      if (!hasPlayedMinigame && questions.length > 0) {
        setHasPlayedMinigame(true);
        shouldShowResultOnFocusRef.current = true;
        
        // Prepare unique vocabs for matching game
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
      <View style={[styles.container, { backgroundColor: Colors.primary, overflow: 'hidden' }]}>
        {/* Animated Background Glows (Ranking Style) */}
        <Animated.View style={[styles.bgGlow, { 
          backgroundColor: '#FFF', 
          top: -60, 
          left: -60, 
          transform: [{ scale: scale1 }] 
        }]} />
        <Animated.View style={[styles.bgGlow, { 
          backgroundColor: '#3B82F6', 
          bottom: 40, 
          right: -80, 
          transform: [{ scale: scale2 }] 
        }]} />
        <Animated.View style={[styles.bgGlow, { 
          backgroundColor: '#60A5FA', 
          top: '40%', 
          left: -40, 
          width: 150, 
          height: 150, 
          opacity: 0.15,
          transform: [{ translateY: move1 }] 
        }]} />

        <View style={styles.resultContainer}>
          {isSubmittingSession ? (
            <View style={{ alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#FFF" />
              <Text style={[styles.resultTitle, { marginTop: 20 }]}>Đang hoàn tất...</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center', width: '100%' }}>
              <View style={styles.glassCard}>
                <View style={{ 
                  backgroundColor: 'rgba(255, 215, 0, 0.2)', 
                  padding: 20, 
                  borderRadius: 50, 
                  marginBottom: 16 
                }}>
                  <Ionicons name="trophy" size={80} color="#FFD700" />
                </View>
                
                <Text style={styles.resultTitle}>Chúc mừng!</Text>
                <Text style={styles.resultScore}>Bạn đúng {score}/{questions.length} câu</Text>
                
                {pointsEarned > 0 && (
                  <View style={{ 
                    backgroundColor: 'rgba(34, 197, 94, 0.2)', 
                    paddingHorizontal: 24, 
                    paddingVertical: 12, 
                    borderRadius: 24, 
                    marginTop: 20,
                    borderWidth: 1,
                    borderColor: 'rgba(34, 197, 94, 0.3)'
                  }}>
                    <Text style={{ color: '#4ADE80', fontWeight: '900', fontSize: 22 }}>+{pointsEarned} XP</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity 
                style={[styles.doneBtn, { backgroundColor: '#FFF', shadowColor: '#FFF' }]} 
                onPress={handleFinish}
              >
                <Text style={[styles.doneBtnText, { color: Colors.primary }]}>Hoàn thành</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  }

  if (isTransitioning) return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={{ textAlign: 'center', marginTop: 14, color: '#999', fontSize: 15 }}>Đang lưu kết quả...</Text>
    </View>
  );

  if (loading) return (
    <View style={[styles.container, { justifyContent: 'center' }]}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={{ textAlign: 'center', marginTop: 10, color: '#999' }}>Đang chuẩn bị bài học...</Text>
    </View>
  );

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
    // This happens briefly when coming back from MatchingGame before useFocusEffect fires.
    // If shouldShowResultOnFocusRef is set, we know we're about to show the result screen.
    // Just render empty to avoid flickering.
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        {shouldShowResultOnFocusRef.current
          ? null
          : <ActivityIndicator size="large" color={Colors.primary} />}
      </View>
    );
  }

  const isTypingMode = currentQ.question_type === 'meaning_to_word' || currentQ.question_type === 'image_to_target_word' || currentQ.question_type === 'listen_and_write' || currentQ.question_type === 'fill_blank' || currentQ.question_type === 'recall';
  const isListenMode = currentQ.question_type === 'listen_and_write';

  const hasOptions = currentQ.options && currentQ.options.length > 0;
  const isSynonymMode = currentQ.question_type === 'synonym_match' || currentQ.question_type === 'synonym_recognition_grid';
  const isRecallMode = currentQ.question_type === 'recall';
  
  // We show them only in typing-based screens (excluding listening and MCQ).
  const shouldShowSynonyms = !isListenMode && !isSynonymMode && !hasOptions && !showReviewSurvey;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
          {/* Header */}
          <View style={styles.header}>
            <View style={{ marginRight: 15 }}>
              <HeaderButton 
                type="close" 
                onPress={() => { stopSpeech(); hasExitedRef.current = true; navigation.goBack(); }} 
              />
            </View>
            
            <View style={styles.progressBarOuter}>
              <View style={styles.progressBarBg}>
                <Animated.View style={[styles.progressBarFill, { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
              </View>
            </View>

            {/* Padding for symmetry */}
            <View style={{ width: 10 }} />
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
            {/* Question Header & Image */}
            <View style={styles.questionContainer}>

          {currentQ.image_url && currentQ.question_type !== 'word_to_meaning' && currentQ.question_type !== 'listen_and_write' && currentQ.question_type !== 'fill_blank' ? (
            <Image source={{ uri: currentQ.image_url }} style={styles.qImage} resizeMode="cover" />
          ) : null}

          {/* Question text row */}
          {currentQ.question_type !== 'fill_blank' && 
           currentQ.question_type !== 'synonym_match' && 
           currentQ.question_type !== 'word_to_meaning' && 
           currentQ.question && 
           !currentQ.question.includes('Gõ từ tiếng Anh') && 
           !currentQ.question.includes('Hoàn thành cụm từ') && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', marginTop: 5 }}>
              <Text style={[styles.questionText, { flexShrink: 1, textAlign: 'center' }]}>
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
                <Text style={styles.wordShowcaseHint}>Chọn nghĩa đúng</Text>
              </View>
              <TouchableOpacity style={styles.wordShowcaseAudioBtn} onPress={() => speak(currentQ.target_word)}>
                <Ionicons name="volume-high" size={26} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* For synonym grid recognition */}
          {currentQ.question_type === 'synonym_recognition_grid' ? (
            <View style={[styles.mcqHeader, { paddingVertical: 25, paddingHorizontal: 20, backgroundColor: Colors.primary + '05', borderRadius: 24, borderBottomWidth: 1, borderBottomColor: Colors.primary + '10' }]}>
               <Text style={{ fontSize: 13, fontWeight: '800', color: Colors.primary, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 12, opacity: 0.6 }}>Tìm các từ mang nghĩa:</Text>
               <Text style={{ fontSize: 28, fontWeight: '900', color: Colors.primary, textAlign: 'center' }}>{currentQ.native_meaning}</Text>
               <Text style={{ fontSize: 14, color: '#64748B', marginTop: 12, fontWeight: '600' }}>Chọn tất cả các từ đúng bên dưới</Text>
            </View>
          ) : null}

          {/* Consolidated Hint Card */}
          {currentQ.question_type !== 'word_to_meaning' && !isSynonymMode && currentQ.question_type !== 'fill_blank' && currentQ.question_type !== 'listen_and_write' && (currentQ.native_meaning || currentQ.synonym || currentQ.pronunciation) && (
            <View style={[styles.hintBlock, { marginTop: 15, flexDirection: 'row', alignItems: 'center' }]}>
              <View style={{ flex: 1, paddingRight: 0 }}>
                {currentQ.native_meaning && currentQ.question_type !== 'word_to_meaning' && (
                  <View style={[styles.nativeMeaningContainer, { marginBottom: 8 }]}>
                    <Text style={styles.nativeMeaning}>
                      <Text style={{ fontWeight: '800', color: '#64748B', fontSize: 14 }}>VNese : </Text>
                      {currentQ.native_meaning}
                      {currentQ.type ? (
                        <Text style={{ color: '#64748B', fontWeight: '500', fontSize: 14 }}> ({currentQ.type})</Text>
                      ) : null}
                    </Text>
                  </View>
                )}
                
                {shouldShowSynonyms && (!!currentQ.synonym || currentQ.target_word?.includes('=')) && (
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
                        const rawSyn = currentQ.synonym || '';
                        const fromTarget = currentQ.target_word?.includes('=') ? currentQ.target_word.split('=').slice(1).join(', ') : '';
                        const combined = [rawSyn, fromTarget].filter(Boolean).join(', ');
                        let parts = combined.split(/[=/;,]+/).map((s: string) => s.trim()).filter(Boolean);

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
                <Ionicons name="stats-chart" size={40} color={Colors.primary + '30'} />
                <Ionicons name="stats-chart" size={60} color={Colors.primary + '40'} />
                <Ionicons name="stats-chart" size={40} color={Colors.primary + '30'} />
              </View>

              <TouchableOpacity
                style={styles.listenBigBtn}
                onPress={() => speak(currentQ.answer || currentQ.target_word)}
                activeOpacity={0.7}
              >
                <View style={styles.listenBigBtnInner}>
                  <Ionicons name="volume-high" size={40} color="#FFFFFF" />
                </View>
              </TouchableOpacity>

              <Text style={styles.listenInstruction}>Chạm để nghe lại</Text>
            </View>

            {quizHint ? (
              <View style={styles.inlineHintBox}>
                <Text style={styles.inlineHintText}>{quizHint}</Text>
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
                  const fullWord = currentQ.answer.split('=')[0].trim();
                  const indicesToShow = new Set([0, 1]);
                  if (fullWord.length > 4) indicesToShow.add(3);
                  if (fullWord.length > 6) indicesToShow.add(5);
                  if (fullWord.length > 8) indicesToShow.add(7);

                  const interleaved = fullWord.split('').map((char: string, i: number) => {
                    if (char === ' ') return '  ';
                    return indicesToShow.has(i) ? char : '_';
                  }).join(' ');
                  setQuizHint(interleaved);
                }}
              >
                <Ionicons
                  name={!quizHint ? "bulb-outline" : "eye-outline"}
                  size={28}
                  color={!quizHint ? "#D97706" : "#B45309"}
                />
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

                    <View 
                      style={[
                        styles.targetBlank,
                        typedAnswer ? styles.targetBlankFilled : null,
                        isAnswering && isLastAnswerCorrect && styles.targetBlankCorrect,
                        isAnswering && !isLastAnswerCorrect && styles.targetBlankWrong
                      ]}
                    >
                      {typedAnswer ? (
                        <Text style={styles.targetWordText}>{typedAnswer}</Text>
                      ) : (
                        <Text style={{color: '#94A3B8', fontWeight: '800'}}>.....</Text>
                      )}
                    </View>

                    {sentenceSuffix.split(' ').map((word: string, i: number) => (
                      <Text key={`post-${i}`} style={[styles.wordChipText, { color: sentenceSuffix.includes("Can't find blank") ? '#EF4444' : Colors.text, marginRight: 4, marginBottom: 4 }]}>
                        {word}
                      </Text>
                    ))}
                  </View>
                </View>

                {/* Word Bank Area */}
                <View style={[styles.bankContainer, { borderStyle: 'solid', borderColor: '#E2E8F0', paddingBottom: 20 }]}>
                  {quizBank.map((word, idx) => {
                    const isSelected = typedAnswer === word;
                    return (
                      <TouchableOpacity 
                        key={idx} 
                        activeOpacity={0.6}
                        onPress={() => handleBankPress(word)}
                        style={[
                          styles.bankChip,
                          isSelected && { borderColor: Colors.primary, backgroundColor: Colors.primary + '10' }
                        ]}
                      >
                        <Text style={[styles.bankChipText, isSelected && { color: Colors.primary }]}>{word}</Text>
                      </TouchableOpacity>
                    );
                  })}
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
                        <Text style={textStyle}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.optionsContainer}>
                  {(currentQ.options_rich || currentQ.options.map((t: string) => ({ text: t, image_url: null }))).map((opt: any, idx: number) => {
                    const optText = typeof opt === 'string' ? opt : opt.text;
                    const optImg = typeof opt === 'string' ? null : opt.image_url;

                    const isSynonymModeLocal = currentQ.question_type === 'synonym_match' || currentQ.question_type === 'synonym_recognition_grid';
                    let btnStyle: any = styles.optionBtn;
                    let textStyle: any = styles.optionText;

                    if (isSynonymModeLocal) {
                      const isSelected = selectedOptions.includes(idx);
                      if (isSelected) {
                        btnStyle = [styles.optionBtn, { borderColor: Colors.primary, borderWidth: 2, backgroundColor: Colors.primary + '10' }];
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
                        style={[btnStyle, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                        activeOpacity={0.7}
                        onPress={() => isSynonymModeLocal ? handleSelectMultiOption(idx) : handleSelectOption(idx)}
                        disabled={isAnswering || selectedOption !== null}
                      >
                        <Text style={[textStyle, { flex: 1, textAlign: 'left' }]}>{optText.split('=')[0].trim()}</Text>
                        {optImg ? (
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
        handleNextQuestion={handleNextQuestion}
        onDismiss={() => setShowResultPopup(false)}
        styles={styles}
        navigation={navigation}
      />
        </KeyboardAvoidingView>
      </SafeAreaView>
  );
};
