import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  _id: string;
  username: string;
  email: string;
  avatar_url?: string;
  total_points: number;
  streak_days: number;
  role: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  setUser: (userData: User | null, token?: string, remember?: boolean) => void;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>; 
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,

  setUser: (userData, token, remember = false) => {
    set({ user: userData, token: token || null });

    if (userData && remember) {
      AsyncStorage.setItem('user', JSON.stringify(userData));
      if (token) AsyncStorage.setItem('token', token);
    } else if (userData && !remember) {
      AsyncStorage.removeItem('user');
      AsyncStorage.removeItem('token');
    }
  },

  hydrate: async () => {
    try {
      const userString = await AsyncStorage.getItem('user');
      const tokenString = await AsyncStorage.getItem('token');
      
      if (userString && tokenString) {
        set({ 
          user: JSON.parse(userString), 
          token: tokenString 
        });
      }
    } catch (error) {
      console.error("Lỗi nạp dữ liệu từ storage:", error);
    }
  },

  logout: async () => {
    set({ user: null, token: null });
    await AsyncStorage.removeMany(['user', 'token']);
  },
}));