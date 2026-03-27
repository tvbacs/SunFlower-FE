import * as Speech from 'expo-speech';
import { useSettingsStore } from '../store/settingsStore';

export const speak = async (text: string) => {
  const settings = useSettingsStore.getState().voice;
  const learningLanguage = useSettingsStore.getState().learningLanguage || 'en';
  let currentIdentifier = settings.voiceIdentifier;
  
  // Auto-detect and force male voice if not set
  try {
     // @ts-ignore - Some expo-speech versions don't declare this type but it exists at runtime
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
           // Save it for future fast access
           useSettingsStore.getState().updateVoice({
              voiceIdentifier: maleVoice.identifier,
              language: maleVoice.language
           });
        } else {
           // fallback
           currentIdentifier = langVoices[0].identifier;
           useSettingsStore.getState().updateVoice({
              voiceIdentifier: langVoices[0].identifier,
              language: langVoices[0].language
           });
        }
     }
  } catch (e) {
     console.log('Voice detection error:', e);
  }

  // Stop any current speech before starting new one
  const isSpeaking = await Speech.isSpeakingAsync();
  if (isSpeaking) {
    await Speech.stop();
  }

  Speech.speak(text, {
    language: settings.language,
    pitch: settings.pitch,
    rate: settings.rate,
    voice: currentIdentifier,
    onError: (error) => console.error('Lỗi phát âm Speech:', error),
  });
};

export const stopSpeech = async () => {
  await Speech.stop();
};

export const getAvailableVoices = async () => {
  // @ts-ignore - Một số phiên bản expo-speech có thể không khai báo type này nhưng runtime vẫn có
  return await Speech.getAvailableVoicesAsync();
};
