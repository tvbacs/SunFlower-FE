import client from './client';

export const getDailyPronunciation = async (lang?: string) => {
  const { data } = await client.get('/pronunciation/daily', {
    params: { lang }
  });
  return data;
};
