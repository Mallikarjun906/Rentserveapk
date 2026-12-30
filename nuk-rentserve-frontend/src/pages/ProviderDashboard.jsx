import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Edit3, Trash2, Power, MessageSquare, Eye, Settings, CheckCircle2, X, ArrowRight, Inbox } from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { useToast } from '../context/ToastContext';
import TransportChat from '../components/TransportChat.jsx';
import TransportTripTracker from '../components/TransportTripTracker.jsx';
import LiveLocationMap from '../components/LiveLocationMap.jsx';

const statusLabel = (value) =>
  ({
    pending: 'Pending review',
    info: 'More information requested',
    approved: 'Approved',
    verified: 'Approved',
    rejected: 'Rejected',
  }[value] ||
    value ||
    'Not available');

export default function ProviderDashboard() {
  const user = readUser();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [myServices, setMyServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [transport, setTransport] = useState([]);
  const [assignedTrips, setAssignedTrips] = useState([]);
  const [isOnline, setIsOnline] = useState(user?.isOnline !== false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    bio: '',
    skills: '',
    experienceYears: 0,
  });
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState({
    categoryId: '',
    title: '',
    description: '',
    location: '',
    minPrice: '',
    maxPrice: '',
    payUnit: 'hour',
    workHours: '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    setError('');
    const results = await Promise.allSettled([
      api('providers/me'),
      api('services/mine'),
      api('enquiries/received'),
      api('transport-bookings/available'),
      api('transport-bookings/assigned'),
      api('categories'),
      api('users/me'),
    ]);

    if (results[0].status === 'fulfilled') {
      const p = results[0].value;
      setProfile(p);
      setProfileForm({
        displayName: p.displayName || user?.name || '',
        bio: p.bio || '',
        skills: Array.isArray(p.skills) ? p.skills.join(', ') : '',
        experienceYears: p.experienceYears || 0,
      });
    } else if (!String(results[0].reason?.message || '').includes('Provider profile not found')) {
      setError(results[0].reason?.message || 'Could not load provider profile.');
    }

    if (results[1].status === 'fulfilled') setMyServices(unwrapItems(results[1].value));
    if (results[2].status === 'fulfilled') setEnquiries(unwrapItems(results[2].value));
    if (results[3].status === 'fulfilled') setTransport(unwrapItems(results[3].value));
    if (results[4].status === 'fulfilled') setAssignedTrips(unwrapItems(results[4].value));
    if (results[5].status === 'fulfilled') setCategories(unwrapItems(results[5].value));
    if (results[6].status === 'fulfilled') {
      const me = results[6].value;
      if (me && me.isOnline !== undefined) setIsOnline(Boolean(me.isOnline));
    }

    const coreFailures = [results[0], results[1], results[2], results[3]].filter((r) => r.status === 'rejected');
    if (coreFailures.length === 4) {
      setError(coreFailures[0].reason?.message || 'Could not load dashboard data.');
    }
    setLoading(false);
  }, [user?.name]);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 8000);
    return () => window.clearInterval(timer);
  }, [load, refreshKey]);

  if (user?.role !== 'provider' && user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  async function toggleOnlineAvailability() {
    const next = !isOnline;
    try {
      await api('users/me', { method: 'PATCH', body: { isOnline: next } });
      setIsOnline(next);
      showToast(next ? 'You are now shown as Available.' : 'You are now shown as Unavailable.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update availability.', 'error');
    }
  }

  async function saveProfileChanges(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api('providers/me', {
        method: 'PATCH',
        body: {
          displayName: profileForm.displayName.trim(),
          bio: profileForm.bio.trim(),
          skills: profileForm.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          experienceYears: Number(profileForm.experienceYears) || 0,
        },
      });
      setEditingProfile(false);
      showToast('Provider profile updated.', 'success');
      setRefreshKey((n) => n + 1);
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function startEditService(srv) {
    setEditingService(srv);
    setServiceForm({
      categoryId: srv.categoryId?._id || srv.categoryId || '',
      title: srv.title || '',
      description: srv.description || '',
      location: srv.location || '',
      minPrice: srv.priceRange?.min ?? 0,
      maxPrice: srv.priceRange?.max ?? 0,
      payUnit: srv.payUnit || 'hour',
      workHours: srv.workHours || '',
    });
  }

  async function saveServiceChanges(e) {
    e.preventDefault();
    if (!editingService) return;
    setSubmitting(true);
    try {
      await api(`services/${editingService._id || editingService.id}`, {
        method: 'PATCH',
        body: {
          categoryId: serviceForm.categoryId || undefined,
          title: serviceForm.title.trim(),
          description: serviceForm.description.trim(),
          location: serviceForm.location.trim(),
          priceRange: {
            min: Number(serviceForm.minPrice) || 0,
            max: Number(serviceForm.maxPrice) || Number(serviceForm.minPrice) || 0,
          },
          payUnit: serviceForm.payUnit,
          workHours: serviceForm.workHours.trim(),
        },
      });
      setEditingService(null);
      showToast('Service listing updated.', 'success');
      setRefreshKey((n) => n + 1);
    } catch (err) {
      showToast(err.message || 'Could not update service.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleServiceAvailability(srv) {
    const id = srv._id || srv.id;
    setActionId(id);
    try {
      await api(`services/${id}`, {
        method: 'PATCH',
        body: { availability: !srv.availability },
      });
      showToast(
        !srv.availability ? 'Service marked available.' : 'Service paused.',
        'success'
      );
      setRefreshKey((n) => n + 1);
    } catch (err) {
      showToast(err.message || 'Could not update availability.', 'error');
    } finally {
      setActionId('');
    }
  }

  async function deleteService(id) {
    if (!window.confirm('Permanently delete this service listing?')) return;
    setActionId(id);
    try {
      await api(`services/${id}`, { method: 'DELETE' });
      showToast('Service listing deleted.', 'success');
      setRefreshKey((n) => n + 1);
    } catch (err) {
      showToast(err.message || 'Could not delete service.', 'error');
    } finally {
      setActionId('');
    }
  }

  async function shareDispatchLocation() {
    setNotice('');
    if (!navigator.geolocation) {
      setNotice('Location is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await api('transport-bookings/location', {
            method: 'PATCH',
            body: {
              locationCoordinates: {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              },
            },
          });
          setNotice('Your dispatch location is updated. Nearby requests can now be matched by distance.');
          setRefreshKey((n) => n + 1);
        } catch (e) {
          setNotice(e.message);
        }
      },
      () =>
        setNotice(
          'Location permission was not granted. You can still receive requests using your registered service area.'
        ),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function respond(id, status) {
    setActionId(id);
    setNotice('');
    try {
      await api(`transport-bookings/${id}/status`, { method: 'PATCH', body: { status } });
      setNotice(
        status === 'accepted'
          ? 'Request accepted. The customer request is now assigned to you.'
          : 'Request declined. It remains available to other eligible providers.'
      );
      setRefreshKey((n) => n + 1);
    } catch (e) {
      setNotice(e.message);
    } finally {
      setActionId('');
    }
  }

  async function openCustomerChat(customerId, listingId, title) {
    if (!customerId) return;
    try {
      const res = await api('chat/conversation', {
        method: 'POST',
        body: {
          recipientId: customerId,
          ...(listingId ? { serviceId: listingId } : {}),
          title: title || 'Service Enquiry',
        },
      });
      const convId = res?.conversationId || res?.id || res?.bookingId;
      navigate(convId ? `/messages/${convId}` : '/messages');
    } catch (err) {
      showToast(err.message || 'Unable to start chat.', 'error');
    }
  }

  const appStatus = profile?.verificationStatus || profile?.status || 'pending';

  return (
    <section className="wrap section provider-dashboard">
      <div className="page-title">
        <span className="eyebrow">PROVIDER WORKSPACE</span>
        <h1>Welcome, {profile?.displayName || user?.name || 'Provider'}.</h1>
        <p>Manage service listings, availability status, customer enquiries, bookings, and support tickets.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
          {['approved', 'verified'].includes(appStatus) && (
            <Link className="btn btn-small" to="/add-service">
              + Publish Service Listing
            </Link>
          )}
          <button
            type="button"
            onClick={toggleOnlineAvailability}
            className="btn btn-small btn-outline"
            style={{
              borderColor: isOnline ? '#047857' : '#94a3b8',
              color: isOnline ? '#047857' : '#4B5563',
            }}
          >
            <Power size={13} />
            {isOnline ? 'Status: Available' : 'Status: Offline'}
          </button>
          <button
            type="button"
            className="btn btn-small btn-outline"
            onClick={() => setEditingProfile((v) => !v)}
          >
            <Settings size={13} /> Edit Bio &amp; Skills
          </button>
          <Link className="btn btn-small btn-outline" to="/messages">
            <MessageSquare size={13} /> Messages
          </Link>
          <Link className="btn btn-small btn-outline" to="/my-bookings">
            Service Bookings
          </Link>
          <Link className="btn btn-small btn-outline" to="/provider/contact-support">
            Contact Support
          </Link>
        </div>
      </div>

      <div className="provider-status-panel">
        <div>
          <span className="eyebrow">APPLICATION STATUS</span>
          <h2>{statusLabel(appStatus)}</h2>
          <p>
            {profile?.reviewNote ||
              (['approved', 'verified'].includes(appStatus)
                ? 'Your provider account is approved. You can publish services and receive customer bookings.'
                : appStatus === 'rejected'
                ? 'Please contact support if you need clarification.'
                : 'Your application is awaiting review. Some provider functions are available only after approval.')}
          </p>
        </div>
        <span className={`status-pill status-${appStatus}`}>{statusLabel(appStatus)}</span>
      </div>

      {editingProfile && (
        <form
          onSubmit={saveProfileChanges}
          className="auth-card form-stack"
          style={{ maxWidth: '680px', marginBottom: '24px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Edit Provider Profile</h2>
            <button type="button" onClick={() => setEditingProfile(false)} className="btn btn-small btn-outline">
              <X size={13} /> Close
            </button>
          </div>
          <label>
            Display Name
            <input
              required
              value={profileForm.displayName}
              onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
            />
          </label>
          <label>
            Bio / Service Summary
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
            />
          </label>
          <div className="form-two">
            <label>
              Skills (comma-separated)
              <input
                value={profileForm.skills}
                onChange={(e) => setProfileForm({ ...profileForm, skills: e.target.value })}
                placeholder="Wiring, Pipe fitting, AC servicing"
              />
            </label>
            <label>
              Years of Experience
              <input
                type="number"
                min={0}
                max={80}
                value={profileForm.experienceYears}
                onChange={(e) => setProfileForm({ ...profileForm, experienceYears: e.target.value })}
              />
            </label>
          </div>
          <button type="submit" disabled={submitting} className="btn">
            {submitting ? 'Saving Profile…' : 'Save Profile'}
          </button>
        </form>
      )}

      {editingService && (
        <form
          onSubmit={saveServiceChanges}
          className="auth-card form-stack"
          style={{ maxWidth: '680px', marginBottom: '24px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Edit Service: {editingService.title}</h2>
            <button type="button" onClick={() => setEditingService(null)} className="btn btn-small btn-outline">
              <X size={13} /> Cancel
            </button>
          </div>
          <label>
            Category
            <select
              value={serviceForm.categoryId}
              onChange={(e) => setServiceForm({ ...serviceForm, categoryId: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Title
            <input
              required
              value={serviceForm.title}
              onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              required
              rows={3}
              value={serviceForm.description}
              onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
            />
          </label>
          <div className="form-two">
            <label>
              Min Price (₹)
              <input
                type="number"
                min={0}
                required
                value={serviceForm.minPrice}
                onChange={(e) => setServiceForm({ ...serviceForm, minPrice: e.target.value })}
              />
            </label>
            <label>
              Max Price (₹)
              <input
                type="number"
                min={0}
                required
                value={serviceForm.maxPrice}
                onChange={(e) => setServiceForm({ ...serviceForm, maxPrice: e.target.value })}
              />
            </label>
          </div>
          <div className="form-two">
            <label>
              Pay Unit
              <select
                value={serviceForm.payUnit}
                onChange={(e) => setServiceForm({ ...serviceForm, payUnit: e.target.value })}
              >
                <option value="hour">Per Hour</option>
                <option value="day">Per Day</option>
                <option value="week">Per Week</option>
                <option value="month">Per Month</option>
                <option value="fixed">Fixed Visit</option>
              </select>
            </label>
            <label>
              Service Area / City
              <input
                required
                value={serviceForm.location}
                onChange={(e) => setServiceForm({ ...serviceForm, location: e.target.value })}
              />
            </label>
          </div>
          <label>
            Work Hours
            <input
              value={serviceForm.workHours}
              onChange={(e) => setServiceForm({ ...serviceForm, workHours: e.target.value })}
              placeholder="e.g. 9:00 AM - 7:00 PM"
            />
          </label>
          <button type="submit" disabled={submitting} className="btn">
            {submitting ? 'Saving Changes…' : 'Save Service Changes'}
          </button>
        </form>
      )}

      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading your dashboard…</div>
      ) : (
        <>
          <div className="dashboard-grid provider-metrics">
            <article className="dashboard-card">
              <span className="eyebrow">PUBLISHED SERVICES</span>
              <h2>{myServices.length}</h2>
              <p>Active and draft service listings.</p>
            </article>
            <article className="dashboard-card">
              <span className="eyebrow">CUSTOMER ENQUIRIES</span>
              <h2>{enquiries.length}</h2>
              <p>Requests connected to listings you own.</p>
            </article>
            <article className="dashboard-card">
              <span className="eyebrow">MATCHING TRANSPORT REQUESTS</span>
              <h2>{transport.length}</h2>
              <p>Requests matching your approved transport category.</p>
            </article>
          </div>

          <div className="section-head">
            <div>
              <span className="eyebrow">MY SERVICE CATALOGUE</span>
              <h2>Your service listings ({myServices.length})</h2>
            </div>
            {['approved', 'verified'].includes(appStatus) && (
              <Link className="btn btn-small" to="/add-service">
                + Add Service
              </Link>
            )}
          </div>
          {myServices.length ? (
            <div className="enquiry-list">
              {myServices.map((srv) => {
                const sid = srv._id || srv.id;
                return (
                  <article className="enquiry-card" key={sid}>
                    <div>
                      <span className="eyebrow">
                        {srv.categoryId?.name || srv.category || 'Service'} · {srv.status} ·{' '}
                        {srv.availability ? 'AVAILABLE' : 'PAUSED'}
                      </span>
                      <h3>{srv.title}</h3>
                      <p>
                        {srv.location} · {srv.price || `₹${srv.priceRange?.min || 0}`}
                      </p>
                      <small>{srv.workHours || 'Flexible timing'}</small>
                    </div>
                    <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <Link to={`/services/${sid}`} className="btn btn-small btn-outline">
                        <Eye size={13} /> View
                      </Link>
                      <button type="button" disabled={actionId === sid} className="btn btn-small btn-outline" onClick={() => startEditService(srv)}>
                        <Edit3 size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={actionId === sid}
                        className="btn btn-small btn-outline"
                        onClick={() => toggleServiceAvailability(srv)}
                      >
                        <CheckCircle2 size={13} />
                        {actionId === sid ? 'Saving…' : srv.availability ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        disabled={actionId === sid}
                        className="btn btn-small btn-outline"
                        style={{ borderColor: '#dc2626', color: '#dc2626' }}
                        onClick={() => deleteService(sid)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No service listings created yet</h3>
              <p>Publish a service listing so customers can find and book your trade directly.</p>
            </div>
          )}

          <div className="section-head" style={{ marginTop: '40px' }}>
            <div>
              <span className="eyebrow">CUSTOMER CONTACT</span>
              <h2>Your enquiries ({enquiries.length})</h2>
            </div>
            <button className="btn btn-outline" onClick={() => setRefreshKey((n) => n + 1)}>
              Refresh
            </button>
          </div>
          {enquiries.length ? (
            <div className="enquiry-list">
              {enquiries.map((item) => (
                <article className="enquiry-card" key={item._id || item.id}>
                  <div>
                    <span className="eyebrow">
                      {item.listingType} · {item.contactStatus || 'pending'}
                    </span>
                    <h3>{item.listingId?.title || item.listingTitle || 'Listing enquiry'}</h3>
                    <p>{item.message}</p>
                    <small>
                      Customer: {item.customerId?.name || 'Customer'}{' '}
                      {item.customerId?.phone ? `· ${item.customerId.phone}` : ''}
                    </small>
                  </div>
                  <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    {item.customerId?._id && (
                      <button
                        type="button"
                        className="btn btn-small btn-outline"
                        onClick={() =>
                          openCustomerChat(item.customerId._id, item.listingId?._id || item.listingId, item.listingTitle)
                        }
                      >
                        <MessageSquare size={13} /> Chat
                      </button>
                    )}
                    <select
                      aria-label="Enquiry status"
                      disabled={actionId === item._id}
                      value={item.contactStatus || 'pending'}
                      onChange={async (e) => {
                        setActionId(item._id);
                        try {
                          await api(`enquiries/${item._id}/status`, {
                            method: 'PATCH',
                            body: { contactStatus: e.target.value },
                          });
                          setRefreshKey((n) => n + 1);
                        } catch (err) {
                          setNotice(err.message);
                        } finally {
                          setActionId('');
                        }
                      }}
                    >
                      <option value="pending" disabled>
                        Pending
                      </option>
                      <option value="contacted">Contacted</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No enquiries yet</h3>
              <p>Customer enquiries related to your existing listings will appear here.</p>
            </div>
          )}

          <div className="section-head provider-transport-heading">
            <div>
              <span className="eyebrow">LIVE GPS LOCATION</span>
              <h2>Share Dispatch Location</h2>
              <p className="muted">
                Enable or stop real-time browser GPS sharing so approved requests match your live position.
              </p>
            </div>
          </div>
          <div style={{ marginBottom: '24px' }}>
            <LiveLocationMap enabled={['approved', 'verified'].includes(appStatus)} title="Provider Dispatch GPS Map" />
          </div>
          {transport.length ? (
            <div className="enquiry-list">
              {transport.map((item) => (
                <article className="enquiry-card" key={item._id}>
                  <div>
                    <span className="eyebrow">{item.vehicleType} · pending</span>
                    <h3 className="inline-flex flex-wrap items-center gap-1.5">
                      <span>{item.pickup}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                      <span>{item.destination}</span>
                    </h3>
                    <p>
                      {new Date(item.scheduledAt).toLocaleString()} · {item.details || 'No additional details'}
                    </p>
                    <small>
                      Requested by {item.customerId?.name || 'Customer'}
                      {item.customerId?.phone ? ` · ${item.customerId.phone}` : ''}
                    </small>
                  </div>
                  <div className="provider-actions">
                    <button className="btn" disabled={actionId === item._id} onClick={() => respond(item._id, 'accepted')}>
                      {actionId === item._id ? 'Saving…' : 'Accept request'}
                    </button>
                    <button
                      className="btn btn-outline"
                      disabled={actionId === item._id}
                      onClick={() => respond(item._id, 'rejected')}
                    >
                      Decline
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Inbox size={22} className="mx-auto mb-2 text-[#C8102E]" aria-hidden="true" />
              <h3>No matching requests</h3>
              <p>When customers submit transport requests matching your approved category, they will appear here.</p>
            </div>
          )}

          <div className="section-head provider-transport-heading">
            <div>
              <span className="eyebrow">ACCEPTED TRIPS</span>
              <h2>Trips assigned to you</h2>
              <p className="muted">Chat is available only to you and the customer assigned to the booking.</p>
            </div>
          </div>
          {assignedTrips.length ? (
            <div className="enquiry-list">
              {assignedTrips.map((item) => (
                <article className="enquiry-card accepted-trip-card" key={item._id}>
                  <div>
                    <span className="eyebrow">
                      {item.vehicleType} · {item.status}
                    </span>
                    <h3 className="inline-flex flex-wrap items-center gap-1.5">
                      <span>{item.pickup}</span>
                      <ArrowRight size={14} aria-hidden="true" />
                      <span>{item.destination}</span>
                    </h3>
                    <p>{new Date(item.scheduledAt).toLocaleString()}</p>
                    <small>Customer: {item.customerId?.name || 'Customer'}</small>
                  </div>
                  <TransportTripTracker booking={item} role="provider" onChanged={() => setRefreshKey((n) => n + 1)} />
                  <TransportChat bookingId={item._id} title={`Chat · ${item.vehicleType}`} />
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Accepted transport trips will appear here, with a private chat for each booking.</p>
            </div>
          )}
        </>
      )}
      <div className="provider-support-cta">
        <div>
          <h2>Need help with your account?</h2>
          <p>Contact support for application reviews, account access or customer request issues.</p>
        </div>
        <Link className="btn" to="/provider/contact-support">
          <span>Contact Support</span>
          <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}
