import client from './client.js';

export const getInterviews = async (params = {}) => {
  const response = await client.get('/interviews', { params });
  return response.data;
};

export const createInterview = async (data) => {
  const response = await client.post('/interviews', data);
  return response.data;
};

export const updateInterview = async (id, data) => {
  const response = await client.patch(`/interviews/${id}`, data);
  return response.data;
};

export const deleteInterview = async (id) => {
  const response = await client.delete(`/interviews/${id}`);
  return response.data;
};
