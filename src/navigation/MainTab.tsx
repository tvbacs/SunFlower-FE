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
import { GameStack } from '../navigation/GameStack';
import { ShopScreen } from '../screens/shop/ShopScreen';
import AnimatedTabButton from '../components/navigation/AnimatedTabButton';
import { Colors } from '../constants/colors';

const Tab = createBottomTabNavigator();

// Custom Tab Bar to ensure 100% control over backgrounds
const MyCustomTabBar = ({ state, descriptors, navigation }: any) => {
  const lastTapRef = React.useRef<Record<string, number>>({});

  return (
    <View style={styles.tabBarWrapper}>
      <View style={styles.tabBarContainer}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          // Bỏ qua các tab ẩn (Shop)
          if (options.tabBarButton === (() => null) || route.name === 'Shop') {
            return null;
          }

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!event.defaultPrevented) {
              const now = Date.now();
              const lastTap = lastTapRef.current[route.name] || 0;

              if (!isFocused) {
                // Nhấn lần đầu khi chưa active: Chuyển tab và lưu nhãn thời gian
                lastTapRef.current[route.name] = now;
                navigation.navigate(route.name);
              } else {
                // Nhấn khi tab đã active: Kiểm tra nếu khoảng cách giữa 2 lần nhấn < 400ms (Double tap)
                if (now - lastTap < 400) {
                  lastTapRef.current[route.name] = 0; // Reset lại
                  
                  // Định nghĩa màn hình root của mỗi tab stack
                  const tabRootScreens: Record<string, string> = {
                    Home: 'Home',
                    Learn: 'VocabLearn',
                    Games: 'GamesHome',
                    Profile: 'Profile',
                  };
  
                  const rootScreen = tabRootScreens[route.name];
                  if (rootScreen) {
                    // Điều hướng trực tiếp vào màn hình root của stack hiện tại để xóa stack cũ
                    navigation.navigate(route.name, {
                      screen: rootScreen,
                      initial: true
                    } as any);
                  }
                } else {
                  // Chỉ là nhấn đơn lẻ trên tab đã active: cập nhật timestamp
                  lastTapRef.current[route.name] = now;
                }
              }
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
          unmountOnBlur: true,
        } as any}
      />
      <Tab.Screen
        name="Games"
        component={GameStack}
        options={{
          tabBarIcon: ({ color }: any) => <Ionicons name="game-controller-outline" size={26} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color }: any) => <Feather name="user" size={26} color={color} />,
        }}
      />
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
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10 }, default: { elevation: 8, shadowColor: '#000' } }),
  },
});