import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { VocabLearnScreen } from '../screens/learn/VocabLearnScreen';
import { TopicDetailScreen } from '../screens/learn/TopicDetailScreen';
import { QuizScreen } from '../screens/learn/quiz';
import { GrammarLessonScreen } from '../screens/grammar/GrammarLessonScreen';
import { GrammarHubScreen } from '../screens/grammar/GrammarHubScreen';
import { GrammarCategoryScreen } from '../screens/grammar/GrammarCategoryScreen';
import { GrammarPartDetailScreen } from '../screens/grammar/GrammarPartDetailScreen';
import { PronunciationScreen } from '../screens/learn/PronunciationScreen';
import { ConversationScreen } from '../screens/learn/ConversationScreen';
import { MatchingGameScreen } from '../screens/learn/MatchingGameScreen';
import { FlashcardGameScreen } from '../screens/learn/FlashcardGameScreen';
import SentenceAIGameScreen from '../screens/learn/SentenceAIGameScreen';
import { AdminSynonymsScreen } from '../screens/admin/AdminSynonymsScreen';
import { ToeicPart2Screen } from '../screens/learn/ToeicPart2Screen';
import { EditVocabScreen } from '../screens/learn/EditVocabScreen';

const Stack = createNativeStackNavigator();

export const LearnStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="VocabLearn"
        component={VocabLearnScreen}
      />
      <Stack.Screen
        name="TopicDetail"
        component={TopicDetailScreen}
      />
      <Stack.Screen
        name="EditVocab"
        component={EditVocabScreen}
      />

      <Stack.Screen
        name="Grammar"
        component={GrammarHubScreen}
      />
      <Stack.Screen
        name="GrammarCategory"
        component={GrammarCategoryScreen}
      />
      <Stack.Screen
        name="GrammarPartDetail"
        component={GrammarPartDetailScreen}
      />
      <Stack.Screen
        name="Quiz"
        component={QuizScreen}
      />
      <Stack.Screen
        name="GrammarLesson"
        component={GrammarLessonScreen}
      />
      <Stack.Screen
        name="Pronunciation"
        component={PronunciationScreen}
      />
      <Stack.Screen
        name="Conversation"
        component={ConversationScreen}
      />
      <Stack.Screen
        name="MatchingGame"
        component={MatchingGameScreen}
      />
      <Stack.Screen
        name="FlashcardGame"
        component={FlashcardGameScreen}
      />
      <Stack.Screen
        name="SentenceAIGame"
        component={SentenceAIGameScreen}
      />
      <Stack.Screen
        name="SynonymsEditor"
        component={AdminSynonymsScreen}
      />
      <Stack.Screen
        name="ToeicPart2"
        component={ToeicPart2Screen}
      />
    </Stack.Navigator>
  );
};