import client from './client.js';

export const getCompanies = async (params = {}) => {
  const response = await client.get('/companies', { params });
  return response.data;
};

export const createCompany = async (data) => {
  const response = await client.post('/companies', data);
  return response.data;
};

export const updateCompany = async (id, data) => {
  const response = await client.patch(`/companies/${id}`, data);
  return response.data;
};

export const deleteCompany = async (id) => {
  const response = await client.delete(`/companies/${id}`);
  return response.data;
};

export const getCompanyDetails = async (id) => {
  const response = await client.get(`/companies/${id}`);
  return response.data;
};
