import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { ENDPOINTS } from '../constants/endpoints';

const BASE_URL = ENDPOINTS.API_URL;

export const getDailyPronunciation = async (lang?: string) => {
  const token = useAuthStore.getState().token;
  const { data } = await axios.get(`${BASE_URL}/pronunciation/daily`, {
    params: { lang },
    headers: { Authorization: `Bearer ${token}` }
  });
  return data;
};
