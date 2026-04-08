import client from './client';

export const getLearnedVocabs = async (lang?: string) => {
  const { data } = await client.get(`/vocabulary/learned`, {
    params: { lang }
  });
  return data;
};
