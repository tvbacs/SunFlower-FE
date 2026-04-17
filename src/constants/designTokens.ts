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
  standard: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
    elevation: 3,
  },
  
  // A slightly deeper shadow for major cards
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },

  // Premium deep shadow used for Stats chart
  deep: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  }
};
