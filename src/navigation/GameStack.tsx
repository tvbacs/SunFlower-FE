import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GamesScreen } from '../screens/games/GamesScreen';
import { MatchingGameScreen } from '../screens/learn/MatchingGameScreen';
import { FlashcardGameScreen } from '../screens/learn/FlashcardGameScreen';
import SentenceAIGameScreen from '../screens/learn/SentenceAIGameScreen';

const Stack = createNativeStackNavigator();

export const GameStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="GamesHome"
        component={GamesScreen}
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
    </Stack.Navigator>
  );
};
