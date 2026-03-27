import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

import { ENDPOINTS } from '../constants/endpoints';

const client = axios.create({ baseURL: ENDPOINTS.API_URL });

client.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default client;