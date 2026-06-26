import client from './client.js';

export const getAdminUsers = async () => {
  const response = await client.get('/admin/users');
  return response.data;
};

export const getAdminStats = async () => {
  const response = await client.get('/admin/stats');
  return response.data;
};

export const getAdminLogs = async () => {
  const response = await client.get('/admin/logs');
  return response.data;
};
