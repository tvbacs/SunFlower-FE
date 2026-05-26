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

import { MatchingGameScreen } from '../screens/games/MatchingGameScreen';
import { FlashcardGameScreen } from '../screens/games/FlashcardGameScreen';
import { AdminSynonymsScreen } from '../screens/admin/AdminSynonymsScreen';
import { ToeicPart2Screen } from '../screens/learn/ToeicPart2Screen';
import { EditVocabScreen } from '../screens/admin/EditVocabScreen';
import { VocabFlashcardScreen } from '../screens/learn/VocabFlashcardScreen';
import { ListeningHubScreen } from '../screens/learn/ListeningHubScreen';
import { MinimalPairsScreen } from '../screens/learn/MinimalPairsScreen';
import { ListeningConversationScreen } from '../screens/learn/ListeningConversationScreen';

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
        name="MatchingGame"
        component={MatchingGameScreen}
      />
      <Stack.Screen
        name="FlashcardGame"
        component={FlashcardGameScreen}
      />

      <Stack.Screen
        name="SynonymsEditor"
        component={AdminSynonymsScreen}
      />
      <Stack.Screen
        name="ToeicPart2"
        component={ToeicPart2Screen}
      />
      <Stack.Screen
        name="VocabFlashcard"
        component={VocabFlashcardScreen}
      />
      <Stack.Screen
        name="ListeningHub"
        component={ListeningHubScreen}
      />
      <Stack.Screen
        name="MinimalPairsScreen"
        component={MinimalPairsScreen}
      />
      <Stack.Screen
        name="ListeningConversationScreen"
        component={ListeningConversationScreen}
      />
    </Stack.Navigator>
  );
};