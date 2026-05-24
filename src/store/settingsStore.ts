import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface VoiceSettings {
  language: string; // e.g. 'en-US', 'en-GB'
  pitch: number;
  rate: number;
  voiceIdentifier?: string;
  gender: 'female' | 'male';
}

interface SettingsState {
  voice: VoiceSettings;
  updateVoice: (settings: Partial<VoiceSettings>) => void;
  learningLanguage: string;
  setLearningLanguage: (lang: string) => void;
  hasSelectedLanguage: boolean;
  setHasSelectedLanguage: (hasSelected: boolean) => void;
  quizLimit: number;
  setQuizLimit: (limit: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      voice: {
        language: 'en-US',
        pitch: 1.0,
        rate: 0.75, // Slower for better learning
        gender: 'female',
      },
      learningLanguage: 'en', // App focuses on English only
      hasSelectedLanguage: true, // Skip language selection screen
      quizLimit: 5,
      updateVoice: (settings) => set((state) => ({
        voice: { ...state.voice, ...settings }
      })),
      setLearningLanguage: (lang) => set({ learningLanguage: lang, hasSelectedLanguage: true }),
      setHasSelectedLanguage: (hasSelected) => set({ hasSelectedLanguage: hasSelected }),
      setQuizLimit: (limit) => set({ quizLimit: limit }),
    }),
    {
      name: 'sunflower-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
