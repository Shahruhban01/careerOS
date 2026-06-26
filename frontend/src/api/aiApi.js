import client from './client.js';

export const generateCoverLetter = async (data) => {
  const response = await client.post('/ai/cover-letter', data);
  return response.data;
};

export const generateInterviewPrep = async (data) => {
  const response = await client.post('/ai/interview-prep', data);
  return response.data;
};

export const generateSalaryEstimate = async (data) => {
  const response = await client.post('/ai/salary-estimate', data);
  return response.data;
};

export const generateResumeMatch = async (data) => {
  const response = await client.post('/ai/resume-match', data);
  return response.data;
};
