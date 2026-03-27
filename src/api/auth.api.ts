import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

type User = { _id: string; username: string; email: string; total_points: number };

type AuthStore = {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  setAuth: async (user, token) => {
    await SecureStore.setItemAsync('access_token', token);
    set({ user, token });
  },
  logout: async () => {
    await SecureStore.deleteItemAsync('access_token');
    set({ user: null, token: null });
  },
}));