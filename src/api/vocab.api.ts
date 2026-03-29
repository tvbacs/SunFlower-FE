import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { ENDPOINTS } from '../constants/endpoints';

const BASE_URL = ENDPOINTS.API_URL;

export const getLearnedVocabs = async () => {
  const token = useAuthStore.getState().token;
  const { data } = await axios.get(`${BASE_URL}/vocabulary/learned`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return data;
};
