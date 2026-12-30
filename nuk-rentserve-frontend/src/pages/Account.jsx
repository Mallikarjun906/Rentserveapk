import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, CheckCircle2, ArrowRight } from 'lucide-react';
import { api, clearSession, readUser, unwrapItems } from '../services/api';
import { useFavourites } from '../context/FavouritesContext';
import { AccommodationCard } from '../components/cards/AccommodationCard';
import PhoneOtpVerification from '../components/PhoneOtpVerification.jsx';

export function Dashboard() {
  const [currentUser, setCurrentUser] = useState(readUser());
  const { savedItems } = useFavourites();
  const [data, setData] = useState([]);
  const [propertyBookings, setPropertyBookings] = useState([]);
  const [error, setError] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [phoneVerificationToken, setPhoneVerificationToken] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name || '',
    email: currentUser?.email?.startsWith('phone_') ? '' : (currentUser?.email || ''),
    city: currentUser?.location || 'Bagalkot'
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    Promise.allSettled([
      api('enquiries/my'),
      api('bookings/mine'),
      api('users/me')
    ]).then(results => {
      if (results[0].status === 'fulfilled') setData(unwrapItems(results[0].value));
      if (results[1].status === 'fulfilled') setPropertyBookings(unwrapItems(results[1].value));
      if (results[2].status === 'fulfilled' && results[2].value) {
        const fresh = { ...readUser(), ...results[2].value };
        sessionStorage.setItem('nuk_user', JSON.stringify(fresh));
        setCurrentUser(fresh);
      }
      const fail = results.slice(0, 2).find(r => r.status === 'rejected');
      if (fail) setError(fail.reason?.message || 'Some account data could not be loaded.');
    });
  }, []);

  async function handleProfileUpdate(e) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileErr('');
    setProfileMsg('');
    try {
      let updatedUser;
      if (isCustomer) {
        if (!currentUser?.phoneVerified && !phoneVerificationToken) {
          throw new Error('Please verify your 10-digit mobile number with OTP to complete your customer profile.');
        }
        updatedUser = await api('auth/customer/profile', {
          method: 'PUT',
          body: {
            name: profileForm.name.trim(),
            email: profileForm.email.trim(),
            city: profileForm.city.trim(),
            ...(phoneVerificationToken ? { verificationToken: phoneVerificationToken } : {})
          }
        });
      } else {
        updatedUser = await api('users/me', {
          method: 'PATCH',
          body: {
            name: profileForm.name.trim(),
            location: profileForm.city.trim()
          }
        });
      }
      if (profilePhotoFile) {
        const fd = new FormData();
        fd.append('profileImage', profilePhotoFile);
        const photoRes = await api('users/me/photo', { method: 'POST', body: fd });
        if (photoRes?.user) updatedUser = { ...updatedUser, ...photoRes.user };
      }
      const mergedUser = { ...currentUser, ...updatedUser };
      sessionStorage.setItem('nuk_user', JSON.stringify(mergedUser));
      setCurrentUser(mergedUser);
      setProfilePhotoFile(null);
      setPhoneVerificationToken('');
      window.dispatchEvent(new Event('nuk-auth-change'));
      setProfileMsg('Profile details updated successfully.');
      setEditingProfile(false);
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setSavingProfile(false);
    }
  }

  const isCustomer = currentUser?.role === 'customer' || !currentUser?.role;
  const isProfileIncomplete =
    isCustomer &&
    (!currentUser?.profileCompleted ||
      !currentUser?.phoneVerified ||
      currentUser?.email?.startsWith('phone_'));

  return (
    <section className="wrap section">
      <span className="eyebrow">YOUR WORKSPACE</span>
      <h1>Hello, {currentUser?.name || 'there'}.</h1>
      <p className="muted">Manage your account, property requests and enquiries.</p>

      {/* Profile Completion Alert for Customers */}
      {isProfileIncomplete && !editingProfile && (
        <div
          style={{
            background: '#fffbeb',
            border: '1.5px solid #f59e0b',
            borderRadius: '10px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <strong style={{ color: '#92400e', fontSize: '15px' }}>
              Complete Your Customer Profile
            </strong>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#b45309' }}>
              {currentUser?.phoneVerified
                ? 'Your mobile is verified! Add your email address and name to complete your profile.'
                : 'Your email is verified! Verify your mobile number with OTP to complete your customer profile.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setEditingProfile(true)}
            style={{ borderColor: '#d97706', color: '#b45309' }}
          >
            Update Profile Details
          </button>
        </div>
      )}

      {profileMsg && <div className="notice success" role="status" style={{ marginBottom: '20px' }}>{profileMsg}</div>}
      {profileErr && <div className="notice error" role="alert" style={{ marginBottom: '20px' }}>{profileErr}</div>}

      {/* Inline Profile Editor Form */}
      {editingProfile && (
        <form
          onSubmit={handleProfileUpdate}
          className="form-stack"
          style={{
            background: '#fff',
            border: '1px solid var(--line)',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '28px',
            maxWidth: '640px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Update Customer Profile</h2>
            <button
              type="button"
              onClick={() => { setEditingProfile(false); setProfileErr(''); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Cancel <X size={14} />
            </button>
          </div>

          <label>
            Full Name
            <input
              required
              minLength={2}
              maxLength={100}
              value={profileForm.name}
              onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
              placeholder="e.g. Ramesh Patil"
            />
          </label>

          <label>
            Email Address
            <input
              type="email"
              required
              value={profileForm.email}
              onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
              placeholder="e.g. ramesh@ukrentserve.in"
            />
          </label>

          <label>
            City / Location
            <input
              value={profileForm.city}
              onChange={e => setProfileForm({ ...profileForm, city: e.target.value })}
              placeholder="e.g. Bagalkot, Karnataka"
            />
          </label>

          <label>
            Profile Photo (Optional, JPEG/PNG)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={e => setProfilePhotoFile(e.target.files?.[0] || null)}
            />
          </label>

          {currentUser?.phoneVerified ? (
            <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '6px', fontSize: '12px', color: 'var(--muted)' }}>
              Verified Mobile: <b>+91 {currentUser?.phoneNumber || currentUser?.phone || '—'}</b> (Phone number cannot be changed here).
            </div>
          ) : (
            <PhoneOtpVerification
              purpose="profile-verification"
              role="customer"
              initialPhone={currentUser?.phoneNumber || currentUser?.phone || ''}
              onVerified={(res) => {
                setPhoneVerificationToken(res.verificationToken);
                setProfileErr('');
              }}
              onError={(msg) => setProfileErr(msg)}
              buttonLabel="Send OTP"
            />
          )}

          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
            <button className="btn" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save Profile'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => { setEditingProfile(false); setProfileErr(''); }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Dashboard Summary Cards */}
      <div className="dashboard-grid">
        <div className="dashboard-card">
          <span className="eyebrow">ACCOUNT PROFILE</span>
          <h2>{currentUser?.role || 'Customer'}</h2>
          <p style={{ margin: '4px 0 2px' }}><b>{currentUser?.name}</b></p>
          <small className="muted" style={{ display: 'block', marginBottom: '8px' }}>
            {currentUser?.email?.startsWith('phone_') ? 'Mobile account' : currentUser?.email}
          </small>
          {currentUser?.phone && (
            <small style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#166534', fontWeight: 600 }}>
              <CheckCircle2 size={13} /> +91 {currentUser.phone} (Verified)
            </small>
          )}
          {!editingProfile && (
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="inline-flex items-center gap-1"
              style={{
                marginTop: '10px',
                background: 'none',
                border: 'none',
                color: 'var(--red)',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer',
                padding: 0
              }}
            >
              Edit profile details <ArrowRight size={13} />
            </button>
          )}
        </div>
        <div className="dashboard-card">
          <span className="eyebrow">ENQUIRIES</span>
          <h2>{data.length}</h2>
          <p>Requests linked to your account.</p>
          <Link to="/enquiries" className="text-link inline-flex items-center gap-1">
            Open enquiries <ArrowRight size={13} />
          </Link>
        </div>
        <div className="dashboard-card">
          <span className="eyebrow">PROPERTY &amp; SERVICE BOOKINGS</span>
          <h2>{propertyBookings.length}</h2>
          <p>Your rental and service booking requests.</p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/my-bookings" className="text-link inline-flex items-center gap-1">
              Manage bookings <ArrowRight size={13} />
            </Link>
            <Link to="/messages" className="text-link inline-flex items-center gap-1">
              Messages <ArrowRight size={13} />
            </Link>
            <Link to="/notifications" className="text-link inline-flex items-center gap-1">
              Notifications <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {error && <div className="notice">Some account data could not be loaded: {error}</div>}

      <div className="section-head" style={{ marginTop: '36px' }}>
        <div>
          <span className="eyebrow">SAVED PROPERTIES</span>
          <h2>Favourites ({savedItems.length})</h2>
        </div>
        <Link to="/rentals" className="btn btn-outline">Browse Rentals</Link>
      </div>

      {savedItems.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" style={{ marginBottom: '28px' }}>
          {savedItems.map((prop) => (
            <AccommodationCard key={prop._id || prop.id} property={prop} />
          ))}
        </div>
      ) : (
        <div className="empty-state" style={{ marginBottom: '28px' }}>
          <p>Tap the heart icon on any rental listing to save it here for quick comparison.</p>
        </div>
      )}

      <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ marginTop: '24px' }}>
        <div>
          <span className="eyebrow" style={{ color: '#fda4af' }}>TRANSPORT SERVICES</span>
          <p style={{ margin: '4px 0 0', fontSize: '14px' }}>
            To access UK RentServe transport services, please download our mobile application.
          </p>
        </div>
        <Link to="/download-app" className="btn btn-small" style={{ flexShrink: 0 }}>
          Download App
        </Link>
      </div>

      <div style={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid var(--line)', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <button
          className="btn btn-outline"
          onClick={() => {
            clearSession();
            nav('/login');
          }}
        >
          Sign out
        </button>
        <Link to="/forgot-password" className="btn btn-outline">Reset Password</Link>
        <Link to="/delete-account" className="text-link" style={{ color: 'var(--red)', fontSize: '13px', fontWeight: 700 }}>Delete Account</Link>
      </div>
    </section>
  );
}
export function Enquiries(){const [items,setItems]=useState([]);const [error,setError]=useState('');const [loading,setLoading]=useState(true);useEffect(()=>{api('enquiries/my').then(d=>setItems(unwrapItems(d))).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);return <section className="wrap section"><span className="eyebrow">YOUR REQUESTS</span><h1>Enquiries & work chat</h1><p className="muted">Keep messages connected to the work they belong to.</p>{loading?<p>Loading enquiries…</p>:error?<div className="notice error">{error}</div>:items.length?<div className="enquiry-list">{items.map(i=><article className="enquiry-card" key={i._id||i.id}><div><span className="eyebrow">{i.listingType||'ENQUIRY'} · {i.contactStatus||'pending'}</span><h2>{i.listingTitle||i.title||'Enquiry'}</h2><p>{i.message}</p><small>Created {i.createdAt?new Date(i.createdAt).toLocaleString():'recently'}</small></div></article>)}</div>:<div className="empty-state"><h2>No enquiries yet</h2><p>When you submit a request, it will appear here.</p><Link className="btn" to="/rentals">Explore Rentals</Link></div>}</section>}
export function Admin(){
 const [applications,setApplications]=useState([]); const [tickets,setTickets]=useState([]); const [users,setUsers]=useState([]); const [stats,setStats]=useState(null); const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [notice,setNotice]=useState(''); const [busyId,setBusyId]=useState('');
 async function load(){setLoading(true);setError('');const results=await Promise.allSettled([api('admin/provider-applications'),api('support'),api('admin/stats'),api('admin/users',{query:{limit:50}})]);if(results[0].status==='fulfilled')setApplications(unwrapItems(results[0].value));if(results[1].status==='fulfilled')setTickets(unwrapItems(results[1].value));if(results[2].status==='fulfilled')setStats(results[2].value);if(results[3].status==='fulfilled')setUsers(unwrapItems(results[3].value?.users || results[3].value));const failure=results.find(r=>r.status==='rejected');if(failure)setError(failure.reason?.message||'Some admin data could not be loaded.');setLoading(false);}
 useEffect(()=>{load();},[]);
 async function decide(id,decision){setBusyId(id);setNotice('');try{await api(`admin/provider-applications/${id}`,{method:'PATCH',body:{decision,note:''}});setNotice(`Provider application ${decision==='approve'?'approved':decision==='reject'?'rejected':'updated'}.`);await load();}catch(e){setNotice(e.message);}finally{setBusyId('');}}
 async function identityReview(item,status){const note=status==='match'?'Identity details reviewed and matched by admin.':status==='possible_mismatch'?'Identity details require clarification.':'Manual review required.';try{await api(`admin/provider-applications/${item.id}/identity-review`,{method:'PATCH',body:{status,aadhaarName:item.aadhaarName||item.name,note}});setNotice('Identity review status saved.');await load();}catch(e){setNotice(e.message);}}
 async function updateTicket(id,status){try{await api(`support/${id}/status`,{method:'PATCH',body:{status}});setNotice('Support request updated.');await load();}catch(e){setNotice(e.message);}}
 async function setUserActive(id,isActive){try{await api(`admin/users/${id}/status`,{method:'PATCH',body:{isActive}});setNotice('User status updated.');await load();}catch(e){setNotice(e.message);}}
 return <section className="wrap section"><span className="eyebrow">ADMINISTRATION</span><h1>Admin dashboard</h1><p className="muted">Live data from the connected backend. Only authorized administrator accounts can access these records.</p>{error&&<div className="notice error">{error}</div>}{notice&&<div className="notice" role="status">{notice}</div>}{loading?<p>Loading admin data…</p>:<>
 <div className="dashboard-grid"><div className="dashboard-card"><span className="eyebrow">USERS</span><h2>{stats?.users??'—'}</h2></div><div className="dashboard-card"><span className="eyebrow">SERVICE LISTINGS</span><h2>{stats?.services??'—'}</h2></div><div className="dashboard-card"><span className="eyebrow">PROPERTY LISTINGS</span><h2>{stats?.properties??'—'}</h2></div></div>
 <div className="section-head"><div><span className="eyebrow">USER MANAGEMENT</span><h2>Users ({users.length})</h2><p className="muted">Recent user accounts from the database.</p></div></div>
 {users.length?<div className="enquiry-list">{users.map(u=><article className="enquiry-card" key={u._id||u.id}><div><span className="eyebrow">{u.role} · {u.isActive===false?'inactive':'active'}</span><h3>{u.name}</h3><p>{u.email}</p><small>{u.phone||'No phone'} · {u.location||'No location'}</small></div><button className="btn btn-outline" disabled={u._id===readUser()?.id||u.id===readUser()?.id} onClick={()=>setUserActive(u._id||u.id,u.isActive===false)}>{u.isActive===false?'Reactivate':'Deactivate'}</button></article>)}</div>:<div className="empty-state"><p>No user records returned by the API.</p></div>}
 <div className="section-head"><div><span className="eyebrow">PROVIDER ONBOARDING</span><h2>Provider applications ({applications.length})</h2><p className="muted">Approve or reject applications after reviewing submitted details and any identity documents.</p></div><button className="btn btn-outline" onClick={load}>Refresh</button></div>
 {applications.length?<div className="enquiry-list">{applications.map(item=><article className="enquiry-card" key={item.id}><div><span className="eyebrow">{item.category} · {item.status}</span><h3>{item.name}</h3><p>{item.description}</p><small>{item.email} · {item.phone} · {item.city}, {item.taluk}, {item.district}</small><p>Identity document: {item.aadhaarDocumentAvailable?'uploaded':'not supplied'} · review: {item.identityReviewStatus||'not_checked'}</p>{item.reviewNote&&<p>Review note: {item.reviewNote}</p>}{item.aadhaarDocumentAvailable&&<div className="provider-actions"><label>Identity review<select defaultValue={item.identityReviewStatus||'not_checked'} onChange={e=>identityReview(item,e.target.value)}><option value="not_checked">Not checked</option><option value="match">Reviewed and matched</option><option value="possible_mismatch">Possible mismatch</option><option value="manual_review_required">Manual review required</option></select></label></div>}</div><div className="provider-actions"><button className="btn" disabled={busyId===item.id||item.status==='approved'} onClick={()=>decide(item.id,'approve')}>{busyId===item.id?'Saving…':'Approve'}</button><button className="btn btn-outline" disabled={busyId===item.id||item.status==='rejected'} onClick={()=>decide(item.id,'reject')}>Reject</button><button className="btn btn-outline" disabled={busyId===item.id} onClick={()=>decide(item.id,'info')}>Request info</button></div></article>)}</div>:<div className="empty-state"><h3>No pending provider applications</h3><p>New provider registrations will appear here when submitted to the backend.</p></div>}
 <div className="section-head" style={{marginTop:'48px'}}><div><span className="eyebrow">PROVIDER HELP DESK</span><h2>Support requests ({tickets.length})</h2></div></div>
 {tickets.length?<div className="enquiry-list">{tickets.map(t=><article className="enquiry-card" key={t._id}><div><span className="eyebrow">{t.category} · {t.status}</span><h3>{t.subject}</h3><p>{t.message}</p><small>{t.userId?.name||'User'} · {t.userId?.email||''}</small></div><div className="provider-actions"><select aria-label="Support ticket status" value={t.status} onChange={e=>updateTicket(t._id,e.target.value)}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div></article>)}</div>:<div className="empty-state"><p>No support requests have been submitted.</p></div>}
 </>}</section>
}
