import client from './client.js';

export const PIPELINE_STAGES = [
  'Wishlist',
  'Saved',
  'Applied',
  'Viewed',
  'Callback',
  'OA',
  'HR',
  'Technical',
  'Manager',
  'Offer',
  'Joined',
  'Rejected',
];

export const PRIORITY_LEVELS = ['Low', 'Medium', 'High', 'Dream'];
export const COMPANY_TYPES = ['', 'Startup', 'MNC', 'SME', 'Product', 'Service', 'Government', 'NGO'];
export const LOCATION_TYPES = ['', 'Remote', 'Hybrid', 'Onsite'];
export const PLATFORMS = ['LinkedIn', 'Naukri', 'Indeed', 'Glassdoor', 'Company Website', 'Referral', 'AngelList', 'Other'];

// Get all jobs (with optional filters)
export const getJobs = async (params = {}) => {
  const response = await client.get('/jobs', { params });
  return response.data;
};

// Get job stats
export const getJobStats = async () => {
  const response = await client.get('/jobs/stats');
  return response.data;
};

// Get single job
export const getJobById = async (id) => {
  const response = await client.get(`/jobs/${id}`);
  return response.data;
};

// Create new job
export const createJob = async (data) => {
  const response = await client.post('/jobs', data);
  return response.data;
};

// Update job
export const updateJob = async (id, data) => {
  const response = await client.patch(`/jobs/${id}`, data);
  return response.data;
};

// Update status only (Kanban)
export const updateJobStatus = async (id, status, note = '') => {
  const response = await client.patch(`/jobs/${id}/status`, { status, note });
  return response.data;
};

// Delete job
export const deleteJob = async (id) => {
  await client.delete(`/jobs/${id}`);
};
