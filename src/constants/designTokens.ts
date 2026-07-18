import { Platform } from 'react-native';

export const Radius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 24,
  xxl: 32,
  
  // Standardized tokens for common elements
  card: 24,
  button: 24,
  input: 24,
  modal: 32,
};

export const Shadows = {
  // The "Stats Button" style shadow from Home
  standard: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.04,
      shadowRadius: 16,
    },
    default: {
      elevation: 3,
      shadowColor: '#000',
    }
  }),
  
  // A slightly deeper shadow for major cards
  card: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    default: {
      elevation: 4,
      shadowColor: '#000',
    }
  }),

  // Premium deep shadow used for Stats chart
  deep: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
    },
    default: {
      elevation: 8,
      shadowColor: '#000',
    }
  })
};
