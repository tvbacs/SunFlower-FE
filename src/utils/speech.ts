import * as Speech from 'expo-speech';
import { useSettingsStore } from '../store/settingsStore';
import { createAudioPlayer } from 'expo-audio';

let globalAudioPlayer: any = null;

export const speak = (text: string): Promise<void> => {
  return new Promise(async (resolve) => {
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
      // 1. Try High-Quality Cloud Audio (Google TTS)
      let langParam = currentIdentifier?.startsWith(learningLanguage.split('-')[0]) 
        ? currentIdentifier 
        : learningLanguage.split('-')[0];
        
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${langParam}&q=${encodeURIComponent(text)}`;
      
      globalAudioPlayer = createAudioPlayer(url);
      
      // Listen for finish event in expo-audio
      const subscription = globalAudioPlayer.addListener('playbackStatusUpdate', (status: any) => {
          if (status.didJustFinish) {
              subscription.remove();
              resolve();
          }
      });

      globalAudioPlayer.play();
      return; 
    } catch (error) {
      console.warn('Cloud TTS failed, falling back to offline TTS:', error);
    }

    // 2. Fallback to device offline TTS (Expo Speech)
    try {
       const availableVoices = await Speech.getAvailableVoicesAsync();
       const langVoices: any[] = availableVoices.filter((v: any) => v.language.startsWith(learningLanguage));
       
       const currentVoice: any = langVoices.find((v: any) => v.identifier === currentIdentifier);
       const isCurrentMale = currentVoice && (
          (currentVoice.gender && currentVoice.gender.toLowerCase() === 'male') ||
          currentVoice.name.toLowerCase().includes('male') ||
          currentVoice.name.toLowerCase().includes('david') ||
          currentVoice.name.toLowerCase().includes('mark') ||
          currentVoice.name.toLowerCase().includes('standard-b') ||
          currentVoice.name.toLowerCase().includes('standard-d') ||
          currentVoice.name.toLowerCase().includes('wavenet-b') ||
          currentVoice.name.toLowerCase().includes('wavenet-d')
       );

       if (!isCurrentMale && langVoices.length > 0) {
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
             useSettingsStore.getState().updateVoice({
                voiceIdentifier: maleVoice.identifier,
                language: maleVoice.language
             });
          }
       }
    } catch (e) {
       console.log('Voice detection error:', e);
    }

    Speech.speak(text, {
      language: settings.language,
      pitch: settings.pitch,
      rate: settings.rate,
      voice: currentIdentifier,
      onDone: () => resolve(),
      onError: (error) => {
          console.error('Lỗi phát âm Speech:', error);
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

  Speech.speak(text, {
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
