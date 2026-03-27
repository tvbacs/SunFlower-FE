// App.tsx
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useAuthStore } from '../store/authStore';

import AuthStack from './AuthStack';
import MainTab from './MainTab';      
import { CreatePostScreen } from '../screens/post/CreatePostScreen';
import { CreateTopicScreen } from '../screens/post/CreateTopicScreen';      
import { AlertProvider } from '../contexts/AlertContext';
import { AdminStack } from './AdminStack';
import { ProfileScreen } from '../screens/profile/ProfileScreen';   // Đảm bảo import đúng
import { SearchScreen } from '../screens/search/SearchScreen';

const Root = createStackNavigator();

export default function App() {
  const { user, hydrate } = useAuthStore();   

  useEffect(() => {
    hydrate?.();  
  }, []);

  return (
    <AlertProvider>
      <NavigationContainer>
        <Root.Navigator screenOptions={{ headerShown: false }}>
          {user ? (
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
          ) : (
            <Root.Screen name="Auth" component={AuthStack} />
          )}
        </Root.Navigator>
      </NavigationContainer>
    </AlertProvider>
  );
}