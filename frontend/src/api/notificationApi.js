import client from './client.js';

export const getNotifications = async () => {
  const response = await client.get('/notifications');
  return response.data;
};
