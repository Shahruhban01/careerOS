import client from './client.js';

export const getDashboardData = async () => {
  const response = await client.get('/dashboard');
  return response.data;
};
