import client from './client.js';

export const getAnalyticsOverview = async () => {
  const response = await client.get('/analytics/overview');
  return response.data;
};
