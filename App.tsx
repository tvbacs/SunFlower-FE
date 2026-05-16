import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { Alert, LogBox } from 'react-native';

// Ẩn warning từ expo-notifications khi chạy trong Expo Go (không ảnh hưởng chức năng)
LogBox.ignoreLogs([
  'expo-notifications functionality is not fully supported in Expo Go',
  '`expo-notifications` functionality is not fully supported in Expo Go',
]);
import axios from 'axios';
import { 
  useFonts, 
  DMSans_400Regular, 
  DMSans_400Regular_Italic, 
  DMSans_500Medium, 
  DMSans_500Medium_Italic, 
  DMSans_700Bold, 
  DMSans_700Bold_Italic 
} from '@expo-google-fonts/dm-sans';
import {
  NotoSans_400Regular,
  NotoSans_700Bold,
  NotoSans_900Black,
} from '@expo-google-fonts/noto-sans';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from './src/store/authStore'; 
import { useSettingsStore } from './src/store/settingsStore';
import AuthStack from './src/navigation/AuthStack';   
import MainTab from './src/navigation/MainTab';       
import { CreatePostScreen } from './src/screens/post/CreatePostScreen';
import { CreateTopicScreen } from './src/screens/post/CreateTopicScreen';
import { PublicProfileScreen } from './src/screens/profile/PublicProfileScreen';
import { SearchScreen } from './src/screens/search/SearchScreen';
import { AlertProvider } from './src/contexts/AlertContext';
import { AdminStack } from './src/navigation/AdminStack';
import { ThemeProvider } from './src/contexts/ThemeContext';
import { LoadingProvider } from './src/contexts/LoadingContext';
import { SplashScreen } from './src/screens/splash/SplashScreen';
import { LanguageSelectionScreen } from './src/screens/auth/LanguageSelectionScreen';
import { ShopScreen } from './src/screens/shop/ShopScreen';
import { MatchingGameScreen } from './src/screens/games/MatchingGameScreen';
import { FlashcardGameScreen } from './src/screens/games/FlashcardGameScreen';
import { StatsScreen } from './src/screens/home/StatsScreen';
import { LeaderboardScreen } from './src/screens/leaderboard/LeaderboardScreen';
import { FlaggedVocabListScreen } from './src/screens/learn/FlaggedVocabListScreen';

let isAuthAlertShowing = false;
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't show global session expired alert for login/register screens
      const url = error.config?.url || '';
      if (url.includes('/auth/login') || url.includes('/auth/register')) {
        return Promise.reject(error);
      }

      if (!isAuthAlertShowing) {
        isAuthAlertShowing = true;
        const authStore = useAuthStore.getState();
        if (authStore && authStore.logout) {
          authStore.logout().catch(() => {});
        }
        Alert.alert(
          'Phiên đăng nhập hết hạn',
          'Vui lòng đăng nhập lại để tiếp tục sử dụng ứng dụng.',
          [{ text: 'Đã hiểu', onPress: () => { isAuthAlertShowing = false; } }]
        );
      }
    }
    return Promise.reject(error);
  }
);

const Root = createStackNavigator();

export default function App() {
  const { user, hydrate } = useAuthStore();
  const { hasSelectedLanguage } = useSettingsStore();
  const [showSplash, setShowSplash] = useState(true);

  let [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_400Regular_Italic,
    DMSans_500Medium,
    DMSans_500Medium_Italic,
    DMSans_700Bold,
    DMSans_700Bold_Italic,
    NotoSans_400Regular,
    NotoSans_700Bold,
    NotoSans_900Black,
  });

  useEffect(() => {
    hydrate?.();
    const t = setTimeout(() => setShowSplash(false), 1500);
    
    // Server pre-warm (Ping) - Wakes up server earlier on cold start
    const pingServer = async () => {
      // Ping /ping endpoint (không query DB) để wake up Render server sớm nhất có thể
      try {
        const ENDPOINTS = require('./src/constants/endpoints').ENDPOINTS;
        const BASE = ENDPOINTS.API_URL.replace('/api', '');
        fetch(`${BASE}/ping`, { method: 'GET' }).catch(() => {});
        // Sau 3s ping thêm lần nữa để chắc ăn hơn (phòng lần đầu bị drop)
        setTimeout(() => {
          fetch(`${BASE}/ping`, { method: 'GET' }).catch(() => {});
        }, 3000);
      } catch (e) {}
    };
    pingServer();

    return () => clearTimeout(t);
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider>
      <LoadingProvider disabled={showSplash}>
        <AlertProvider>
          <NavigationContainer>
            <Root.Navigator screenOptions={{ headerShown: false }}>
              {showSplash ? (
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
                      <Root.Screen name="Search" component={SearchScreen} />
                      <Root.Screen name="Shop" component={ShopScreen} />
                      <Root.Screen name="FlaggedVocabList" component={FlaggedVocabListScreen} options={{ headerShown: false }} />
                    </Root.Group>
                    <Root.Group screenOptions={{ presentation: 'card' }}>
                      <Root.Screen name="MatchingGame" component={MatchingGameScreen} />
                      <Root.Screen name="FlashcardGame" component={FlashcardGameScreen} />
                    </Root.Group>
                    <Root.Screen name="PublicProfile" component={PublicProfileScreen} />
                    <Root.Screen name="Stats" component={StatsScreen} />
                    <Root.Screen name="Leaderboard" component={LeaderboardScreen} options={{ headerShown: false }} />
                    <Root.Screen name="AdminStack" component={AdminStack} />
                  </>
                )
              ) : (
                <Root.Screen name="Auth" component={AuthStack} />
              )}
            </Root.Navigator>
          </NavigationContainer>
        </AlertProvider>
      </LoadingProvider>
    </ThemeProvider>
  );
}