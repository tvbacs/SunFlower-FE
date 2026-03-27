import { createAudioPlayer } from 'expo-audio';

let activePlayer: any = null;

export const playCorrectSound = async () => {
  try {
    activePlayer = createAudioPlayer(require('../../assets/correct.mp3'));
    activePlayer.play();
  } catch (e) {
    console.log('Cannot play correct sound', e);
  }
};

export const playFailSound = async () => {
  try {
    activePlayer = createAudioPlayer(require('../../assets/fail.mp3'));
    activePlayer.play();
  } catch (e) {
    console.log('Cannot play fail sound', e);
  }
};

export const playApplauseSound = async () => {
  try {
    activePlayer = createAudioPlayer(require('../../assets/applause.mp3'));
    activePlayer.play();
  } catch (e) {
    console.log('Cannot play applause sound', e);
  }
};
