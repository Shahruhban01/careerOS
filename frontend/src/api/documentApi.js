import client from './client.js';

// Upload a new document (multipart form data)
export const uploadDocument = async (file, category, name, notes = '') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('category', category);
  if (name) formData.append('name', name);
  if (notes) formData.append('notes', notes);

  const response = await client.post('/documents', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

// Get all documents for current user
export const getDocuments = async (params = {}) => {
  const response = await client.get('/documents', { params });
  return response.data;
};

// Get single document by ID
export const getDocumentById = async (id) => {
  const response = await client.get(`/documents/${id}`);
  return response.data;
};

// Update document (name, category, notes)
export const updateDocument = async (id, updates) => {
  const response = await client.patch(`/documents/${id}`, updates);
  return response.data;
};

// Delete document
export const deleteDocument = async (id) => {
  await client.delete(`/documents/${id}`);
};

// Get download URL
export const getDownloadUrl = (id) => {
  const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  return `${base}/documents/${id}/download`;
};

// Get preview URL
export const getPreviewUrl = (id) => {
  const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
  return `${base}/documents/${id}/preview`;
};
