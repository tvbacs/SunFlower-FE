import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Feather from 'react-native-vector-icons/Feather';

import { HomeScreen } from '../screens/home/HomeScreen';
import { LearnStack } from '../navigation/LearnStack';
import { LeaderboardScreen } from '../screens/leaderboard/LeaderboardScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { GamesScreen } from '../screens/games/GamesScreen';
import { ShopScreen } from '../screens/shop/ShopScreen';
import AnimatedTabButton from '../components/navigation/AnimatedTabButton';
import { Colors } from '../constants/colors';

const Tab = createBottomTabNavigator();

// Custom Tab Bar to ensure 100% control over backgrounds
const MyCustomTabBar = ({ state, descriptors, navigation }: any) => {
  return (
    <View style={styles.tabBarWrapper}>
      <View style={styles.tabBarContainer}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          // Bỏ qua các tab ẩn (Shop, Profile)
          if (options.tabBarButton === (() => null) || route.name === 'Shop' || route.name === 'Profile') {
            return null;
          }

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <AnimatedTabButton
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityState={isFocused ? { selected: true } : {}}
            >
              {options.tabBarIcon({ color: isFocused ? '#FFFFFF' : '#9CA3AF', size: 24 })}
            </AnimatedTabButton>
          );
        })}
      </View>
    </View>
  );
};

export default function MainTab() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      tabBar={(props) => <MyCustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color }: any) => <Feather name="home" size={26} color={color} />,
        }}
      />
      <Tab.Screen
        name="Learn"
        component={LearnStack}
        options={{
          tabBarIcon: ({ color }: any) => <Ionicons name="book-outline" size={26} color={color} />,
        }}
      />
      <Tab.Screen
        name="Games"
        component={GamesScreen}
        options={{
          tabBarIcon: ({ color }: any) => <Ionicons name="game-controller-outline" size={26} color={color} />,
        }}
      />
      <Tab.Screen
        name="Leaderboard"
        component={LeaderboardScreen}
        options={{
          tabBarIcon: ({ color }: any) => <Ionicons name="trophy-outline" size={26} color={color} />,
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarButton: () => null }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute',
    bottom: 18,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'transparent',
  },
  tabBarContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 100,
    width: '100%',
    padding: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
});