import { createAudioPlayer } from 'expo-audio';

// Nạp sẵn (Preload) âm thanh vào RAM chỉ 1 lần duy nhất từ lúc bật App
// Giúp không bị delay khi bấm nút và không gây Crash/Rò rỉ bộ nhớ (HostFunction Error)
const correctPlayer = createAudioPlayer(require('../../assets/sounds/correct.mp3'));
const failPlayer = createAudioPlayer(require('../../assets/sounds/fail.mp3'));
const applausePlayer = createAudioPlayer(require('../../assets/sounds/congratulation.mp3'));

export const playCorrectSound = () => {
  try {
    correctPlayer.seekTo(0);
    correctPlayer.play();
  } catch (e) {
    console.log('Cannot play correct sound', e);
  }
};

export const playFailSound = () => {
  try {
    failPlayer.seekTo(0);
    failPlayer.play();
  } catch (e) {
    console.log('Cannot play fail sound', e);
  }
};

export const playApplauseSound = () => {
  try {
    applausePlayer.seekTo(0);
    applausePlayer.play();
    
    // Tự động dừng sau 3s (congratulation có thể dài hơn vỗ tay)
    setTimeout(() => {
      try { 
        applausePlayer.pause(); 
        applausePlayer.seekTo(0);
      } catch(e) {}
    }, 3000);
  } catch (e) {
    console.log('Cannot play congratulation sound', e);
  }
};
