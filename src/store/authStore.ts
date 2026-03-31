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
  equipped_avatar_frame?: string;
  equipped_badge?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  setUser: (userData: User | null, token?: string, remember?: boolean) => void;
  updateUser: (newData: Partial<User>) => void;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>; 
  showWelcomeSplash: boolean;
  setShowWelcomeSplash: (show: boolean) => void;
  isAuthenticating: boolean;
  setIsAuthenticating: (show: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  showWelcomeSplash: true,
  isAuthenticating: false,

  setShowWelcomeSplash: (show) => set({ showWelcomeSplash: show }),
  setIsAuthenticating: (show) => set({ isAuthenticating: show }),

  setUser: (userData, token, remember = false) => {
    set({ user: userData, token: token || null, showWelcomeSplash: false });

    if (userData && remember) {
      AsyncStorage.setItem('user', JSON.stringify(userData));
      if (token) AsyncStorage.setItem('token', token);
    } else if (userData && !remember) {
      AsyncStorage.removeItem('user');
      AsyncStorage.removeItem('token');
    }
  },

  updateUser: (newData) => {
    set((state) => {
      if (!state.user) return state;
      const updatedUser = { ...state.user, ...newData };
      AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      return { user: updatedUser };
    });
  },

  hydrate: async () => {
    try {
      const userString = await AsyncStorage.getItem('user');
      const tokenString = await AsyncStorage.getItem('token');
      
      if (userString && tokenString) {
        set({ 
          user: JSON.parse(userString), 
          token: tokenString,
          showWelcomeSplash: true
        });
      }
    } catch (error) {
      console.error("Lỗi nạp dữ liệu từ storage:", error);
    }
  },

  logout: async () => {
    set({ user: null, token: null, showWelcomeSplash: false });
    await AsyncStorage.multiRemove(['user', 'token']);
  },
}));