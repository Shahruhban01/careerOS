import client from './client.js';

export const getDiscoveryJobs = async (params = {}) => {
  const response = await client.get('/discovery/jobs', { params });
  return response.data;
};

export const getDiscoveryCompanies = async (params = {}) => {
  const response = await client.get('/discovery/companies', { params });
  return response.data;
};

export const bookmarkJob = async (jobId) => {
  const response = await client.post('/discovery/bookmark', { jobId });
  return response.data;
};
