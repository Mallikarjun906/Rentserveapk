import { useEffect, useState, useCallback } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Edit3, Trash2, MessageSquare, Eye, Power, X, ArrowRight } from 'lucide-react';
import { api, readUser, unwrapItems } from '../services/api';
import { useToast } from '../context/ToastContext';

const initialForm = {
  type: 'house',
  title: '',
  description: '',
  rent: '',
  deposit: '',
  rentPeriod: 'month',
  address: '',
  location: '',
  facilities: '',
};

export default function OwnerDashboard() {
  const user = readUser();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [items, setItems] = useState([]);
  const [receivedBookings, setReceivedBookings] = useState([]);
  const [receivedEnquiries, setReceivedEnquiries] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyRowId, setBusyRowId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const results = await Promise.allSettled([
      api('properties/mine'),
      api('bookings/received'),
      api('enquiries/received'),
    ]);
    if (results[0].status === 'fulfilled') setItems(unwrapItems(results[0].value));
    if (results[1].status === 'fulfilled') setReceivedBookings(unwrapItems(results[1].value));
    if (results[2].status === 'fulfilled') setReceivedEnquiries(unwrapItems(results[2].value));
    const failure = results.find((r) => r.status === 'rejected');
    if (failure) setError(failure.reason?.message || 'Some owner data could not be loaded.');
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (user?.role !== 'owner' && user?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  function startEdit(p) {
    setEditingId(p._id || p.id);
    setForm({
      type: p.type || 'house',
      title: p.title || '',
      description: p.description || '',
      rent: p.rent ?? '',
      deposit: p.deposit ?? '',
      rentPeriod: p.rentPeriod || 'month',
      address: p.address || '',
      location: p.location || '',
      facilities: Array.isArray(p.facilities) ? p.facilities.join(', ') : '',
    });
    setFiles([]);
    setNotice('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(initialForm);
    setFiles([]);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => body.append(k, String(v)));
      files.forEach((f) => body.append('images', f));

      if (editingId) {
        await api(`properties/${editingId}`, { method: 'PATCH', body });
        showToast('Property updated successfully.', 'success');
        setNotice('Property listing updated successfully.');
        setEditingId(null);
      } else {
        await api('properties', { method: 'POST', body });
        showToast('Property listing published!', 'success');
        setNotice('Property listing created successfully.');
      }
      setForm(initialForm);
      setFiles([]);
      await load();
    } catch (err) {
      setError(err.message);
      showToast(err.message || 'Could not save property.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailability(p) {
    const id = p._id || p.id;
    const nextAvail = !(p.availability !== false && p.available !== false);
    const nextStatus = nextAvail ? 'published' : p.status === 'closed' ? 'published' : p.status;
    try {
      await api(`properties/${id}`, {
        method: 'PATCH',
        body: { availability: nextAvail, status: nextStatus },
      });
      showToast(nextAvail ? 'Property marked available.' : 'Property marked unavailable.', 'success');
      await load();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    }
  }

  async function deleteListing(id) {
    if (!window.confirm('Permanently delete this property listing?')) return;
    try {
      await api(`properties/${id}`, { method: 'DELETE' });
      showToast('Property deleted.', 'success');
      if (editingId === id) cancelEdit();
      await load();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    }
  }

  async function startCustomerChat(customerId, propertyId, title) {
    if (!customerId) return;
    try {
      const res = await api('chat/conversation', {
        method: 'POST',
        body: { recipientId: customerId, ...(propertyId ? { propertyId } : {}), title },
      });
      const convId = res?.conversationId || res?.id || res?.bookingId;
      navigate(convId ? `/messages/${convId}` : '/messages');
    } catch (err) {
      showToast(err.message || 'Unable to open chat.', 'error');
    }
  }

  return (
    <section className="wrap section">
      <div className="page-title" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px' }}>
        <div>
          <span className="eyebrow">PROPERTY OWNER WORKSPACE</span>
          <h1>Manage your rentals</h1>
          <p>Publish, edit, toggle availability, respond to booking requests, and chat with prospective tenants.</p>
        </div>
        <Link to="/messages" className="btn btn-outline">
          <MessageSquare size={15} /> Messages
        </Link>
      </div>

      {error && <div className="notice error">{error}</div>}
      {notice && <div className="notice success">{notice}</div>}

      <div className="support-layout">
        <form className="auth-card form-stack" onSubmit={submit}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2>{editingId ? 'Edit property listing' : 'Add a property'}</h2>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#C8102E]"
              >
                <X size={14} /> Cancel edit
              </button>
            )}
          </div>

          <label>
            Property type
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="house">House</option>
              <option value="shop">Shop</option>
              <option value="room">Room</option>
              <option value="PG">PG</option>
            </select>
          </label>
          <label>
            Listing title
            <input
              required
              minLength={3}
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. 1BHK house near bus stand"
            />
          </label>
          <label>
            Description
            <textarea
              rows={4}
              maxLength={5000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div className="form-two">
            <label>
              Monthly rent (₹)
              <input
                type="number"
                min="0"
                required
                value={form.rent}
                onChange={(e) => setForm({ ...form, rent: e.target.value })}
              />
            </label>
            <label>
              Deposit (₹)
              <input
                type="number"
                min="0"
                value={form.deposit}
                onChange={(e) => setForm({ ...form, deposit: e.target.value })}
              />
            </label>
          </div>
          <label>
            Rent Period
            <select value={form.rentPeriod} onChange={(e) => setForm({ ...form, rentPeriod: e.target.value })}>
              <option value="month">Per Month</option>
              <option value="week">Per Week</option>
              <option value="day">Per Day</option>
            </select>
          </label>
          <label>
            Full address
            <input
              required
              minLength={3}
              maxLength={300}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </label>
          <label>
            City / taluk / district
            <input
              required
              minLength={2}
              maxLength={200}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Write any location"
            />
          </label>
          <label>
            Facilities (comma-separated)
            <input
              value={form.facilities}
              onChange={(e) => setForm({ ...form, facilities: e.target.value })}
              placeholder="Parking, water, Wi-Fi, furnished"
            />
          </label>
          <label>
            {editingId ? 'Add more images (JPEG, PNG or WebP, max 10 total)' : 'Property images (JPEG, PNG or WebP, max 10)'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 10))}
            />
          </label>
          <button className="btn btn-full" disabled={busy}>
            {busy ? 'Saving listing…' : editingId ? 'Save property changes' : 'Publish property listing'}
          </button>
        </form>

        <div>
          <h2>Your property listings ({items.length})</h2>
          {loading ? (
            <p>Loading your properties…</p>
          ) : items.length ? (
            <div className="enquiry-list">
              {items.map((p) => {
                const pid = p._id || p.id;
                const isAvail = p.availability !== false && p.available !== false && p.status === 'published';
                return (
                  <article className="enquiry-card" key={pid}>
                    <div>
                      <span className="eyebrow">
                        {p.type} · {p.status || 'published'} · {isAvail ? 'AVAILABLE' : 'UNAVAILABLE'}
                      </span>
                      <h3>{p.title}</h3>
                      <p>
                        {p.location} · ₹{p.rent}/{p.rentPeriod || 'month'}
                      </p>
                      <small>{p.address}</small>
                    </div>
                    <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <Link to={`/rentals/${pid}`} className="btn btn-small btn-outline">
                        <Eye size={13} /> View
                      </Link>
                      <button type="button" className="btn btn-small btn-outline" onClick={() => startEdit(p)}>
                        <Edit3 size={13} /> Edit
                      </button>
                      <button type="button" className="btn btn-small btn-outline" onClick={() => toggleAvailability(p)}>
                        <Power size={13} /> {isAvail ? 'Mark Unavailable' : 'Mark Available'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-small btn-outline"
                        style={{ borderColor: '#dc2626', color: '#dc2626' }}
                        onClick={() => deleteListing(pid)}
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
              <h3>No property listings yet</h3>
              <p>Use the form to publish your first rental.</p>
            </div>
          )}
          <div style={{ marginTop: '14px' }}>
            <Link to="/rentals" className="text-link inline-flex items-center gap-1">
              <span>View public rentals</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      <div className="section-head" style={{ marginTop: '44px' }}>
        <div>
          <span className="eyebrow">CUSTOMER REQUESTS</span>
          <h2>Property booking requests ({receivedBookings.length})</h2>
        </div>
        <button className="btn btn-outline" onClick={load}>
          Refresh
        </button>
      </div>
      {receivedBookings.length ? (
        <div className="enquiry-list">
          {receivedBookings.map((b) => (
            <article className="enquiry-card" key={b._id}>
              <div>
                <span className="eyebrow">{b.status}</span>
                <h3>{b.propertyId?.title || 'Property booking'}</h3>
                <p>
                  {b.customerId?.name || 'Customer'} · Requested move-in:{' '}
                  {b.requestedMoveInDate ? new Date(b.requestedMoveInDate).toLocaleDateString() : 'Not specified'}
                </p>
                <small>{b.message}</small>
              </div>
              <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <Link to={`/messages/${b._id}`} className="btn btn-small btn-outline">
                  <MessageSquare size={13} /> Chat
                </Link>
                {b.status === 'pending' && (
                  <>
                    <button
                      className="btn btn-small"
                      disabled={busyRowId === b._id}
                      onClick={async () => {
                        setBusyRowId(b._id);
                        try {
                          await api(`bookings/${b._id}/status`, { method: 'PATCH', body: { status: 'accepted' } });
                          showToast('Booking accepted.', 'success');
                          await load();
                        } catch (e) {
                          setError(e.message);
                        } finally {
                          setBusyRowId('');
                        }
                      }}
                    >
                      {busyRowId === b._id ? 'Saving…' : 'Accept'}
                    </button>
                    <button
                      className="btn btn-small btn-outline"
                      disabled={busyRowId === b._id}
                      onClick={async () => {
                        setBusyRowId(b._id);
                        try {
                          await api(`bookings/${b._id}/status`, { method: 'PATCH', body: { status: 'rejected' } });
                          showToast('Booking rejected.', 'success');
                          await load();
                        } catch (e) {
                          setError(e.message);
                        } finally {
                          setBusyRowId('');
                        }
                      }}
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p>Property booking requests will appear here.</p>
        </div>
      )}

      <div className="section-head" style={{ marginTop: '44px' }}>
        <div>
          <span className="eyebrow">ENQUIRIES</span>
          <h2>Property enquiries ({receivedEnquiries.length})</h2>
        </div>
      </div>
      {receivedEnquiries.length ? (
        <div className="enquiry-list">
          {receivedEnquiries.map((q) => (
            <article className="enquiry-card" key={q._id}>
              <div>
                <span className="eyebrow">{q.contactStatus || 'pending'}</span>
                <h3>{q.listingTitle || 'Listing enquiry'}</h3>
                <p>{q.message}</p>
                <small>
                  {q.customerId?.name || 'Customer'} {q.customerId?.phone ? `· ${q.customerId.phone}` : ''}
                </small>
              </div>
              <div className="provider-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                {q.customerId?._id && (
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    onClick={() => startCustomerChat(q.customerId._id, q.listingId, q.listingTitle)}
                  >
                    <MessageSquare size={13} /> Chat
                  </button>
                )}
                <select
                  aria-label="Enquiry status"
                  disabled={busyRowId === q._id}
                  value={q.contactStatus || 'pending'}
                  onChange={async (e) => {
                    setBusyRowId(q._id);
                    try {
                      await api(`enquiries/${q._id}/status`, {
                        method: 'PATCH',
                        body: { contactStatus: e.target.value },
                      });
                      showToast('Enquiry status updated.', 'success');
                      await load();
                    } catch (err) {
                      setError(err.message);
                    } finally {
                      setBusyRowId('');
                    }
                  }}
                >
                  <option value="pending" disabled>Pending</option>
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
          <p>Property enquiries will appear here.</p>
        </div>
      )}
    </section>
  );
}
