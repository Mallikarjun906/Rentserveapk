import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, getApiBase, logoutSession, readToken, readUser, unwrapItems } from '../services/api';

export default function AdminDashboard() {
  const user = readUser();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [appTypeFilter, setAppTypeFilter] = useState('all');
  const [appStatusFilter, setAppStatusFilter] = useState('pending');
  const [users, setUsers] = useState([]);
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [adminProperties, setAdminProperties] = useState([]);
  const [adminServices, setAdminServices] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [rejectionModal, setRejectionModal] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [suspendModal, setSuspendModal] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [documentModal, setDocumentModal] = useState(null);
  const previousFocusRef = useRef(null);

  // Authentication & Role Check
  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  // Load Admin Data
  async function loadAllData() {
    setLoading(true);
    setError('');
    try {
      const [statsRes, appsRes, usersRes, logsRes, ticketsRes, propsRes, srvRes] = await Promise.allSettled([
        api('admin/stats'),
        api('admin/applications', { query: { type: appTypeFilter, status: appStatusFilter } }),
        api('admin/users', { query: { limit: 100 } }),
        api('admin/audit-logs', { query: { limit: 50 } }),
        api('support'),
        api('admin/properties'),
        api('admin/services')
      ]);

      if (statsRes.status === 'fulfilled') setStats(statsRes.value);
      if (appsRes.status === 'fulfilled') setApplications(unwrapItems(appsRes.value));
      if (usersRes.status === 'fulfilled') {
        const uData = usersRes.value;
        setUsers(Array.isArray(uData?.users) ? uData.users : unwrapItems(uData));
      }
      if (logsRes.status === 'fulfilled') {
        const lData = logsRes.value;
        setAuditLogs(Array.isArray(lData?.logs) ? lData.logs : unwrapItems(lData));
      }
      if (ticketsRes.status === 'fulfilled') setSupportTickets(unwrapItems(ticketsRes.value));
      if (propsRes.status === 'fulfilled') setAdminProperties(propsRes.value?.properties || unwrapItems(propsRes.value));
      if (srvRes.status === 'fulfilled') setAdminServices(srvRes.value?.services || unwrapItems(srvRes.value));

      const failure = [statsRes, appsRes, usersRes].find(r => r.status === 'rejected');
      if (failure) {
        setError(failure.reason?.message || 'Some administrative data could not be fetched.');
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, [appTypeFilter, appStatusFilter]);

  useEffect(() => {
    const anyModalOpen = Boolean(documentModal || rejectionModal || suspendModal);
    if (!anyModalOpen) return undefined;
    if (!previousFocusRef.current) {
      previousFocusRef.current = document.activeElement;
    }
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (documentModal) closeDocumentViewer();
      else if (rejectionModal) setRejectionModal(null);
      else if (suspendModal) setSuspendModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [documentModal, rejectionModal, suspendModal]);

  useEffect(() => {
    if (!documentModal && !rejectionModal && !suspendModal && previousFocusRef.current) {
      previousFocusRef.current.focus?.();
      previousFocusRef.current = null;
    }
  }, [documentModal, rejectionModal, suspendModal]);

  // Decide application (Approve, Reject, Request Info)
  async function decide(id, decision, reason = '') {
    setBusyId(id);
    setNotice('');
    try {
      await api(`admin/applications/${id}`, {
        method: 'PATCH',
        body: { decision, note: reason }
      });
      setNotice(`Application ${decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'updated'}. User permissions updated.`);
      setRejectionModal(null);
      setRejectionReason('');
      await loadAllData();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId('');
    }
  }

  // Identity review verification (Aadhaar match)
  async function submitIdentityReview(app, status) {
    const note =
      status === 'match'
        ? 'Identity details reviewed and matched by admin.'
        : status === 'possible_mismatch'
        ? 'Identity details require clarification.'
        : 'Manual review required.';
    try {
      await api(`admin/provider-applications/${app.id || app._id}/identity-review`, {
        method: 'PATCH',
        body: { status, aadhaarName: app.aadhaarName || app.fullName || app.name, note }
      });
      setNotice('Identity review status saved.');
      await loadAllData();
    } catch (e) {
      setNotice(e.message);
    }
  }

  // User active state toggle
  async function toggleUserActive(targetUser) {
    const id = targetUser._id || targetUser.id;
    setBusyId(id);
    try {
      await api(`admin/users/${id}/status`, {
        method: 'PATCH',
        body: { isActive: targetUser.isActive === false }
      });
      setNotice(`User ${targetUser.name} active state updated.`);
      await loadAllData();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId('');
    }
  }

  // User suspension toggle
  async function handleSuspend(targetUser, action, reason = '') {
    const id = targetUser._id || targetUser.id;
    setBusyId(id);
    try {
      await api(`admin/users/${id}/suspend`, {
        method: 'PATCH',
        body: { action, reason }
      });
      setNotice(`User ${targetUser.name} ${action === 'suspend' ? 'suspended' : 're-instated'}.`);
      setSuspendModal(null);
      setSuspendReason('');
      await loadAllData();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId('');
    }
  }

  async function updatePropertyModeration(propertyId, updates) {
    setBusyId(propertyId);
    try {
      await api(`admin/properties/${propertyId}/status`, { method: 'PATCH', body: updates });
      setNotice('Property listing status updated.');
      await loadAllData();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId('');
    }
  }

  async function updateServiceModeration(serviceId, updates) {
    setBusyId(serviceId);
    try {
      await api(`admin/services/${serviceId}/status`, { method: 'PATCH', body: updates });
      setNotice('Service listing status updated.');
      await loadAllData();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId('');
    }
  }

  // Update Support Ticket Status
  async function updateTicketStatus(ticketId, status) {
    setBusyId(ticketId);
    try {
      await api(`support/${ticketId}/status`, {
        method: 'PATCH',
        body: { status }
      });
      setNotice('Support ticket updated.');
      await loadAllData();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusyId('');
    }
  }

  const filteredUsers = users.filter(u => userRoleFilter === 'all' || u.role === userRoleFilter);

  async function openDocumentViewer(title, path) {
    setDocumentModal({ title, loading: true, url: '', error: '' });
    try {
      const token = readToken();
      const res = await fetch(`${getApiBase()}/${path}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include'
      });
      if (!res.ok) throw new Error(`Could not load document (${res.status}).`);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      setDocumentModal({ title, loading: false, url: objectUrl, error: '' });
    } catch (err) {
      setDocumentModal({ title, loading: false, url: '', error: err.message });
    }
  }

  function closeDocumentViewer() {
    if (documentModal?.url) URL.revokeObjectURL(documentModal.url);
    setDocumentModal(null);
  }

  async function handleLogout() {
    if (window.confirm('Are you sure you want to exit the administrator console?')) {
      await logoutSession();
      navigate('/admin/login');
    }
  }

  return (
    <section className="wrap section admin-dashboard" style={{ maxWidth: '1200px', margin: '30px auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <span className="eyebrow" style={{ color: 'var(--red)' }}>ADMINISTRATOR CONTROL CONSOLE</span>
          <h1>Admin Dashboard</h1>
          <p className="muted" style={{ margin: 0 }}>
            Live governance data from MongoDB Atlas. Verification, approval, user management and system audits.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button className="btn btn-outline" onClick={loadAllData} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh Data'}
          </button>
          <button
            className="btn btn-small btn-outline"
            onClick={handleLogout}
            style={{ borderColor: 'var(--red)', color: 'var(--red)', fontWeight: 700 }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {notice && <div className="notice" role="status" style={{ marginTop: '16px' }}>{notice}</div>}
      {error && <div className="notice error" role="alert" style={{ marginTop: '16px' }}>{error}</div>}

      {/* Navigation Tabs */}
      <div
        className="search-tabs"
        role="tablist"
        style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          borderBottom: '2px solid var(--line)',
          margin: '24px 0 20px',
          paddingBottom: '8px'
        }}
      >
        {[
          ['overview', 'Overview'],
          ['applications', `Applications (${(stats?.pendingProviders || 0) + (stats?.pendingDrivers || 0) + (stats?.pendingStudents || 0)} Pending)`],
          ['properties', `Properties (${adminProperties.length})`],
          ['services', `Services (${adminServices.length})`],
          ['users', `User Management (${stats?.totalUsers || users.length})`],
          ['audit', 'Audit Logs'],
          ['support', `Support Tickets (${supportTickets.length})`]
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            className={activeTab === key ? 'btn btn-small' : 'btn btn-small btn-outline'}
            onClick={() => setActiveTab(key)}
            style={{ whiteSpace: 'nowrap' }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW METRICS */}
      {activeTab === 'overview' && (
        <div>
          <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <article className="dashboard-card" style={{ borderLeft: '4px solid #047857' }}>
              <span className="eyebrow">TOTAL GENUINE USERS</span>
              <h2>{stats?.totalUsers ?? users.length}</h2>
              <small>Customers, Providers, Drivers, Students</small>
            </article>
            <article className="dashboard-card" style={{ borderLeft: '4px solid #C8102E' }}>
              <span className="eyebrow">PENDING APPLICATIONS</span>
              <h2 style={{ color: 'var(--red)' }}>
                {(stats?.pendingProviders || 0) + (stats?.pendingDrivers || 0) + (stats?.pendingStudents || 0)}
              </h2>
              <small>
                {stats?.pendingProviders || 0} providers · {stats?.pendingDrivers || 0} drivers · {stats?.pendingStudents || 0} students
              </small>
            </article>
            <article className="dashboard-card" style={{ borderLeft: '4px solid #1D4ED8' }}>
              <span className="eyebrow">ACTIVE VERIFIED PROVIDERS</span>
              <h2>{stats?.approvedProviders ?? 0}</h2>
              <small>Approved trade specialists</small>
            </article>
            <article className="dashboard-card" style={{ borderLeft: '4px solid #D97706' }}>
              <span className="eyebrow">ACTIVE VERIFIED DRIVERS</span>
              <h2>{stats?.approvedDrivers ?? 0}</h2>
              <small>Approved auto & car operators</small>
            </article>
            <article className="dashboard-card" style={{ borderLeft: '4px solid #6D28D9' }}>
              <span className="eyebrow">VERIFIED STUDENTS</span>
              <h2>{stats?.approvedStudents ?? 0}</h2>
              <small>College verified partners</small>
            </article>
            <article className="dashboard-card" style={{ borderLeft: '4px solid #4B5563' }}>
              <span className="eyebrow">SUSPENDED ACCOUNTS</span>
              <h2>{stats?.suspendedAccounts ?? 0}</h2>
              <small>Accounts blocked by security</small>
            </article>
          </div>

          <div style={{ marginTop: '28px', padding: '24px', background: '#fff', borderRadius: '16px', border: '1px solid var(--line)' }}>
            <span className="eyebrow">QUICK ACTION DESK</span>
            <h2 style={{ margin: '8px 0 16px' }}>Pending Approvals Summary</h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                className="btn btn-small"
                onClick={() => {
                  setAppTypeFilter('provider');
                  setAppStatusFilter('pending');
                  setActiveTab('applications');
                }}
              >
                Review Providers ({stats?.pendingProviders || 0})
              </button>
              <button
                className="btn btn-small"
                onClick={() => {
                  setAppTypeFilter('driver');
                  setAppStatusFilter('pending');
                  setActiveTab('applications');
                }}
              >
                Review Drivers ({stats?.pendingDrivers || 0})
              </button>
              <button
                className="btn btn-small"
                onClick={() => {
                  setAppTypeFilter('student');
                  setAppStatusFilter('pending');
                  setActiveTab('applications');
                }}
              >
                Review Students ({stats?.pendingStudents || 0})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: APPLICATIONS & DOCUMENT VERIFICATION */}
      {activeTab === 'applications' && (
        <div>
          {/* Filters Bar */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '20px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700 }}>
              Type:
              <select
                value={appTypeFilter}
                onChange={e => setAppTypeFilter(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--line)', background: '#fff' }}
              >
                <option value="all">All Roles</option>
                <option value="provider">Service Providers</option>
                <option value="driver">Transport Drivers</option>
                <option value="student">Student Partners</option>
              </select>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700 }}>
              Status:
              <select
                value={appStatusFilter}
                onChange={e => setAppStatusFilter(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--line)', background: '#fff' }}
              >
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="all">All Statuses</option>
              </select>
            </label>
          </div>

          {applications.length ? (
            <div className="enquiry-list">
              {applications.map(app => (
                <article
                  className="enquiry-card"
                  key={app.id || app._id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    gap: '20px',
                    alignItems: 'start',
                    borderLeft: app.status === 'approved' ? '5px solid #16713c' : app.status === 'rejected' ? '5px solid var(--red)' : '5px solid #f0b800'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                      <span className="eyebrow" style={{ color: 'var(--red)' }}>
                        {app.applicationType?.toUpperCase() || 'PROVIDER'}
                      </span>
                      <span className={`status-pill status-${app.status}`}>
                        {app.status?.toUpperCase()}
                      </span>
                      {app.isDemo && (
                        <span style={{ fontSize: '10px', background: '#e0e7ff', color: '#3730a3', padding: '2px 8px', borderRadius: '99px', fontWeight: 700 }}>
                          DEMO RECORD
                        </span>
                      )}
                    </div>

                    <h2 style={{ margin: '4px 0', fontSize: '18px' }}>{app.fullName || app.name}</h2>
                    <p style={{ margin: '4px 0', fontSize: '14px' }}>
                      <b>Contact:</b> {app.email} · {app.phone} · <b>Location:</b> {app.city}, {app.taluk || app.district}
                    </p>

                    {/* Role Specific Fields */}
                    {app.applicationType === 'driver' && (
                      <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--muted)' }}>
                        <b>Vehicle:</b> {app.vehicleType?.toUpperCase()} ({app.vehicleRegistrationNumber || 'Reg pending'}) · <b>DL Number:</b> {app.drivingLicenceNumber || 'Not specified'}
                      </p>
                    )}

                    {app.applicationType === 'student' && (
                      <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--muted)' }}>
                        <b>College:</b> {app.collegeName} · <b>Student ID:</b> {app.studentIdNumber}
                      </p>
                    )}

                    {app.applicationType === 'provider' && (
                      <div style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--muted)' }}>
                        <b>Category:</b> {app.category} · <b>Experience:</b> {app.experience} · <b>Price:</b> {app.price}
                        {app.description && <p style={{ margin: '4px 0 0' }}>{app.description}</p>}
                      </div>
                    )}

                    {/* Documents List & Verification Viewers */}
                    <div style={{ marginTop: '12px' }}>
                      <span className="eyebrow" style={{ fontSize: '11px' }}>DOCUMENTS ATTACHED:</span>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
                        {(app.hasAadhaar || app.aadhaarDocumentAvailable) && (
                          <button
                            type="button"
                            className="btn btn-small btn-outline"
                            onClick={() => openDocumentViewer(`Aadhaar ID - ${app.fullName}`, `admin/applications/${app.id || app._id}/document/aadhaarDocument`)}
                          >
                            View Masked Aadhaar
                          </button>
                        )}
                        {(app.hasDrivingLicence || app.drivingLicenceAvailable) && (
                          <button
                            type="button"
                            className="btn btn-small btn-outline"
                            onClick={() => openDocumentViewer(`Driving Licence - ${app.fullName}`, `admin/applications/${app.id || app._id}/document/drivingLicenceDocument`)}
                          >
                            View Driving Licence
                          </button>
                        )}
                        {(app.hasStudentIdCard || app.studentIdCardAvailable) && (
                          <button
                            type="button"
                            className="btn btn-small btn-outline"
                            onClick={() => openDocumentViewer(`Student College ID - ${app.fullName}`, `admin/applications/${app.id || app._id}/document/studentIdCardDocument`)}
                          >
                            View College ID
                          </button>
                        )}
                        {(app.hasVehicleRc || app.vehicleRcAvailable) && (
                          <button
                            type="button"
                            className="btn btn-small btn-outline"
                            onClick={() => openDocumentViewer(`Vehicle RC - ${app.fullName}`, `admin/applications/${app.id || app._id}/document/vehicleRcDocument`)}
                          >
                            View Vehicle RC
                          </button>
                        )}
                        {app.hasAddressProof && (
                          <button
                            type="button"
                            className="btn btn-small btn-outline"
                            onClick={() => openDocumentViewer(`Address Proof - ${app.fullName}`, `admin/applications/${app.id || app._id}/document/addressProofDocument`)}
                          >
                            View Address Proof
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Review Note Display if Present */}
                    {app.reviewNote && (
                      <p style={{ marginTop: '8px', fontSize: '12px', color: 'var(--muted)' }}>
                        <b>Admin note:</b> {app.reviewNote}
                      </p>
                    )}
                  </div>

                  {/* Actions Row */}
                  <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <button
                      className="btn btn-small"
                      disabled={busyId === (app.id || app._id) || app.status === 'approved'}
                      onClick={() => decide(app.id || app._id, 'approve', 'Approved after administrator document review.')}
                      style={{ background: '#047857', borderColor: '#047857' }}
                    >
                      {busyId === (app.id || app._id) ? 'Saving…' : 'Approve'}
                    </button>

                    <button
                      className="btn btn-small btn-outline"
                      disabled={busyId === (app.id || app._id)}
                      onClick={() => {
                        setRejectionModal(app);
                        setRejectionReason('Documents could not be clearly verified. Please re-upload legible files.');
                      }}
                      style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
                    >
                      Reject / Request Fix
                    </button>

                    <button
                      className="btn btn-small btn-outline"
                      disabled={busyId === (app.id || app._id)}
                      onClick={() => decide(app.id || app._id, 'info', 'Clarification requested on address proof.')}
                    >
                      Request Info
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h2>No applications matching filter</h2>
              <p>Applications submitted by Providers, Drivers, and Students will appear here for verification.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: USER MANAGEMENT & SUSPENSION */}
      {activeTab === 'users' && (
        <div>
          {/* Role Filter */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '20px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700 }}>Filter by Role:</span>
            {['all', 'customer', 'provider', 'driver', 'student', 'admin'].map(r => (
              <button
                key={r}
                type="button"
                className={userRoleFilter === r ? 'btn btn-small' : 'btn btn-small btn-outline'}
                onClick={() => setUserRoleFilter(r)}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="enquiry-list">
            {filteredUsers.map(u => (
              <article
                className="enquiry-card"
                key={u._id || u.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '16px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span className="eyebrow">{u.role?.toUpperCase()}</span>
                    <span
                      style={{
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '99px',
                        fontWeight: 700,
                        background: u.isActive === false ? '#ffe4e6' : '#e4f7eb',
                        color: u.isActive === false ? '#9f1239' : '#166534'
                      }}
                    >
                      {u.isActive === false ? 'INACTIVE' : 'ACTIVE'}
                    </span>
                    {u.approvalStatus === 'suspended' && (
                      <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '99px', fontWeight: 700, background: '#fee2e2', color: '#991b1b' }}>
                        SUSPENDED
                      </span>
                    )}
                    {u.isDemo && (
                      <span style={{ fontSize: '10px', background: '#e0e7ff', color: '#3730a3', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                        DEMO
                      </span>
                    )}
                  </div>
                  <h2 style={{ margin: '4px 0', fontSize: '18px' }}>{u.name}</h2>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted)' }}>
                    {u.email} {u.phone ? `· ${u.phone}` : ''} · {u.location || 'Bagalkot'}
                  </p>
                  {u.suspendedReason && (
                    <small style={{ color: 'var(--red)', display: 'block', marginTop: '4px' }}>
                      Suspension reason: {u.suspendedReason}
                    </small>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  {/* Active / Inactive Toggle */}
                  <button
                    className="btn btn-small btn-outline"
                    disabled={u.role === 'admin' || busyId === (u._id || u.id)}
                    onClick={() => toggleUserActive(u)}
                  >
                    {busyId === (u._id || u.id) ? 'Saving…' : u.isActive === false ? 'Reactivate' : 'Deactivate'}
                  </button>

                  {/* Suspend / Unsuspend */}
                  {u.approvalStatus === 'suspended' ? (
                    <button
                      className="btn btn-small"
                      disabled={busyId === (u._id || u.id)}
                      onClick={() => handleSuspend(u, 'unsuspend')}
                      style={{ background: '#047857', borderColor: '#047857' }}
                    >
                      {busyId === (u._id || u.id) ? 'Saving…' : 'Unsuspend'}
                    </button>
                  ) : (
                    <button
                      className="btn btn-small btn-outline"
                      disabled={u.role === 'admin' || busyId === (u._id || u.id)}
                      onClick={() => {
                        setSuspendModal(u);
                        setSuspendReason('Violation of platform safety policies or fraudulent document submission.');
                      }}
                      style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
                    >
                      Suspend Account
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div>
          <div className="section-head">
            <div>
              <span className="eyebrow">SYSTEM SECURITY AUDIT</span>
              <h2>Activity & Audit Trail</h2>
              <p className="muted">Permanent chronological record of logins, role updates, suspensions and approvals.</p>
            </div>
          </div>

          {auditLogs.length ? (
            <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: '16px', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#faf8f7', borderBottom: '1px solid var(--line)' }}>
                      <th style={{ padding: '12px 16px' }}>Timestamp</th>
                      <th style={{ padding: '12px 16px' }}>Action</th>
                      <th style={{ padding: '12px 16px' }}>Admin / Operator</th>
                      <th style={{ padding: '12px 16px' }}>Target Account</th>
                      <th style={{ padding: '12px 16px' }}>Details / Reason</th>
                      <th style={{ padding: '12px 16px' }}>IP Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log._id || log.id} style={{ borderBottom: '1px solid var(--line)' }}>
                        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap', color: 'var(--muted)' }}>
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{ fontWeight: 700, color: 'var(--red)', fontSize: '11px', background: '#FDF2F4', padding: '3px 8px', borderRadius: '4px' }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {log.adminEmail || log.userId?.email || 'System'}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {log.targetUserEmail || (log.targetUserId?.email ?? '—')}
                        </td>
                        <td style={{ padding: '12px 16px', maxWidth: '300px' }}>
                          {log.details || log.reason || '—'}
                        </td>
                        <td style={{ padding: '12px 16px', color: 'var(--muted)' }}>
                          {log.ipAddress || 'Unavailable'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p>No audit log events recorded yet.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SUPPORT TICKETS */}
      {activeTab === 'support' && (
        <div>
          <div className="section-head">
            <div>
              <span className="eyebrow">HELP DESK</span>
              <h2>Provider & Customer Inquiries ({supportTickets.length})</h2>
            </div>
          </div>

          {supportTickets.length ? (
            <div className="enquiry-list">
              {supportTickets.map(t => (
                <article className="enquiry-card" key={t._id}>
                  <div>
                    <span className="eyebrow">{t.category} · STATUS: {t.status}</span>
                    <h3>{t.subject}</h3>
                    <p>{t.message}</p>
                    <small>User: {t.userId?.name || 'Account User'} ({t.userId?.email || ''})</small>
                  </div>
                  <div className="provider-actions">
                    <select
                      aria-label={`Support status for ${t.subject}`}
                      disabled={busyId === t._id}
                      value={t.status}
                      onChange={e => updateTicketStatus(t._id, e.target.value)}
                      style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--line)', background: '#fff' }}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No support requests submitted.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB: PROPERTIES MODERATION */}
      {activeTab === 'properties' && (
        <div>
          <div className="section-head">
            <div>
              <span className="eyebrow">LISTING GOVERNANCE</span>
              <h2>Property Listings ({adminProperties.length})</h2>
            </div>
          </div>
          {adminProperties.length ? (
            <div className="enquiry-list">
              {adminProperties.map((p) => (
                <article className="enquiry-card" key={p._id}>
                  <div>
                    <span className="eyebrow">
                      {p.type} · {p.status} · {p.availability ? 'available' : 'unavailable'}
                    </span>
                    <h3>{p.title}</h3>
                    <p>
                      {p.location} · ₹{p.rent}/{p.rentPeriod || 'month'}
                    </p>
                    <small>
                      Owner: {p.ownerId?.name || 'Owner'} ({p.ownerId?.email || p.ownerId?.phone || ''})
                    </small>
                  </div>
                  <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <select
                      aria-label={`Moderation status for ${p.title}`}
                      disabled={busyId === p._id}
                      value={p.status}
                      onChange={(e) => updatePropertyModeration(p._id, { status: e.target.value })}
                      style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--line)', background: '#fff' }}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="rented">Rented</option>
                      <option value="closed">Closed</option>
                    </select>
                    <button
                      type="button"
                      disabled={busyId === p._id}
                      className="btn btn-small btn-outline"
                      onClick={() => updatePropertyModeration(p._id, { availability: !p.availability })}
                    >
                      {busyId === p._id ? 'Saving…' : p.availability ? 'Hide Availability' : 'Mark Available'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No properties found in the database.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB: SERVICES MODERATION */}
      {activeTab === 'services' && (
        <div>
          <div className="section-head">
            <div>
              <span className="eyebrow">SERVICE GOVERNANCE</span>
              <h2>Service Listings ({adminServices.length})</h2>
            </div>
          </div>
          {adminServices.length ? (
            <div className="enquiry-list">
              {adminServices.map((s) => (
                <article className="enquiry-card" key={s._id}>
                  <div>
                    <span className="eyebrow">
                      {s.categoryId?.name || 'Service'} · {s.status} · {s.availability ? 'available' : 'paused'}
                    </span>
                    <h3>{s.title}</h3>
                    <p>
                      {s.location} · ₹{s.priceRange?.min || 0}–₹{s.priceRange?.max || 0}
                    </p>
                    <small>
                      Provider: {s.providerId?.name || 'Provider'} ({s.providerId?.email || s.providerId?.phone || ''})
                    </small>
                  </div>
                  <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <select
                      aria-label={`Moderation status for ${s.title}`}
                      disabled={busyId === s._id}
                      value={s.status}
                      onChange={(e) => updateServiceModeration(s._id, { status: e.target.value })}
                      style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--line)', background: '#fff' }}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="filled">Filled</option>
                      <option value="closed">Closed</option>
                    </select>
                    <button
                      type="button"
                      disabled={busyId === s._id}
                      className="btn btn-small btn-outline"
                      onClick={() => updateServiceModeration(s._id, { availability: !s.availability })}
                    >
                      {busyId === s._id ? 'Saving…' : s.availability ? 'Pause Listing' : 'Activate Listing'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No service listings found in the database.</p>
            </div>
          )}
        </div>
      )}

      {/* MODAL: DOCUMENT VIEWER */}
      {documentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-document-modal-title"
          onClick={closeDocumentViewer}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'grid', placeItems: 'center', zIndex: 100, padding: '20px' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', padding: '24px', borderRadius: '16px', maxWidth: '700px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 id="admin-document-modal-title" style={{ margin: 0, fontSize: '18px' }}>{documentModal.title}</h2>
              <button
                type="button"
                autoFocus
                className="btn btn-small btn-outline"
                onClick={closeDocumentViewer}
              >
                Close
              </button>
            </div>
            <div style={{ minHeight: '300px', display: 'grid', placeItems: 'center', background: '#f8f8f8', borderRadius: '12px', overflow: 'hidden' }}>
              {documentModal.loading ? (
                <p className="muted">Loading encrypted document…</p>
              ) : documentModal.error ? (
                <div className="notice error">{documentModal.error}</div>
              ) : (
                <iframe
                  src={documentModal.url}
                  title="Document viewer"
                  style={{ width: '100%', height: '450px', border: 'none' }}
                />
              )}
            </div>
            <p className="muted tiny" style={{ marginTop: '12px' }}>
              Document delivered through authorized administrator stream. Confidential record for verification only.
            </p>
          </div>
        </div>
      )}

      {/* MODAL: REJECTION REASON */}
      {rejectionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-rejection-modal-title"
          onClick={() => setRejectionModal(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'grid', placeItems: 'center', zIndex: 100, padding: '20px' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', padding: '24px', borderRadius: '16px', maxWidth: '500px', width: '100%' }}>
            <span className="eyebrow" style={{ color: 'var(--red)' }}>APPLICATION DECISION</span>
            <h2 id="admin-rejection-modal-title" style={{ margin: '8px 0', fontSize: '18px' }}>Reject or Request Fix: {rejectionModal.fullName}</h2>
            <p className="muted" style={{ fontSize: '13px' }}>
              Please specify the rejection or resubmission reason. The user will be notified in their portal to upload corrected documents.
            </p>
            <textarea
              autoFocus
              rows={4}
              value={rejectionReason}
              onChange={e => setRejectionReason(e.target.value)}
              placeholder="e.g. Driving licence photo was blurry. Please upload a clear colour scan."
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--line)', margin: '12px 0' }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setRejectionModal(null)}>Cancel</button>
              <button
                type="button"
                className="btn"
                disabled={busyId === (rejectionModal.id || rejectionModal._id)}
                onClick={() => decide(rejectionModal.id || rejectionModal._id, 'reject', rejectionReason)}
              >
                {busyId === (rejectionModal.id || rejectionModal._id) ? 'Submitting…' : 'Submit Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SUSPENSION REASON */}
      {suspendModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-suspend-modal-title"
          onClick={() => setSuspendModal(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'grid', placeItems: 'center', zIndex: 100, padding: '20px' }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', padding: '24px', borderRadius: '16px', maxWidth: '500px', width: '100%' }}>
            <span className="eyebrow" style={{ color: 'var(--red)' }}>ACCOUNT SUSPENSION</span>
            <h2 id="admin-suspend-modal-title" style={{ margin: '8px 0', fontSize: '18px' }}>Suspend Account: {suspendModal.name}</h2>
            <p className="muted" style={{ fontSize: '13px' }}>
              Suspended accounts are immediately blocked from logging in or booking on NUK RentServe.
            </p>
            <textarea
              autoFocus
              rows={3}
              value={suspendReason}
              onChange={e => setSuspendReason(e.target.value)}
              placeholder="State reason for suspension (will be logged in audit trail)..."
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--line)', margin: '12px 0' }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={() => setSuspendModal(null)}>Cancel</button>
              <button
                type="button"
                className="btn"
                disabled={busyId === (suspendModal._id || suspendModal.id)}
                style={{ background: 'var(--red)', borderColor: 'var(--red)' }}
                onClick={() => handleSuspend(suspendModal, 'suspend', suspendReason)}
              >
                {busyId === (suspendModal._id || suspendModal.id) ? 'Suspending…' : 'Confirm Account Suspension'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
