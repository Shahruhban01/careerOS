import client from './client.js';

// Upload a new resume (multipart form data)
export const uploadResume = async (file, name, tags = '') => {
  const formData = new FormData();
  formData.append('resume', file);
  if (name) formData.append('name', name);
  if (tags) formData.append('tags', tags);

  const response = await client.post('/resumes', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

// Get all resumes for current user
export const getResumes = async () => {
  const response = await client.get('/resumes');
  return response.data;
};

// Get single resume by ID
export const getResumeById = async (id) => {
  const response = await client.get(`/resumes/${id}`);
  return response.data;
};

// Update resume (name, tags, isDefault)
export const updateResume = async (id, updates) => {
  const response = await client.patch(`/resumes/${id}`, updates);
  return response.data;
};

// Delete resume
export const deleteResume = async (id) => {
  await client.delete(`/resumes/${id}`);
};

// AI Analyze resume
export const analyzeResume = async (id) => {
  const response = await client.post(`/resumes/${id}/analyze`);
  return response.data;
};

// Get download URL
export const getDownloadUrl = (id) => {
  const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  return `${base}/resumes/${id}/download`;
};
