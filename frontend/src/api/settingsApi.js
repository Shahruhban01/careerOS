import client from './client.js';

export const getSettings = async () => {
  const response = await client.get('/settings');
  return response.data;
};

export const updateSettings = async (data) => {
  const response = await client.put('/settings', data);
  return response.data;
};

export const exportAllData = async () => {
  const response = await client.post('/settings/export');
  return response.data;
};

export const deleteAccount = async () => {
  const response = await client.delete('/settings/account');
  return response.data;
};
