import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import DataTable from '../components/DataTable.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  getCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  getCompanyDetails,
} from '../api/companyApi.js';

const STATUS_COLORS = {
  Hiring:        'bg-success-subtle text-success-emphasis border-success-subtle',
  'No Openings': 'bg-secondary-subtle text-secondary-emphasis border-secondary-subtle',
  Freeze:        'bg-danger-subtle text-danger-emphasis border-danger-subtle',
  Unknown:       'bg-warning-subtle text-warning-emphasis border-warning-subtle',
};

const REFERRAL_COLORS = {
  'No Referral':    'bg-secondary-subtle text-secondary-emphasis border-secondary-subtle',
  Requested:       'bg-warning-subtle text-warning-emphasis border-warning-subtle',
  Received:        'bg-success-subtle text-success-emphasis border-success-subtle',
  'Follow-up Sent': 'bg-info-subtle text-info-emphasis border-info-subtle',
};

const Companies = () => {
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [selectedDetails, setSelectedDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  
  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editCompany, setEditCompany] = useState(null);
  const [saving, setSaving] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Subform states (Modal)
  const [recruiters, setRecruiters] = useState([]);
  const [newRecruiter, setNewRecruiter] = useState({ name: '', email: '', linkedIn: '', notes: '' });
  
  const [employees, setEmployees] = useState([]);
  const [newEmployee, setNewEmployee] = useState({ name: '', role: '', linkedIn: '', referralStatus: 'No Referral' });

  const [form, setForm] = useState({
    name: '',
    website: '',
    careersPage: '',
    hiringStatus: 'Unknown',
    notes: '',
  });

  const { addToast } = useToast();

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const res = await getCompanies();
      setCompanies(res.data.companies || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to fetch companies.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchDetails = async (id) => {
    setDetailsLoading(true);
    try {
      const res = await getCompanyDetails(id);
      setSelectedDetails(res.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load company details.', 'error');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleRowClick = (row) => {
    setSelectedCompanyId(row._id);
    fetchDetails(row._id);
  };

  const openAdd = () => {
    setEditCompany(null);
    setRecruiters([]);
    setEmployees([]);
    setNewRecruiter({ name: '', email: '', linkedIn: '', notes: '' });
    setNewEmployee({ name: '', role: '', linkedIn: '', referralStatus: 'No Referral' });
    setForm({
      name: '',
      website: '',
      careersPage: '',
      hiringStatus: 'Unknown',
      notes: '',
    });
    setShowModal(true);
  };

  const openEdit = (e, company) => {
    e.stopPropagation();
    setEditCompany(company);
    setRecruiters(company.recruiters || []);
    setEmployees(company.employees || []);
    setNewRecruiter({ name: '', email: '', linkedIn: '', notes: '' });
    setNewEmployee({ name: '', role: '', linkedIn: '', referralStatus: 'No Referral' });
    setForm({
      name: company.name || '',
      website: company.website || '',
      careersPage: company.careersPage || '',
      hiringStatus: company.hiringStatus || 'Unknown',
      notes: company.notes || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this company and all its contacts?')) return;
    try {
      await deleteCompany(id);
      addToast('Company CRM record deleted successfully', 'success');
      setCompanies((prev) => prev.filter((c) => c._id !== id));
      if (selectedCompanyId === id) {
        setSelectedCompanyId(null);
        setSelectedDetails(null);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete company', 'error');
    }
  };

  // Subform functions
  const addRecruiterToList = () => {
    if (!newRecruiter.name.trim()) return;
    setRecruiters((prev) => [...prev, { ...newRecruiter }]);
    setNewRecruiter({ name: '', email: '', linkedIn: '', notes: '' });
  };
  const removeRecruiterFromList = (idx) => {
    setRecruiters((prev) => prev.filter((_, i) => i !== idx));
  };

  const addEmployeeToList = () => {
    if (!newEmployee.name.trim()) return;
    setEmployees((prev) => [...prev, { ...newEmployee }]);
    setNewEmployee({ name: '', role: '', linkedIn: '', referralStatus: 'No Referral' });
  };
  const removeEmployeeFromList = (idx) => {
    setEmployees((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      addToast('Company Name is required', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      recruiters,
      employees,
    };

    try {
      if (editCompany) {
        const res = await updateCompany(editCompany._id, payload);
        addToast('Company record updated', 'success');
        setCompanies((prev) => prev.map((c) => (c._id === editCompany._id ? res.data.company : c)));
        if (selectedCompanyId === editCompany._id) {
          fetchDetails(editCompany._id);
        }
      } else {
        const res = await createCompany(payload);
        addToast('Company logged in CRM database', 'success');
        setCompanies((prev) => [...prev, res.data.company]);
      }
      setShowModal(false);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save company record', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Filter Logic
  const filteredCompanies = companies.filter((c) => {
    const cSearch = c.name?.toLowerCase().includes(search.toLowerCase());
    const cStatus = !filterStatus || c.hiringStatus === filterStatus;
    return cSearch && cStatus;
  });

  // Calculate statistics
  const stats = {
    total: companies.length,
    hiring: companies.filter(c => c.hiringStatus === 'Hiring').length,
    referrals: companies.filter(c => c.employees?.some(e => e.referralStatus === 'Received')).length,
    contacts: companies.reduce((acc, c) => acc + (c.recruiters?.length || 0) + (c.employees?.length || 0), 0),
  };

  const columns = [
    {
      key: 'name',
      label: 'Company Name',
      sortable: true,
      render: (row) => (
        <span className="fw-semibold text-color-primary">{row.name}</span>
      ),
    },
    {
      key: 'website',
      label: 'Website',
      render: (row) => (
        row.website ? (
          <a href={row.website} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-none text-truncate d-inline-block" style={{ maxWidth: '140px' }} onClick={(e) => e.stopPropagation()}>
            {row.website.replace(/^https?:\/\/(www\.)?/, '')}
            <i className="bi bi-box-arrow-up-right ms-1 small" style={{ fontSize: '0.65rem' }}></i>
          </a>
        ) : <span className="text-color-muted">—</span>
      ),
    },
    {
      key: 'hiringStatus',
      label: 'Hiring Status',
      sortable: true,
      render: (row) => {
        const cls = STATUS_COLORS[row.hiringStatus] || 'bg-light text-color-secondary border-theme';
        return (
          <span className={`badge border rounded-pill py-1 px-2.5 ${cls}`} style={{ fontSize: '0.7rem' }}>
            {row.hiringStatus}
          </span>
        );
      },
    },
    {
      key: 'contacts',
      label: 'Network',
      render: (row) => (
        <span className="text-color-secondary small">
          <i className="bi bi-people me-1"></i>
          {row.recruiters?.length || 0} recruiters · {row.employees?.length || 0} employees
        </span>
      ),
    },
    {
      key: 'actions',
      label: '',
      style: { textAlign: 'right' },
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end align-items-center">
          <button className="btn btn-sm btn-outline-secondary p-1 border-0" title="Edit" onClick={(e) => openEdit(e, row)}>
            <i className="bi bi-pencil" style={{ fontSize: '0.8rem' }}></i>
          </button>
          <button className="btn btn-sm btn-outline-danger p-1 border-0" title="Delete" onClick={(e) => handleDelete(e, row._id)}>
            <i className="bi bi-trash" style={{ fontSize: '0.8rem' }}></i>
          </button>
        </div>
      ),
    },
  ];

  const inputCls = 'form-control form-glass';
  const selectCls = 'form-select form-glass';
  const labelCls = 'form-label text-color-secondary small fw-semibold mb-1';

  return (
    <div>
      {/* Page Header */}
      <PageHeader
        title="Company CRM"
        subtitle="Manage target companies, log networking contacts, and view relational histories."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Company CRM' }]}
        actions={
          <button className="btn btn-sm btn-primary d-flex align-items-center gap-2" onClick={openAdd}>
            <i className="bi bi-plus-lg"></i>
            <span>Add Company</span>
          </button>
        }
      />

      {/* CRM Stats Grid */}
      {companies.length > 0 && (
        <div className="row g-3 mb-4">
          {[
            { label: 'Total Tracked', value: stats.total, icon: 'bi-building', color: 'var(--bs-primary)' },
            { label: 'Hiring Status Active', value: stats.hiring, icon: 'bi-briefcase', color: 'var(--bs-success)' },
            { label: 'Referrals Received', value: stats.referrals, icon: 'bi-person-badge', color: 'var(--bs-info)' },
            { label: 'Contacts Documented', value: stats.contacts, icon: 'bi-people', color: 'var(--bs-warning)' },
          ].map((stat, i) => (
            <div key={i} className="col-6 col-md-3">
              <StatCard {...stat} />
            </div>
          ))}
        </div>
      )}

      <div className="row g-3">
        {/* Table Panel */}
        <div className={selectedDetails ? 'col-12 col-xl-7' : 'col-12'}>
          {companies.length > 0 && (
            <div className="d-flex gap-2 mb-3 flex-wrap align-items-center">
              <div className="input-group input-group-sm flex-grow-1" style={{ maxWidth: '280px' }}>
                <span className="input-group-text bg-transparent border-theme text-color-muted">
                  <i className="bi bi-search" style={{ fontSize: '0.8rem' }}></i>
                </span>
                <input
                  type="text"
                  className="form-control form-glass"
                  placeholder="Search target company..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="form-select form-select-sm form-glass"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ width: '130px', height: '31px' }}
              >
                <option value="">All Statuses</option>
                {Object.keys(STATUS_COLORS).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          )}

          {loading ? (
            <div className="d-flex flex-column align-items-center justify-content-center spinner-container py-5">
              <div className="career-spinner mb-3" />
              <p className="text-color-muted small">Loading company database...</p>
            </div>
          ) : companies.length === 0 ? (
            <EmptyState
              icon="bi-building-up"
              title="CRM Database Empty"
              message="Log target companies, reference employee pipelines, and connect active job applications here."
              actionLabel="Add Company"
              onAction={openAdd}
            />
          ) : (
            <DataTable
              columns={columns}
              data={filteredCompanies}
              loading={loading}
              searchKeys={[]}
              onRowClick={handleRowClick}
            />
          )}
        </div>

        {/* Dynamic Detail Panel */}
        {selectedDetails && (
          <div className="col-12 col-xl-5">
            <div className="card p-3 border-theme" style={{ minHeight: '400px' }}>
              
              {/* Header Details */}
              <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom border-theme">
                <div>
                  <h5 className="fw-bold text-color-primary m-0">{selectedDetails.company.name}</h5>
                  <div className="d-flex gap-2.5 align-items-center mt-1.5 small text-color-secondary">
                    {selectedDetails.company.website && (
                      <a href={selectedDetails.company.website} target="_blank" rel="noopener noreferrer" className="text-decoration-none text-primary">
                        <i className="bi bi-globe me-1"></i>Website
                      </a>
                    )}
                    {selectedDetails.company.careersPage && (
                      <a href={selectedDetails.company.careersPage} target="_blank" rel="noopener noreferrer" className="text-decoration-none text-primary">
                        <i className="bi bi-briefcase me-1"></i>Careers Page
                      </a>
                    )}
                  </div>
                </div>
                <button className="btn btn-sm text-color-muted p-0 border-0" onClick={() => setSelectedDetails(null)}>
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>

              {detailsLoading ? (
                <div className="text-center py-5">
                  <div className="spinner-border spinner-border-sm text-primary" role="status" />
                </div>
              ) : (
                <div className="d-flex flex-column gap-4">
                  {/* Notes */}
                  {selectedDetails.company.notes && (
                    <div>
                      <span className="text-uppercase text-color-muted fw-bold d-block mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                        General Notes
                      </span>
                      <p className="text-color-secondary small mb-0 bg-body-tertiary p-2 rounded border border-theme" style={{ fontSize: '0.78rem' }}>{selectedDetails.company.notes}</p>
                    </div>
                  )}

                  {/* Recruiters section */}
                  <div>
                    <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                      Recruiter Contacts ({selectedDetails.company.recruiters?.length || 0})
                    </span>
                    {selectedDetails.company.recruiters?.length > 0 ? (
                      <div className="d-flex flex-column gap-1.5">
                        {selectedDetails.company.recruiters.map((r, i) => (
                          <div key={i} className="p-2 rounded border border-theme bg-body-tertiary" style={{ fontSize: '0.75rem' }}>
                            <div className="d-flex justify-content-between">
                              <span className="fw-semibold text-color-primary">{r.name}</span>
                              {r.linkedIn && (
                                <a href={r.linkedIn} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-none">
                                  <i className="bi bi-linkedin me-0.5"></i>LinkedIn
                                </a>
                              )}
                            </div>
                            {r.email && <div className="text-color-secondary"><i className="bi bi-envelope me-1"></i>{r.email}</div>}
                            {r.notes && <div className="text-color-muted mt-1" style={{ fontSize: '0.7rem' }}>{r.notes}</div>}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-color-muted small mb-0">No recruiter contacts recorded.</p>
                    )}
                  </div>

                  {/* Network section */}
                  <div>
                    <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                      Networking / Employee Pipelines ({selectedDetails.company.employees?.length || 0})
                    </span>
                    {selectedDetails.company.employees?.length > 0 ? (
                      <div className="d-flex flex-column gap-1.5">
                        {selectedDetails.company.employees.map((emp, i) => (
                          <div key={i} className="p-2 rounded border border-theme bg-body-tertiary" style={{ fontSize: '0.75rem' }}>
                            <div className="d-flex justify-content-between align-items-start">
                              <div>
                                <span className="fw-semibold text-color-primary">{emp.name}</span>
                                {emp.role && <span className="text-color-secondary d-block small" style={{ fontSize: '0.7rem' }}>{emp.role}</span>}
                              </div>
                              <span className={`badge border rounded-pill py-0.5 px-2 ${REFERRAL_COLORS[emp.referralStatus] || 'bg-light'}`} style={{ fontSize: '0.6rem' }}>
                                {emp.referralStatus}
                              </span>
                            </div>
                            {emp.linkedIn && (
                              <div className="mt-1">
                                <a href={emp.linkedIn} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-none">
                                  <i className="bi bi-linkedin me-0.5"></i>LinkedIn profile
                                </a>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-color-muted small mb-0">No employee contacts logged.</p>
                    )}
                  </div>

                  {/* Relational Histories: Job Applications */}
                  <div>
                    <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                      Job Applications List ({selectedDetails.pastApplications?.length || 0})
                    </span>
                    {selectedDetails.pastApplications?.length > 0 ? (
                      <div className="d-flex flex-column gap-1">
                        {selectedDetails.pastApplications.map((app) => (
                          <div key={app._id} className="d-flex justify-content-between align-items-center py-1.5 px-2 rounded border border-theme" style={{ fontSize: '0.75rem' }}>
                            <div>
                              <span className="text-color-primary fw-medium">{app.jobTitle}</span>
                              <span className="text-color-secondary d-block small" style={{ fontSize: '0.68rem' }}>
                                Logged {new Date(app.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill py-0.5 px-2" style={{ fontSize: '0.6rem' }}>
                              {app.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-color-muted small mb-0">No linked job applications found.</p>
                    )}
                  </div>

                  {/* Relational Histories: Interview history */}
                  <div>
                    <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                      Interview Records ({selectedDetails.interviewHistory?.length || 0})
                    </span>
                    {selectedDetails.interviewHistory?.length > 0 ? (
                      <div className="d-flex flex-column gap-1">
                        {selectedDetails.interviewHistory.map((int) => (
                          <div key={int._id} className="d-flex justify-content-between align-items-center py-1.5 px-2 rounded border border-theme" style={{ fontSize: '0.75rem' }}>
                            <div>
                              <span className="text-color-primary fw-medium">{int.round}</span>
                              <span className="text-color-secondary d-block small" style={{ fontSize: '0.68rem' }}>
                                Scheduled {new Date(int.date).toLocaleDateString()}
                              </span>
                            </div>
                            <span className="badge bg-info-subtle text-info border border-info-subtle rounded-pill py-0.5 px-2" style={{ fontSize: '0.6rem' }}>
                              {int.result}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-color-muted small mb-0">No past interviews logged.</p>
                    )}
                  </div>

                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Company Modal */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1060 }} onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
            <div className="modal-content border border-theme bg-surface shadow-lg" style={{ borderRadius: '6px' }}>
              
              <div className="modal-header border-bottom border-theme p-3 align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <div className="d-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary" style={{ width: '36px', height: '36px' }}>
                    <i className="bi bi-building fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-color-primary" style={{ fontSize: '1rem' }}>
                      {editCompany ? 'Edit Company CRM details' : 'Log Target Company'}
                    </h5>
                    <p className="text-color-muted small mb-0" style={{ fontSize: '0.75rem' }}>
                      {editCompany ? `Edit record for ${form.name}` : 'Append a target company and networking references'}
                    </p>
                  </div>
                </div>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowModal(false)}></button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="modal-body p-3 overflow-y-auto" style={{ maxHeight: '65vh' }}>
                  <div className="row g-3">
                    
                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Company Name *</label>
                      <input type="text" className={inputCls} placeholder="e.g. Stripe, Microsoft" value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))} required disabled={!!editCompany} />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Hiring Status *</label>
                      <select className={selectCls} value={form.hiringStatus} onChange={(e) => setForm(p => ({ ...p, hiringStatus: e.target.value }))} required>
                        <option value="Unknown">Unknown</option>
                        <option value="Hiring">Hiring</option>
                        <option value="No Openings">No Openings</option>
                        <option value="Freeze">Hiring Freeze</option>
                      </select>
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Official Website</label>
                      <input type="url" className={inputCls} placeholder="https://..." value={form.website} onChange={(e) => setForm(p => ({ ...p, website: e.target.value }))} />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Careers Page URL</label>
                      <input type="url" className={inputCls} placeholder="https://.../careers" value={form.careersPage} onChange={(e) => setForm(p => ({ ...p, careersPage: e.target.value }))} />
                    </div>

                    <div className="col-12">
                      <label className={labelCls}>Internal Notes / Research</label>
                      <textarea className={inputCls} rows="2" placeholder="Tech stack, employee size, seed stage notes..." value={form.notes} onChange={(e) => setForm(p => ({ ...p, notes: e.target.value }))} style={{ resize: 'vertical' }} />
                    </div>

                    <div className="col-12">
                      <hr className="border-theme my-1" />
                    </div>

                    {/* Recruiters Segment */}
                    <div className="col-12 col-lg-6">
                      <label className={labelCls}>Log Recruiter Contact</label>
                      <div className="border border-theme rounded p-2.5 bg-body-tertiary mb-2">
                        <div className="row g-2">
                          <div className="col-6">
                            <input type="text" className="form-control form-control-sm" placeholder="Name" value={newRecruiter.name} onChange={(e) => setNewRecruiter(p => ({ ...p, name: e.target.value }))} />
                          </div>
                          <div className="col-6">
                            <input type="email" className="form-control form-control-sm" placeholder="Email" value={newRecruiter.email} onChange={(e) => setNewRecruiter(p => ({ ...p, email: e.target.value }))} />
                          </div>
                          <div className="col-12">
                            <input type="url" className="form-control form-control-sm" placeholder="LinkedIn Profile" value={newRecruiter.linkedIn} onChange={(e) => setNewRecruiter(p => ({ ...p, linkedIn: e.target.value }))} />
                          </div>
                          <div className="col-9">
                            <input type="text" className="form-control form-control-sm" placeholder="Brief notes" value={newRecruiter.notes} onChange={(e) => setNewRecruiter(p => ({ ...p, notes: e.target.value }))} />
                          </div>
                          <div className="col-3 text-end">
                            <button type="button" className="btn btn-sm btn-outline-secondary w-100 py-1" onClick={addRecruiterToList}>Add</button>
                          </div>
                        </div>
                      </div>

                      {recruiters.length > 0 ? (
                        <div className="d-flex flex-column gap-1.5 overflow-y-auto" style={{ maxHeight: '150px' }}>
                          {recruiters.map((r, idx) => (
                            <div key={idx} className="d-flex justify-content-between align-items-center p-2 rounded border border-theme bg-surface" style={{ fontSize: '0.75rem' }}>
                              <div>
                                <span className="fw-semibold text-color-primary">{r.name}</span>
                                {r.email && <span className="text-color-secondary d-block small" style={{ fontSize: '0.7rem' }}>{r.email}</span>}
                              </div>
                              <button type="button" className="btn btn-link btn-sm p-0 text-danger text-decoration-none" onClick={() => removeRecruiterFromList(idx)}>
                                <i className="bi bi-trash"></i>
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : <p className="text-color-muted small mb-0">No recruiters saved to this form.</p>}
                    </div>

                    {/* Network Segment */}
                    <div className="col-12 col-lg-6">
                      <label className={labelCls}>Log Network Contact</label>
                      <div className="border border-theme rounded p-2.5 bg-body-tertiary mb-2">
                        <div className="row g-2">
                          <div className="col-6">
                            <input type="text" className="form-control form-control-sm" placeholder="Name" value={newEmployee.name} onChange={(e) => setNewEmployee(p => ({ ...p, name: e.target.value }))} />
                          </div>
                          <div className="col-6">
                            <input type="text" className="form-control form-control-sm" placeholder="Role / Title" value={newEmployee.role} onChange={(e) => setNewEmployee(p => ({ ...p, role: e.target.value }))} />
                          </div>
                          <div className="col-12">
                            <input type="url" className="form-control form-control-sm" placeholder="LinkedIn Profile" value={newEmployee.linkedIn} onChange={(e) => setNewEmployee(p => ({ ...p, linkedIn: e.target.value }))} />
                          </div>
                          <div className="col-8">
                            <select className="form-select form-select-sm" value={newEmployee.referralStatus} onChange={(e) => setNewEmployee(p => ({ ...p, referralStatus: e.target.value }))}>
                              <option value="No Referral">No Referral</option>
                              <option value="Requested">Referral Requested</option>
                              <option value="Received">Referral Received</option>
                              <option value="Follow-up Sent">Follow-up Sent</option>
                            </select>
                          </div>
                          <div className="col-4 text-end">
                            <button type="button" className="btn btn-sm btn-outline-secondary w-100 py-1" onClick={addEmployeeToList}>Add</button>
                          </div>
                        </div>
                      </div>

                      {employees.length > 0 ? (
                        <div className="d-flex flex-column gap-1.5 overflow-y-auto" style={{ maxHeight: '150px' }}>
                          {employees.map((emp, idx) => (
                            <div key={idx} className="d-flex justify-content-between align-items-center p-2 rounded border border-theme bg-surface" style={{ fontSize: '0.75rem' }}>
                              <div>
                                <span className="fw-semibold text-color-primary">{emp.name}</span>
                                {emp.role && <span className="text-color-secondary d-block small" style={{ fontSize: '0.7rem' }}>{emp.role}</span>}
                              </div>
                              <button type="button" className="btn btn-link btn-sm p-0 text-danger text-decoration-none" onClick={() => removeEmployeeFromList(idx)}>
                                <i className="bi bi-trash"></i>
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : <p className="text-color-muted small mb-0">No network employees saved to this form.</p>}
                    </div>

                  </div>
                </div>

                <div className="modal-footer border-top border-theme p-3">
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary px-4"
                    disabled={saving || !form.name.trim()}
                  >
                    {saving ? (
                      <span className="spinner-border spinner-border-sm" role="status"></span>
                    ) : (
                      <>
                        <i className="bi bi-check-lg me-1"></i>
                        <span>{editCompany ? 'Save Changes' : 'Log Company'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Companies;
