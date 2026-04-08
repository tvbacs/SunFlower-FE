import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ENDPOINTS } from '../constants/endpoints';

const client = axios.create({ baseURL: ENDPOINTS.API_URL });

client.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default client;