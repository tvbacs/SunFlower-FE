import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { VocabLearnScreen } from '../screens/learn/VocabLearnScreen';
import { TopicDetailScreen } from '../screens/learn/TopicDetailScreen';
import { GrammarScreen } from '../screens/learn/GrammarScreen';
import { QuizScreen } from '../screens/learn/QuizScreen';
import { GrammarLessonScreen } from '../screens/grammar/GrammarLessonScreen';
import { PronunciationScreen } from '../screens/learn/PronunciationScreen';
import { ConversationScreen } from '../screens/learn/ConversationScreen';
import { MatchingGameScreen } from '../screens/learn/MatchingGameScreen';
import { AdminSynonymsScreen } from '../screens/admin/AdminSynonymsScreen';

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
        name="Grammar" 
        component={GrammarScreen} 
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
        name="SynonymsEditor" 
        component={AdminSynonymsScreen} 
      />
    </Stack.Navigator>
  );
};