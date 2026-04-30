import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator, CardStyleInterpolators, TransitionPresets } from '@react-navigation/stack';
import { useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';

import AuthStack from './AuthStack';
import MainTab from './MainTab';      
import { CreatePostScreen } from '../screens/post/CreatePostScreen';
import { CreateTopicScreen } from '../screens/post/CreateTopicScreen';      
import { AlertProvider } from '../contexts/AlertContext';
import { AdminStack } from './AdminStack';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { SearchScreen } from '../screens/search/SearchScreen';
import { LanguageSelectionScreen } from '../screens/auth/LanguageSelectionScreen';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { ShopScreen } from '../screens/shop/ShopScreen';
import { LeaderboardScreen } from '../screens/leaderboard/LeaderboardScreen';
import { FlaggedVocabListScreen } from '../screens/learn/FlaggedVocabListScreen';

const Root = createStackNavigator();

export default function App() {
  const { user, hydrate, showWelcomeSplash, setShowWelcomeSplash } = useAuthStore();   
  const { hasSelectedLanguage } = useSettingsStore();

  const bootDone = useRef(false);
  const prevHasSelected = useRef(hasSelectedLanguage);

  // Boot: show splash while hydrating from storage
  useEffect(() => {
    const initApp = async () => {
      try {
        await hydrate?.();
      } catch (e) {
        console.log('Hydration error', e);
      } finally {
        // Minimum display time for branding
        setTimeout(() => {
          setShowWelcomeSplash(false);
          bootDone.current = true;
        }, 1200);
      }
    };
    initApp();
  }, []);

  // SEQUENCE FOR AUTO-HIDING SPLASH (post-login / post-boot)
  useEffect(() => {
    if (showWelcomeSplash && bootDone.current) {
      const t = setTimeout(() => setShowWelcomeSplash(false), 1500);
      return () => clearTimeout(t);
    }
  }, [showWelcomeSplash]);

  // Re-show splash after language selection
  useEffect(() => {
    if (!prevHasSelected.current && hasSelectedLanguage) {
      setShowWelcomeSplash(true);
      prevHasSelected.current = true;
    }
    prevHasSelected.current = hasSelectedLanguage;
  }, [hasSelectedLanguage]);

  return (
    <AlertProvider>
      <NavigationContainer>
        <Root.Navigator screenOptions={{ headerShown: false }}>
          {showWelcomeSplash ? (
            // Always show splash first (boot)
            <Root.Screen name="Splash" component={SplashScreen} />
          ) : user ? (
            <>
              <Root.Screen name="Main" component={MainTab} />

              <Root.Group screenOptions={{ presentation: 'modal' }}>
                <Root.Screen name="CreatePost" component={CreatePostScreen} />
                <Root.Screen name="CreateTopic" component={CreateTopicScreen} />
                
                <Root.Screen name="Search" component={SearchScreen} options={{ headerShown: false }} />
                <Root.Screen name="Shop" component={ShopScreen} options={{ headerShown: false }} />
                <Root.Screen name="Leaderboard" component={LeaderboardScreen} options={{ headerShown: false }} />
                <Root.Screen name="FlaggedVocabList" component={FlaggedVocabListScreen} options={{ headerShown: false }} />
              </Root.Group>


              <Root.Screen 
                name="Profile" 
                component={ProfileScreen} 
                options={{ 
                  headerShown: false,
                  gestureDirection: 'horizontal-inverted',
                  cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
                  transitionSpec: {
                    open: {
                      animation: 'timing',
                      config: { duration: 300 },
                    },
                    close: {
                      animation: 'timing',
                      config: { duration: 250 },
                    },
                  },
                }} 
              />
              <Root.Screen name="AdminStack" component={AdminStack} />
            </>
          ) : (
            <Root.Screen name="Auth" component={AuthStack} />
          )}
        </Root.Navigator>
      </NavigationContainer>
    </AlertProvider>
  );
}