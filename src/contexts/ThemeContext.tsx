import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const lightColors = {
  primary: '#1A2D42',
  primaryDark: '#0F1E2E',
  background: '#FFFFFF',
  surface: '#F5F5F5',
  surfaceLight: '#FBFBFB',
  text: '#1C1C1C',
  textSecondary: '#7A7A7A',
  border: '#E8E8E8',
  error: '#FF4D4F',
  success: '#52C41A',
  white: '#FFFFFF',
  black: '#000000',
  socialBackground: '#F7F7F7',
  secondary: '#FFD600',
};

export const darkColors = {
  primary: '#1A2D42',
  primaryDark: '#0F1E2E', // primary colors remain to keep brand identity
  background: '#121212',
  surface: '#1E1E1E',
  surfaceLight: '#2C2C2C',
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  border: '#333333',
  error: '#FF6B6B',
  success: '#69DB58',
  white: '#121212', // logical white maps to dark bg
  black: '#FFFFFF', // logical black maps to white text
  socialBackground: '#1E1E1E',
  secondary: '#FFD600',
};

type ThemeContextType = {
  isDarkMode: boolean;
  Colors: typeof lightColors;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType>({
  isDarkMode: false,
  Colors: lightColors,
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const systemColorScheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(systemColorScheme === 'dark');

  useEffect(() => {
    // Load saved theme preference
    AsyncStorage.getItem('theme_preference').then(saved => {
      if (saved) {
        setIsDarkMode(saved === 'dark');
      } else {
        setIsDarkMode(systemColorScheme === 'dark');
      }
    });
  }, [systemColorScheme]);

  const toggleTheme = async () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    await AsyncStorage.setItem('theme_preference', newMode ? 'dark' : 'light');
  };

  const Colors = isDarkMode ? darkColors : lightColors;

  const themeValue = React.useMemo(() => ({
    isDarkMode,
    Colors,
    toggleTheme
  }), [isDarkMode, Colors]);

  return (
    <ThemeContext.Provider value={themeValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
