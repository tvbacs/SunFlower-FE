import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FlaggedVocab {
  _id: string; // The backend vocabulary ID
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
  addFlaggedVocab: (vocab: any) => void;
  removeFlaggedVocab: (id: string) => void;
  clearAll: () => void;
}

export const useVocabEditStore = create<VocabEditState>()(
  persist(
    (set) => ({
      flaggedVocabs: [],
      addFlaggedVocab: (vocab) => set((state) => {
        // Prevent duplicates
        const id = vocab._id || vocab.vocab_id || vocab.id;
        if (state.flaggedVocabs.some(v => v._id === id)) return state;

        const newVocab: FlaggedVocab = {
          _id: id,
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
      removeFlaggedVocab: (id) => set((state) => ({
        flaggedVocabs: state.flaggedVocabs.filter((v) => v._id !== id),
      })),
      clearAll: () => set({ flaggedVocabs: [] }),
    }),
    {
      name: 'sunflower-vocab-edit-notifications',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
