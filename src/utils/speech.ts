import * as Speech from 'expo-speech';
import { useSettingsStore } from '../store/settingsStore';
import { createAudioPlayer } from 'expo-audio';
import { ENDPOINTS } from '../constants/endpoints';

let globalAudioPlayer: any = null;



export const speak = (text: string): Promise<void> => {
  return new Promise(async (resolve) => {
    if (!text) { resolve(); return; }
    let cleanText = (text.includes('=') || text.includes('/')) ? text.split(/[=/]/)[0].trim() : text.trim();
    cleanText = cleanText.replace(/[{}]/g, '');
    const settings = useSettingsStore.getState().voice;
    const learningLanguage = useSettingsStore.getState().learningLanguage || 'en';
    let currentIdentifier = settings.voiceIdentifier;

    // Stop any current speech before starting new one
    if (globalAudioPlayer) {
      try {
        globalAudioPlayer.pause();
        globalAudioPlayer.remove();
      } catch (e) {}
      globalAudioPlayer = null;
    }

    const isSpeaking = await Speech.isSpeakingAsync();
    if (isSpeaking) {
      await Speech.stop();
    }



    try {
      // 1. Try High-Quality Cloud Audio (Google TTS) - Only for Female (Default) and short texts
      if (settings.gender !== 'male' && cleanText.length < 200) {
        let langParam = currentIdentifier?.startsWith(learningLanguage.split('-')[0]) 
          ? currentIdentifier 
          : learningLanguage.split('-')[0];
          
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${langParam}&q=${encodeURIComponent(cleanText)}`;
        
        globalAudioPlayer = createAudioPlayer(url);
        
        // Listen for finish event in expo-audio
        const subscription = globalAudioPlayer.addListener('playbackStatusUpdate', (status: any) => {
            if (status.didJustFinish || status.error) {
                subscription.remove();
                resolve();
            }
        });

        globalAudioPlayer.play();
        return; 
      }
    } catch (error) {
      console.warn('Cloud TTS failed, falling back to offline TTS:', error);
    }


    let currentLanguage = settings.language || learningLanguage;

    // 2. Fallback to device offline TTS (Expo Speech)
    try {
       const availableVoices = await Speech.getAvailableVoicesAsync();
       // Filter by language (e.g., 'en')
       const langVoices: any[] = availableVoices.filter((v: any) => 
         v.language.toLowerCase().startsWith(learningLanguage.toLowerCase())
       );
       
       if (settings.gender === 'male') {
         // Search for Male voices
         const maleVoice = langVoices.find((v: any) => 
           (v.gender && v.gender.toLowerCase() === 'male') || 
           v.name.toLowerCase().includes('male') ||
           v.name.toLowerCase().includes('david') ||
           v.name.toLowerCase().includes('mark') ||
           v.name.toLowerCase().includes('standard-b') ||
           v.name.toLowerCase().includes('standard-d') ||
           v.name.toLowerCase().includes('wavenet-b') ||
           v.name.toLowerCase().includes('wavenet-d') ||
           v.name.toLowerCase().includes('moy')
         );
         
         if (maleVoice) {
            currentIdentifier = maleVoice.identifier;
            currentLanguage = maleVoice.language;
         } else {
            // If no male voice found, use the first available voice for the language or just the system default
            currentIdentifier = langVoices.length > 0 ? langVoices[0].identifier : undefined;
            if (langVoices.length > 0) currentLanguage = langVoices[0].language;
         }
       } else {
         // Female / Default
         const targetId = settings.voiceIdentifier;
         const existingVoice = langVoices.find(v => v.identifier === targetId);
         
         if (existingVoice) {
            currentIdentifier = existingVoice.identifier;
            currentLanguage = existingVoice.language;
         } else if (langVoices.length > 0) {
            currentIdentifier = langVoices[0].identifier;
            currentLanguage = langVoices[0].language;
         }
       }
    } catch (e) {
       console.log('Voice detection error:', e);
    }

    Speech.speak(cleanText, {
      language: currentLanguage,
      pitch: settings.pitch || 1.0,
      rate: settings.rate || 0.75,
      voice: currentIdentifier,
      onDone: () => resolve(),
      onError: (error) => {
          console.error('Lỗi phát âm Speech:', error);
          // Last resort fallback with minimal settings
          Speech.speak(cleanText, { language: currentLanguage });
          resolve();
      },
    });

  });
};

export const stopSpeech = async () => {
  if (globalAudioPlayer) {
    try {
      globalAudioPlayer.pause();
      globalAudioPlayer.remove();
    } catch (e) {}
    globalAudioPlayer = null;
  }
  await Speech.stop();
};

/**
 * Speak slowly (rate=0.5) via expo-speech — bypasses cloud TTS which has no rate control.
 * Always stops cloud audio player first.
 */
export const speakSlow = async (text: string) => {
  // Stop cloud audio player if running
  if (globalAudioPlayer) {
    try {
      globalAudioPlayer.pause();
      globalAudioPlayer.remove();
    } catch (e) {}
    globalAudioPlayer = null;
  }
  await Speech.stop();

  const settings = useSettingsStore.getState().voice;
  const learningLanguage = useSettingsStore.getState().learningLanguage || 'en';
  let cleanText = (text.includes('=') || text.includes('/')) ? text.split(/[=/]/)[0].trim() : text.trim();
  cleanText = cleanText.replace(/[{}]/g, '');

  Speech.speak(cleanText, {
    language: settings.language || learningLanguage,
    rate: 0.5,
    voice: settings.voiceIdentifier,
    onError: (error) => console.error('Lỗi phát âm chậm:', error),
  });
};

export const getAvailableVoices = async () => {
  // @ts-ignore - Một số phiên bản expo-speech có thể không khai báo type này nhưng runtime vẫn có
  return await Speech.getAvailableVoicesAsync();
};
