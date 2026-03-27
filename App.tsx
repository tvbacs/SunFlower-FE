import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from './src/store/authStore'; 
import AuthStack from './src/navigation/AuthStack';   
import MainTab from './src/navigation/MainTab';       
import { CreatePostScreen } from './src/screens/post/CreatePostScreen';
import { CreateTopicScreen } from './src/screens/post/CreateTopicScreen';
import { PublicProfileScreen } from './src/screens/profile/PublicProfileScreen';
import { SearchScreen } from './src/screens/search/SearchScreen';
import { AlertProvider } from './src/contexts/AlertContext';
import { AdminStack } from './src/navigation/AdminStack';
import { ThemeProvider } from './src/contexts/ThemeContext';

const Root = createStackNavigator();

export default function App() {
  const { user, hydrate } = useAuthStore();

  useEffect(() => {
    hydrate?.();
  }, []);

  return (
    <ThemeProvider>
      <AlertProvider>
        <NavigationContainer>
          <Root.Navigator screenOptions={{ headerShown: false }}>
            {user ? (
              <>
                {/* Nếu đã đăng nhập, vào thẳng màn hình chính (Tabs) */}
                <Root.Screen name="Main" component={MainTab} />
                <Root.Group screenOptions={{ presentation: 'modal' }}>
                  <Root.Screen name="CreatePost" component={CreatePostScreen} />
                  <Root.Screen name="CreateTopic" component={CreateTopicScreen} />
                  <Root.Screen name="Search" component={SearchScreen} />
                </Root.Group>
                <Root.Screen name="PublicProfile" component={PublicProfileScreen} />
                <Root.Screen name="AdminStack" component={AdminStack} />
              </>
            ) : (
              // Nếu chưa đăng nhập, mở luồng Login/Register
              <Root.Screen name="Auth" component={AuthStack} />
            )}
          </Root.Navigator>
        </NavigationContainer>
      </AlertProvider>
    </ThemeProvider>
  );
}