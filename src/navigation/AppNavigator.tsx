import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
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

const Root = createStackNavigator();

export default function App() {
  const { user, hydrate } = useAuthStore();   
  const { hasSelectedLanguage } = useSettingsStore();

  // Splash is TRUE on boot always
  const [showSplash, setShowSplash] = useState(true);
  const bootDone = useRef(false);
  const prevUser = useRef<any>(null);
  const prevHasSelected = useRef(hasSelectedLanguage);

  // Boot: show splash for 2.5s while hydrating
  useEffect(() => {
    hydrate?.();
    const t = setTimeout(() => {
      setShowSplash(false);
      bootDone.current = true;
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  // Re-show splash when user logs in AFTER boot
  useEffect(() => {
    if (bootDone.current && user && !prevUser.current) {
      setShowSplash(true);
      const t = setTimeout(() => setShowSplash(false), 2500);
      prevUser.current = user;
      return () => clearTimeout(t);
    }
    if (!user) prevUser.current = null;
    else prevUser.current = user;
  }, [user]);

  // Re-show splash after language selection
  useEffect(() => {
    if (!prevHasSelected.current && hasSelectedLanguage) {
      setShowSplash(true);
      const t = setTimeout(() => setShowSplash(false), 2500);
      prevHasSelected.current = true;
      return () => clearTimeout(t);
    }
    prevHasSelected.current = hasSelectedLanguage;
  }, [hasSelectedLanguage]);

  return (
    <AlertProvider>
      <NavigationContainer>
        <Root.Navigator screenOptions={{ headerShown: false }}>
          {showSplash ? (
            // Always show splash first (boot or login)
            <Root.Screen name="Splash" component={SplashScreen} />
          ) : user ? (
            !hasSelectedLanguage ? (
              <Root.Screen name="LanguageSelection" component={LanguageSelectionScreen} />
            ) : (
            <>
              <Root.Screen name="Main" component={MainTab} />

              <Root.Group screenOptions={{ presentation: 'modal' }}>
                <Root.Screen name="CreatePost" component={CreatePostScreen} />
                <Root.Screen name="CreateTopic" component={CreateTopicScreen} />
                
                <Root.Screen 
                  name="Profile" 
                  component={ProfileScreen} 
                  options={{ 
                    presentation: 'card',
                    headerShown: false 
                  }} 
                />
                <Root.Screen name="Search" component={SearchScreen} options={{ headerShown: false }} />
              </Root.Group>

              <Root.Screen name="AdminStack" component={AdminStack} />
            </>
            )
          ) : (
            <Root.Screen name="Auth" component={AuthStack} />
          )}
        </Root.Navigator>
      </NavigationContainer>
    </AlertProvider>
  );
}