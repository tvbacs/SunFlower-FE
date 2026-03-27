import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { ENDPOINTS } from '../constants/endpoints';

const BASE_URL = ENDPOINTS.API_URL;

export const getDailyConversation = async (topic?: string, lang?: string) => {
  const token = useAuthStore.getState().token;
  const { data } = await axios.get(`${BASE_URL}/conversation/daily`, {
    params: { topic, lang },
    headers: { Authorization: `Bearer ${token}` }
  });
  return data;
};
