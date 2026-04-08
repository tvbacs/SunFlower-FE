import client from './client';

export const getDailyConversation = async (topic?: string, lang?: string) => {
  const { data } = await client.get('/conversation/daily', {
    params: { topic, lang },
  });
  return data;
};
