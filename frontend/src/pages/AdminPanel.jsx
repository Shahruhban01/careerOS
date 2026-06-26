import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import { getAdminUsers, getAdminStats, getAdminLogs } from '../api/adminApi.js';

const AdminPanel = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const { addToast } = useToast();

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [statsRes, usersRes, logsRes] = await Promise.all([
          getAdminStats(),
          getAdminUsers(),
          getAdminLogs(),
        ]);
        setStats(statsRes.data.stats);
        setUsers(usersRes.data.users);
        setLogs(logsRes.data.logs);
      } catch (err) {
        addToast(err.response?.data?.message || 'Failed to load admin data. You may not have admin access.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [addToast]);

  if (loading) return <div className="d-flex justify-content-center py-5"><div className="spinner-border text-primary"></div></div>;

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Admin Panel"
        subtitle="System overview, user management, and activity logs."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Admin' }]}
      />

      {/* Tab Navigation */}
      <ul className="nav nav-pills gap-2 mb-4 mt-2">
        {['overview', 'users', 'logs'].map(tab => (
          <li key={tab} className="nav-item">
            <button
              className={`nav-link btn btn-sm px-3 py-2 fw-medium ${activeTab === tab ? 'active' : 'bg-body-secondary text-color-secondary border border-theme'}`}
              onClick={() => setActiveTab(tab)}
              style={{ textTransform: 'capitalize' }}
            >
              {tab}
            </button>
          </li>
        ))}
      </ul>

      {/* Overview Tab */}
      {activeTab === 'overview' && stats && (
        <div className="row g-3">
          <div className="col-12 col-sm-6 col-xl-3">
            <StatCard title="Total Users" value={stats.totalUsers} icon="bi-people" colorClass="text-primary" bgClass="bg-primary-subtle" />
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <StatCard title="Total Applications" value={stats.totalApplications} icon="bi-send" colorClass="text-info" bgClass="bg-info-subtle" />
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <StatCard title="Total Interviews" value={stats.totalInterviews} icon="bi-mic" colorClass="text-warning" bgClass="bg-warning-subtle" />
          </div>
          <div className="col-12 col-sm-6 col-xl-3">
            <StatCard title="Total Resumes" value={stats.totalResumes} icon="bi-file-earmark-pdf" colorClass="text-success" bgClass="bg-success-subtle" />
          </div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="card border-theme bg-surface" style={{ borderRadius: '8px' }}>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr className="border-bottom border-theme">
                  <th className="text-color-muted fw-semibold small py-3 ps-4">User</th>
                  <th className="text-color-muted fw-semibold small py-3">Email</th>
                  <th className="text-color-muted fw-semibold small py-3">Role</th>
                  <th className="text-color-muted fw-semibold small py-3">Verified</th>
                  <th className="text-color-muted fw-semibold small py-3 pe-4">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user._id} className="border-bottom border-theme">
                    <td className="ps-4 fw-medium text-color-primary">{user.profile?.name || '—'}</td>
                    <td className="text-color-secondary small">{user.email}</td>
                    <td>
                      <span className={`badge rounded-pill ${user.role === 'admin' ? 'bg-danger-subtle text-danger' : 'bg-primary-subtle text-primary'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td>
                      {user.isVerified ? <i className="bi bi-check-circle-fill text-success"></i> : <i className="bi bi-x-circle text-danger"></i>}
                    </td>
                    <td className="text-color-muted small pe-4">{new Date(user.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="card border-theme bg-surface p-4" style={{ borderRadius: '8px' }}>
          <h6 className="fw-bold text-color-primary mb-3">Recent Activity</h6>
          {logs.length === 0 ? (
            <p className="text-color-muted small">No activity logged yet.</p>
          ) : (
            <div className="list-group list-group-flush">
              {logs.map(log => (
                <div key={log._id} className="list-group-item bg-transparent border-bottom border-theme px-0 py-3 d-flex justify-content-between align-items-center">
                  <div>
                    <span className="text-color-primary small fw-medium">{log.action}</span>
                    <span className={`badge ms-2 rounded-pill ${log.status === 'Rejected' ? 'bg-danger-subtle text-danger' : 'bg-primary-subtle text-primary'}`} style={{ fontSize: '0.65rem' }}>
                      {log.status}
                    </span>
                  </div>
                  <span className="text-color-muted small">{new Date(log.timestamp).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
