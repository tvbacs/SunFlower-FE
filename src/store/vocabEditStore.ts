import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FlaggedVocab {
  _id: string; // The backend vocabulary ID
  user_id: string; // The owner of this notification
  target_word: string;
  native_meaning: string;
  topic_id?: string;
  type?: string;
  image_url?: string;
  pronunciation?: string;
  example_target?: string;
  example_native?: string;
  description?: string;
  flaggedAt: number;
}

interface VocabEditState {
  flaggedVocabs: FlaggedVocab[];
  addFlaggedVocab: (vocab: any, userId: string) => void;
  removeFlaggedVocab: (id: string, userId: string) => void;
  clearAll: (userId: string) => void;
}

export const useVocabEditStore = create<VocabEditState>()(
  persist(
    (set) => ({
      flaggedVocabs: [],
      addFlaggedVocab: (vocab, userId) => set((state) => {
        if (!userId) return state;
        
        // Prevent duplicates for this user
        const id = vocab._id || vocab.vocab_id || vocab.id;
        if (state.flaggedVocabs.some(v => v._id === id && v.user_id === userId)) return state;

        const newVocab: FlaggedVocab = {
          _id: id,
          user_id: userId,
          target_word: vocab.target_word || vocab.root_word || '',
          native_meaning: vocab.native_meaning || '',
          topic_id: vocab.topic_id || '',
          type: vocab.type || '',
          image_url: vocab.image_url || '',
          pronunciation: vocab.pronunciation || '',
          example_target: vocab.example_target || '',
          example_native: vocab.example_native || '',
          description: vocab.description || '',
          flaggedAt: Date.now(),
        };
        return { flaggedVocabs: [newVocab, ...state.flaggedVocabs] };
      }),
      removeFlaggedVocab: (id, userId) => set((state) => ({
        flaggedVocabs: state.flaggedVocabs.filter((v) => !(v._id === id && v.user_id === userId)),
      })),
      clearAll: (userId) => set((state) => ({
        flaggedVocabs: state.flaggedVocabs.filter((v) => v.user_id !== userId),
      })),
    }),
    {
      name: 'sunflower-vocab-edit-notifications',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
