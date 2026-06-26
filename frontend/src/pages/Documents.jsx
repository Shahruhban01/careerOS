import React, { useState, useEffect } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  getDocuments,
  uploadDocument,
  updateDocument,
  deleteDocument,
  getDownloadUrl,
  getPreviewUrl,
} from '../api/documentApi.js';

// Categories defined in PRD
const CATEGORIES = [
  'Resume',
  'Offer Letter',
  'Payslip',
  'Certificates',
  'Degree',
  'Aadhaar',
  'PAN',
  'Assignments',
];

const Documents = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [search, setSearch] = useState('');
  const { addToast } = useToast();

  // Modals
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Form states
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadCategory, setUploadCategory] = useState('Resume');
  const [uploadName, setUploadName] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploading, setUploading] = useState(false);

  // Edit states
  const [editingDoc, setEditingDoc] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  // Preview states
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const res = await getDocuments();
      setDocuments(res.data.documents || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to fetch documents', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      addToast('Please select a file to upload.', 'error');
      return;
    }
    setUploading(true);
    try {
      await uploadDocument(uploadFile, uploadCategory, uploadName.trim(), uploadNotes.trim());
      addToast('Document uploaded successfully.', 'success');
      setShowUploadModal(false);
      // Reset form
      setUploadFile(null);
      setUploadName('');
      setUploadNotes('');
      fetchDocs();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to upload document', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) {
      addToast('Document name is required.', 'error');
      return;
    }
    setUpdating(true);
    try {
      await updateDocument(editingDoc._id, {
        name: editName.trim(),
        category: editCategory,
        notes: editNotes.trim(),
      });
      addToast('Document updated successfully.', 'success');
      setShowEditModal(false);
      fetchDocs();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update document', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await deleteDocument(id);
      addToast('Document deleted successfully.', 'success');
      fetchDocs();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete document', 'error');
    }
  };

  const handleDownload = (doc) => {
    const url = getDownloadUrl(doc._id);
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        if (!r.ok) throw new Error('Download failed');
        return r.blob();
      })
      .then((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = doc.originalName || doc.name;
        a.click();
        URL.revokeObjectURL(a.href);
      })
      .catch(() => addToast('Failed to download file.', 'error'));
  };

  const handlePreview = async (doc) => {
    setPreviewDoc(doc);
    setShowPreviewModal(true);
    setPreviewLoading(true);
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl('');
    }

    const url = getPreviewUrl(doc._id);
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');

    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Preview failed');
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      setPreviewObjectUrl(objUrl);
    } catch (err) {
      addToast('Failed to load preview for this document.', 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  // Calculations
  const filteredDocuments = documents.filter((doc) => {
    const matchesCategory = selectedCategory ? doc.category === selectedCategory : true;
    const matchesSearch = doc.name.toLowerCase().includes(search.toLowerCase()) || 
                          doc.originalName.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const getCategoryCount = (cat) => {
    return documents.filter((d) => d.category === cat).length;
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (mimetype) => {
    if (mimetype.startsWith('image/')) return 'bi-file-earmark-image text-info';
    if (mimetype === 'application/pdf') return 'bi-file-earmark-pdf text-danger';
    if (mimetype.includes('word') || mimetype.includes('msword')) return 'bi-file-earmark-word text-primary';
    if (mimetype.includes('excel') || mimetype.includes('spreadsheet') || mimetype.includes('csv')) return 'bi-file-earmark-spreadsheet text-success';
    if (mimetype.includes('zip') || mimetype.includes('compressed')) return 'bi-file-earmark-zip text-warning';
    return 'bi-file-earmark-text text-secondary';
  };

  const openEdit = (doc) => {
    setEditingDoc(doc);
    setEditName(doc.name);
    setEditCategory(doc.category);
    setEditNotes(doc.notes || '');
    setShowEditModal(true);
  };

  const isPreviewable = (mimetype) => {
    return mimetype === 'application/pdf' || mimetype.startsWith('image/');
  };

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Document Manager"
        subtitle="Upload and organize your job search files securely"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Documents' }]}
      />

      {/* Folders Row */}
      <div className="row g-2.5 mb-4 mt-2">
        {CATEGORIES.map((cat) => {
          const count = getCategoryCount(cat);
          const isActive = selectedCategory === cat;
          return (
            <div key={cat} className="col-6 col-sm-4 col-md-3 col-xl-1.5-custom">
              <div
                onClick={() => setSelectedCategory(isActive ? null : cat)}
                className={`card border-theme h-100 cursor-pointer transition-all ${
                  isActive ? 'bg-primary-subtle text-primary border-primary' : 'bg-surface hover-bg-body'
                }`}
                style={{ borderRadius: '6px', padding: '12px' }}
              >
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <i className={`bi bi-folder-fill fs-3 ${isActive ? 'text-primary' : 'text-color-muted'}`}></i>
                  <span className="badge rounded-pill bg-body-secondary text-color-primary small border">{count}</span>
                </div>
                <span className="fw-semibold text-truncate d-block text-color-primary" style={{ fontSize: '0.82rem' }}>
                  {cat}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Toolbar / Actions */}
      <div className="bg-surface border-theme p-3 rounded-2 mb-3">
        <div className="row g-2 align-items-center">
          <div className="col">
            <div className="input-group" style={{ maxWidth: '320px' }}>
              <span className="input-group-text bg-body-secondary border-theme text-color-muted">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control form-glass"
                placeholder="Search documents..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-auto d-flex align-items-center gap-2">
            {selectedCategory && (
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setSelectedCategory(null)}
              >
                Clear Category Filter <i className="bi bi-x-lg ms-1"></i>
              </button>
            )}
            <button className="btn btn-primary btn-sm fw-medium d-flex align-items-center gap-1.5" onClick={() => setShowUploadModal(true)}>
              <i className="bi bi-plus-lg"></i> Upload File
            </button>
          </div>
        </div>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          icon={selectedCategory ? "bi-folder" : "bi-file-earmark-arrow-up"}
          title={selectedCategory ? `No Files in ${selectedCategory}` : "No Documents Yet"}
          message={selectedCategory ? `Upload files directly to organize your ${selectedCategory} documents.` : "Upload verification sheets, degrees, payslips, or assignments."}
        />
      ) : (
        <div className="card border-theme bg-surface overflow-hidden" style={{ borderRadius: '6px' }}>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 text-color-primary" style={{ fontSize: '0.82rem' }}>
              <thead className="table-light-theme text-uppercase fw-semibold" style={{ fontSize: '0.68rem', letterSpacing: '0.04em' }}>
                <tr>
                  <th className="px-3 py-2.5">Name</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5 text-end">Size</th>
                  <th className="px-3 py-2.5">Uploaded</th>
                  <th className="px-3 py-2.5">Notes</th>
                  <th className="px-3 py-2.5 text-end" style={{ width: '80px' }}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredDocuments.map((doc) => (
                  <tr key={doc._id} className="hover-bg-body">
                    <td className="px-3 py-2.5 fw-medium">
                      <div className="d-flex align-items-center gap-2">
                        <i className={`bi ${getFileIcon(doc.mimetype)} fs-5`}></i>
                        <div className="text-truncate" style={{ maxWidth: '280px' }}>
                          <span className="d-block text-color-primary text-truncate">{doc.name}</span>
                          <span className="text-color-muted small d-block text-truncate" style={{ fontSize: '0.72rem' }}>
                            {doc.originalName}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="badge bg-body-secondary border text-color-primary fw-normal">
                        {doc.category}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-end text-color-secondary">{formatSize(doc.size)}</td>
                    <td className="px-3 py-2.5 text-color-secondary">
                      {new Date(doc.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-3 py-2.5 text-color-muted text-truncate" style={{ maxWidth: '200px' }}>
                      {doc.notes || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-end">
                      <div className="d-flex align-items-center justify-content-end gap-1.5">
                        {isPreviewable(doc.mimetype) && (
                          <button
                            className="btn btn-sm btn-outline-secondary p-1 d-flex align-items-center"
                            onClick={() => handlePreview(doc)}
                            title="Preview"
                          >
                            <i className="bi bi-eye"></i>
                          </button>
                        )}
                        <button
                          className="btn btn-sm btn-outline-secondary p-1 d-flex align-items-center"
                          onClick={() => handleDownload(doc)}
                          title="Download"
                        >
                          <i className="bi bi-download"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-secondary p-1 d-flex align-items-center"
                          onClick={() => openEdit(doc)}
                          title="Edit"
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger p-1 d-flex align-items-center"
                          onClick={() => handleDelete(doc._id)}
                          title="Delete"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
            <div className="modal-content border-theme bg-surface">
              <div className="modal-header border-theme py-2.5">
                <h6 className="modal-title fw-bold text-color-primary m-0">Upload Document</h6>
                <button type="button" className="btn-close shadow-none" onClick={() => setShowUploadModal(false)}></button>
              </div>
              <form onSubmit={handleUploadSubmit}>
                <div className="modal-body py-3">
                  <div className="mb-3">
                    <label className="form-label text-color-secondary small fw-medium mb-1">Select File</label>
                    <input
                      type="file"
                      className="form-control form-glass"
                      required
                      onChange={(e) => {
                        const file = e.target.files[0];
                        setUploadFile(file);
                        if (file && !uploadName) {
                          setUploadName(file.name.replace(/\.[^.]+$/, ''));
                        }
                      }}
                    />
                    <div className="text-color-muted small mt-1" style={{ fontSize: '0.72rem' }}>
                      PDF, DOC/DOCX, Images, XLS/XLSX, CSV, or ZIP. Max 10MB.
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-color-secondary small fw-medium mb-1">Category</label>
                    <select
                      className="form-select form-glass"
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value)}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-color-secondary small fw-medium mb-1">Document Display Name</label>
                    <input
                      type="text"
                      className="form-control form-glass"
                      placeholder="e.g. Graduation Certificate"
                      required
                      value={uploadName}
                      onChange={(e) => setUploadName(e.target.value)}
                    />
                  </div>

                  <div className="mb-0">
                    <label className="form-label text-color-secondary small fw-medium mb-1">Notes (Optional)</label>
                    <textarea
                      className="form-control form-glass"
                      rows="2"
                      placeholder="Add brief details about the document..."
                      value={uploadNotes}
                      onChange={(e) => setUploadNotes(e.target.value)}
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer border-theme py-2">
                  <button type="button" className="btn btn-outline-secondary btn-sm fw-medium" onClick={() => setShowUploadModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm fw-medium" disabled={uploading}>
                    {uploading ? <span className="spinner-border spinner-border-sm" role="status"></span> : 'Upload'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingDoc && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: '480px' }}>
            <div className="modal-content border-theme bg-surface">
              <div className="modal-header border-theme py-2.5">
                <h6 className="modal-title fw-bold text-color-primary m-0">Edit Document Details</h6>
                <button type="button" className="btn-close shadow-none" onClick={() => setShowEditModal(false)}></button>
              </div>
              <form onSubmit={handleEditSubmit}>
                <div className="modal-body py-3">
                  <div className="mb-3">
                    <label className="form-label text-color-secondary small fw-medium mb-1">Document Name</label>
                    <input
                      type="text"
                      className="form-control form-glass"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label text-color-secondary small fw-medium mb-1">Category</label>
                    <select
                      className="form-select form-glass"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-0">
                    <label className="form-label text-color-secondary small fw-medium mb-1">Notes (Optional)</label>
                    <textarea
                      className="form-control form-glass"
                      rows="2"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer border-theme py-2">
                  <button type="button" className="btn btn-outline-secondary btn-sm fw-medium" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm fw-medium" disabled={updating}>
                    {updating ? <span className="spinner-border spinner-border-sm" role="status"></span> : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && previewDoc && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg" style={{ maxWidth: '850px' }}>
            <div className="modal-content border-theme bg-surface" style={{ height: '80vh' }}>
              <div className="modal-header border-theme py-2.5">
                <h6 className="modal-title fw-bold text-color-primary m-0 text-truncate" style={{ maxWidth: '80%' }}>
                  Preview: {previewDoc.name}
                </h6>
                <button type="button" className="btn-close shadow-none" onClick={() => setShowPreviewModal(false)}></button>
              </div>
              <div className="modal-body p-0 bg-dark d-flex align-items-center justify-content-center position-relative overflow-hidden flex-grow-1">
                {previewLoading ? (
                  <div className="text-white text-center">
                    <div className="spinner-border spinner-border-sm text-light mb-2" role="status"></div>
                    <div className="small">Loading document...</div>
                  </div>
                ) : previewObjectUrl ? (
                  previewDoc.mimetype === 'application/pdf' ? (
                    <iframe
                      src={previewObjectUrl}
                      title={previewDoc.name}
                      width="100%"
                      height="100%"
                      className="border-0"
                    ></iframe>
                  ) : (
                    <img
                      src={previewObjectUrl}
                      alt={previewDoc.name}
                      style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                    />
                  )
                ) : (
                  <div className="text-white small">Failed to load inline preview.</div>
                )}
              </div>
              <div className="modal-footer border-theme py-2">
                <button
                  className="btn btn-outline-light btn-sm fw-medium border text-color-primary bg-body"
                  onClick={() => handleDownload(previewDoc)}
                >
                  <i className="bi bi-download me-1"></i> Download
                </button>
                <button type="button" className="btn btn-primary btn-sm fw-medium" onClick={() => setShowPreviewModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Documents;
