import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { api, saveSession } from '../services/api';
import { AuthShell, GoogleSignIn, PasswordInput } from './Auth';
import PhoneEmailButton from '../components/PhoneEmailButton.jsx';
import PhoneOtpVerification from '../components/PhoneOtpVerification.jsx';

// Helper for file preview
function FileUploadPreview({ file, label, accept = 'image/*,application/pdf', required = false, onChange }) {
  const [preview, setPreview] = useState(null);

  const handleFile = (e) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (selected.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (ev) => setPreview(ev.target?.result);
        reader.readAsDataURL(selected);
      } else {
        setPreview(null);
      }
      onChange(selected);
    } else {
      setPreview(null);
      onChange(null);
    }
  };

  return (
    <div className="file-upload-block" style={{ marginBottom: '14px' }}>
      <label style={{ display: 'block', marginBottom: '6px', fontWeight: 600, fontSize: '13px' }}>
        {label} {required && <span style={{ color: 'var(--red)' }}>*</span>}
      </label>
      <input
        type="file"
        accept={accept}
        required={required}
        onChange={handleFile}
        style={{ width: '100%', padding: '8px', border: '1px solid var(--line)', borderRadius: '8px', background: '#fff' }}
      />
      {file && (
        <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          {preview ? (
            <img src={preview} alt="Upload preview" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--line)' }} />
          ) : (
            <div style={{ padding: '6px 12px', background: '#f5f5f5', borderRadius: '6px', fontSize: '12px' }}>
              {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
            </div>
          )}
          <span style={{ fontSize: '12px', color: '#176a3a', fontWeight: 600 }}>File selected</span>
        </div>
      )}
    </div>
  );
}

// 1. Role Selection Hub (/register)
export function RegisterHub() {
  const roles = [
    {
      num: '01',
      title: 'Customer',
      kannada: 'ಗ್ರಾಹಕರು',
      desc: 'Browse verified rentals, book trusted home services, and request rides.',
      to: '/register/customer',
      badge: 'IMMEDIATE ACCESS'
    },
    {
      num: '02',
      title: 'Service Provider',
      kannada: 'ಸೇವಾ ಪೂರೈಕೆದಾರರು',
      desc: 'List your trade (electrician, plumber, carpenter, cleaning) and connect directly with clients.',
      to: '/register/provider',
      badge: 'TRADE ONBOARDING'
    },
    {
      num: '03',
      title: 'Transport Driver',
      kannada: 'ಚಾಲಕರು',
      desc: 'Register Auto Rickshaw, Passenger Car, or Goods Van with 0% platform retention.',
      to: '/register/driver',
      badge: 'FLEET & DRIVER'
    },
    {
      num: '04',
      title: 'Student Rental Partner',
      kannada: 'ವಿದ್ಯಾರ್ಥಿ ಪಾಲುದಾರರು',
      desc: 'Access verified college campus housing, student PGs and peer rental support.',
      to: '/register/student',
      badge: 'COLLEGE ID VERIFIED'
    },
    {
      num: '05',
      title: 'Property Owner',
      kannada: 'ಆಸ್ತಿ ಮಾಲೀಕರು',
      desc: 'List your houses, rooms, PGs and commercial shops directly to verified tenants across Karnataka.',
      to: '/register/owner',
      badge: 'RENTAL LISTINGS'
    }
  ];

  return (
    <section className="wrap section" style={{ maxWidth: '1000px', margin: '40px auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '36px' }}>
        <span className="eyebrow">JOIN NUK RENTSERVE</span>
        <h1>Choose your account role</h1>
        <p className="muted" style={{ maxWidth: '600px', margin: '0 auto', fontSize: '16px' }}>
          Select the account type that matches your needs. Each role provides a dedicated experience and permissions.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        {roles.map((r) => (
          <article
            key={r.title}
            className="dashboard-card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '24px',
              borderRadius: '16px',
              border: '1px solid var(--line)',
              background: '#fff',
              transition: 'transform 0.2s, box-shadow 0.2s',
              boxShadow: '0 4px 14px rgba(0,0,0,0.03)'
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '20px', fontWeight: 900, color: 'var(--red)', fontFamily: 'monospace' }}>{r.num}</span>
                <span className="eyebrow" style={{ fontSize: '10px' }}>{r.badge}</span>
              </div>
              <h2 style={{ fontSize: '22px', margin: '6px 0 4px' }}>{r.title}</h2>
              <small style={{ color: 'var(--red)', fontWeight: 700, display: 'block', marginBottom: '10px' }}>
                {r.kannada}
              </small>
              <p className="muted" style={{ fontSize: '14px', lineHeight: 1.6 }}>{r.desc}</p>
            </div>
            <div style={{ marginTop: '20px' }}>
              <Link to={r.to} className="btn btn-full">
                Register as {r.title} <ArrowRight size={15} />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div style={{ textAlign: 'center', marginTop: '36px', fontSize: '14px' }}>
        Already registered? <Link to="/login" style={{ color: 'var(--red)', fontWeight: 700 }}>Log In Here</Link>
      </div>
    </section>
  );
}

// 2. Customer Registration (/register/customer)
export function CustomerRegister() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    address: '',
    city: 'Bagalkot',
    terms: false
  });
  const [verificationToken, setVerificationToken] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const update = (k, v) => setForm(old => ({ ...old, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!verificationToken) {
      setError('Please verify your mobile number with Phone.Email OTP before creating an account.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!form.terms) {
      setError('You must accept the Terms and Conditions to proceed.');
      return;
    }

    setBusy(true);
    try {
      const data = await api('auth/customer/register', {
        method: 'POST',
        body: {
          ...form,
          verificationToken
        }
      });
      saveSession(data);
      nav('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const handleGoogleSuccess = useCallback(async (data) => {
    const user = saveSession(data);
    if (user.role === 'admin') nav('/admin', { replace: true });
    else if (user.role === 'provider') nav('/provider/dashboard', { replace: true });
    else if (user.role === 'driver') nav('/driver/dashboard', { replace: true });
    else if (user.role === 'student') nav('/student/dashboard', { replace: true });
    else if (user.role === 'owner') nav('/owner/dashboard', { replace: true });
    else nav('/dashboard', { replace: true });
  }, [nav]);

  return (
    <AuthShell
      title="Customer Registration"
      subtitle="Create a customer account with verified mobile to browse, rent, and book across Karnataka."
      badge="CUSTOMER REGISTRATION · OTP REQUIRED"
    >
      <form onSubmit={submit} className="form-stack">
        <label>
          Full Name
          <input
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Ramesh Patil"
            value={form.name}
            onChange={e => update('name', e.target.value)}
          />
        </label>

        {/* Mandatory Phone OTP Verification */}
        <PhoneOtpVerification
          purpose="customer-registration"
          role="customer"
          onVerified={(data) => {
            setVerificationToken(data.verificationToken);
            setPhoneVerified(true);
            update('phone', data.phone);
            setError('');
          }}
          onError={(msg) => setError(msg)}
          initialPhone={form.phone}
          buttonLabel="Send OTP"
        />

        <div className="form-two">
          <label>
            Mobile Number
            <input
              required
              type="tel"
              pattern="[6-9][0-9]{9}"
              title="Verified 10-digit Indian mobile number"
              placeholder="e.g. 9876543210"
              value={form.phone}
              readOnly={phoneVerified}
              style={phoneVerified ? { background: '#f8fafc', borderColor: '#22c55e', fontWeight: 600 } : {}}
              onChange={e => update('phone', e.target.value)}
            />
          </label>
          <label>
            Email Address
            <input
              required
              type="email"
              placeholder="e.g. ramesh@ukrentserve.in"
              value={form.email}
              onChange={e => update('email', e.target.value)}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            Address / Locality
            <input
              placeholder="e.g. Station Road, Sector 12"
              value={form.address}
              onChange={e => update('address', e.target.value)}
            />
          </label>
          <label>
            City
            <input
              required
              placeholder="e.g. Bagalkot"
              value={form.city}
              onChange={e => update('city', e.target.value)}
            />
          </label>
        </div>

        <label>
          Password
          <PasswordInput
            value={form.password}
            onChange={e => update('password', e.target.value)}
            placeholder="At least 8 characters"
          />
        </label>

        <label>
          Confirm Password
          <PasswordInput
            value={form.confirmPassword}
            onChange={e => update('confirmPassword', e.target.value)}
            placeholder="Re-enter your password"
          />
        </label>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
          <input
            type="checkbox"
            checked={form.terms}
            onChange={e => update('terms', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>
            I accept the{' '}
            <Link to="/terms" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--red)', textDecoration: 'underline' }}>
              Terms and Conditions
            </Link>{' '}
            of NUK RentServe.
          </span>
        </label>

        {error && <div className="notice error" role="alert">{error}</div>}

        <button className="btn btn-full" disabled={busy}>
          {busy ? 'Creating customer account…' : 'Register as Customer'}
        </button>

        <p className="form-note">
          Already registered? <Link to="/login"><b>Sign In Here</b></Link>
        </p>
      </form>

      <div className="auth-divider"><span>OR REGISTER WITH GOOGLE</span></div>
      <GoogleSignIn onSuccess={handleGoogleSuccess} onError={setError} busy={busy} />
    </AuthShell>
  );
}

// 3. Provider Registration (/register/provider)
export function ProviderRegister() {
  const [form, setForm] = useState({
    fullName: '',
    dob: '',
    email: '',
    phone: '',
    password: '',
    address: '',
    city: 'Bagalkot',
    taluk: 'Bagalkot',
    district: 'Bagalkot',
    category: 'Electrician',
    experience: '',
    price: '',
    description: '',
    consent: false,
    terms: false
  });
  const [verificationToken, setVerificationToken] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [aadhaarDoc, setAadhaarDoc] = useState(null);
  const [addressProofDoc, setAddressProofDoc] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const update = (k, v) => setForm(old => ({ ...old, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!verificationToken) {
      setError('Please complete mobile verification with Phone.Email OTP before submitting your application.');
      return;
    }
    if (!profileImage) {
      setError('A profile photograph is required for provider identification.');
      return;
    }
    if (!form.terms) {
      setError('You must accept the Terms and Conditions.');
      return;
    }
    if (!form.consent) {
      setError('You must give consent for identity and trade review.');
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('verificationToken', verificationToken);
      fd.append('profileImage', profileImage);
      if (aadhaarDoc) fd.append('aadhaarDocument', aadhaarDoc);
      if (addressProofDoc) fd.append('addressProofDocument', addressProofDoc);

      const data = await api('auth/provider/register', {
        method: 'POST',
        body: fd
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return (
      <AuthShell
        title="Application Submitted"
        subtitle="Your provider registration is under review."
        badge="REVIEW PENDING · ADMIN APPROVAL REQUIRED"
      >
        <div
          style={{
            padding: '24px',
            background: '#f0fdf4',
            border: '1.5px solid #22c55e',
            borderRadius: '12px',
            marginBottom: '20px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: '#22c55e',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                fontSize: '18px'
              }}
            >
              <Check size={18} strokeWidth={2.5} />
            </span>
            <h2 style={{ margin: 0, color: '#166534', fontSize: '18px' }}>
              Registration Received Successfully
            </h2>
          </div>
          <p style={{ margin: '8px 0 0', color: '#15803d', fontSize: '14px', lineHeight: 1.6 }}>
            Your registration is under review. Please wait for admin approval. Our team will verify your submitted documents and trade details before your listings go live.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <Link to="/provider/login" className="btn btn-full">
            Go to Provider Sign In
          </Link>
          <Link to="/" className="btn btn-outline btn-full">
            Return to Homepage
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Service Provider Application"
      subtitle="Register your trade. Complete mobile OTP verification and submit documents for admin approval."
      badge="SERVICE PROVIDER ONBOARDING · OTP REQUIRED"
      asideTitle="Grow your business."
      asideSubtitle="Verified trade listings."
    >
      <form onSubmit={submit} className="form-stack">
        <label>
          Full Name / Trade Contact Name
          <input
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Suresh Kumar"
            value={form.fullName}
            onChange={e => update('fullName', e.target.value)}
          />
        </label>

        {/* Mandatory Phone OTP Verification */}
        <PhoneOtpVerification
          purpose="provider-registration"
          role="provider"
          onVerified={(data) => {
            setVerificationToken(data.verificationToken);
            setPhoneVerified(true);
            update('phone', data.phone);
            setError('');
          }}
          onError={(msg) => setError(msg)}
          initialPhone={form.phone}
          buttonLabel="Send OTP"
        />

        <div className="form-two">
          <label>
            Mobile Number
            <input
              required
              type="tel"
              pattern="[6-9][0-9]{9}"
              placeholder="e.g. 9876543210"
              value={form.phone}
              readOnly={phoneVerified}
              style={phoneVerified ? { background: '#f8fafc', borderColor: '#22c55e', fontWeight: 600 } : {}}
              onChange={e => update('phone', e.target.value)}
            />
          </label>
          <label>
            Email Address
            <input
              required
              type="email"
              placeholder="e.g. suresh@ukrentserve.in"
              value={form.email}
              onChange={e => update('email', e.target.value)}
            />
          </label>
        </div>

        <label>
          Date of Birth
          <input
            required
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            value={form.dob}
            onChange={e => update('dob', e.target.value)}
          />
        </label>

        <div className="form-two">
          <label>
            Service Category
            <select value={form.category} onChange={e => update('category', e.target.value)}>
              <option value="Electrician">Electrician (ವಿದ್ಯುತ್ ತಜ್ಞ)</option>
              <option value="Plumber">Plumber (ಪ್ಲಂಬರ್)</option>
              <option value="Carpenter">Carpenter (ಬಡಗಿ)</option>
              <option value="Painter">Painter (ಪೇಂಟರ್)</option>
              <option value="Cleaning">Cleaning & Deep Wash</option>
              <option value="AC Repair">AC Repair &amp; Servicing</option>
              <option value="Appliance Repair">Appliance Repair</option>
              <option value="Home Maintenance">Home Maintenance</option>
              <option value="Other Services">Other Home & Commercial Services</option>
            </select>
          </label>
          <label>
            Years of Experience
            <input
              required
              placeholder="e.g. 4 years"
              value={form.experience}
              onChange={e => update('experience', e.target.value)}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            Indicative Rate / Visiting Fee
            <input
              placeholder="e.g. ₹350 / visit"
              value={form.price}
              onChange={e => update('price', e.target.value)}
            />
          </label>
          <label>
            City
            <input
              required
              placeholder="e.g. Bagalkot"
              value={form.city}
              onChange={e => update('city', e.target.value)}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            Taluk
            <input
              placeholder="e.g. Bagalkot"
              value={form.taluk}
              onChange={e => update('taluk', e.target.value)}
            />
          </label>
          <label>
            District
            <input
              placeholder="e.g. Bagalkot"
              value={form.district}
              onChange={e => update('district', e.target.value)}
            />
          </label>
        </div>

        <label>
          Full Address & Workshop Location
          <textarea
            rows={2}
            required
            placeholder="e.g. Near Kalmeshwar Temple, Vidyagiri, Bagalkot"
            value={form.address}
            onChange={e => update('address', e.target.value)}
          />
        </label>

        <label>
          Service Description & Scope of Work
          <textarea
            rows={3}
            required
            placeholder="Describe the services you provide, equipment handled, and areas you can visit..."
            value={form.description}
            onChange={e => update('description', e.target.value)}
          />
        </label>

        <label>
          Password
          <PasswordInput
            value={form.password}
            onChange={e => update('password', e.target.value)}
            placeholder="Create password (min 8 chars)"
          />
        </label>

        <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--line)' }}>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>DOCUMENT SUBMISSION</span>
          <FileUploadPreview
            label="1. Profile Photograph"
            required
            file={profileImage}
            onChange={setProfileImage}
          />
          <FileUploadPreview
            label="2. Government ID / Aadhaar Document (Optional, reviewed confidentially)"
            file={aadhaarDoc}
            onChange={setAadhaarDoc}
          />
          <FileUploadPreview
            label="3. Address Proof / Trade Proof Document"
            file={addressProofDoc}
            onChange={setAddressProofDoc}
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px', marginTop: '12px' }}>
          <input
            type="checkbox"
            checked={form.consent}
            onChange={e => update('consent', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>I give explicit consent for NUK RentServe administrators to review my identity and trade credentials for verification.</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
          <input
            type="checkbox"
            checked={form.terms}
            onChange={e => update('terms', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>I accept the Service Provider Terms of Service.</span>
        </label>

        {error && <div className="notice error" role="alert">{error}</div>}

        <button className="btn btn-full" disabled={busy || !phoneVerified} style={!phoneVerified ? { opacity: 0.65, cursor: 'not-allowed' } : {}}>
          {!phoneVerified ? 'Verify Mobile OTP to Submit Application' : busy ? 'Submitting Application…' : 'Submit Provider Application'}
        </button>

        <p className="form-note">
          Already an approved provider? <Link to="/provider/login"><b>Provider Sign In</b></Link>
        </p>
      </form>
    </AuthShell>
  );
}

// 4. Driver Registration (/register/driver)
export function DriverRegister() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    address: '',
    city: 'Bagalkot',
    taluk: 'Bagalkot',
    district: 'Bagalkot',
    vehicleType: 'auto',
    vehicleRegistrationNumber: '',
    drivingLicenceNumber: '',
    consent: false,
    terms: false
  });
  const [verificationToken, setVerificationToken] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  const [dlDoc, setDlDoc] = useState(null);
  const [rcDoc, setRcDoc] = useState(null);
  const [addressProofDoc, setAddressProofDoc] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const update = (k, v) => setForm(old => ({ ...old, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!verificationToken) {
      setError('Please verify your mobile number with OTP before submitting.');
      return;
    }
    if (!profileImage) {
      setError('Profile photograph is required for driver verification.');
      return;
    }
    if (!dlDoc) {
      setError('Driving licence document upload is required.');
      return;
    }
    if (!form.terms) {
      setError('You must accept the Terms and Conditions.');
      return;
    }
    if (!form.consent) {
      setError('Explicit consent is required for driving licence and vehicle verification.');
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('verificationToken', verificationToken);
      fd.append('profileImage', profileImage);
      fd.append('drivingLicenceDocument', dlDoc);
      if (rcDoc) fd.append('vehicleRcDocument', rcDoc);
      if (addressProofDoc) fd.append('addressProofDocument', addressProofDoc);

      const data = await api('auth/register/driver', {
        method: 'POST',
        body: fd
      });
      saveSession(data);
      nav('/driver/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Driver Onboarding"
      subtitle="Register your vehicle. Full trip fares go to you with 0% platform commission."
      badge="TRANSPORT DRIVER ONBOARDING"
      asideTitle="Drive with NUK."
      asideSubtitle="Fair rides & zero commission."
    >
      <form onSubmit={submit} className="form-stack">
        <label>
          Full Name (as on Driving Licence)
          <input
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Basavaraj Badiger"
            value={form.fullName}
            onChange={e => update('fullName', e.target.value)}
          />
        </label>

        {/* Mandatory Driver Phone OTP Verification */}
        <PhoneOtpVerification
          purpose="driver-registration"
          role="driver"
          onVerified={(data) => {
            setVerificationToken(data.verificationToken);
            setPhoneVerified(true);
            update('phone', data.phone);
            setError('');
          }}
          onError={(msg) => setError(msg)}
          initialPhone={form.phone}
          buttonLabel="Send OTP"
        />

        <div className="form-two">
          <label>
            Mobile Number (used for trip dispatches)
            <input
              required
              type="tel"
              pattern="[6-9][0-9]{9}"
              placeholder="e.g. 9876543210"
              value={form.phone}
              readOnly={phoneVerified}
              style={phoneVerified ? { background: '#f8fafc', borderColor: '#22c55e', fontWeight: 600 } : {}}
              onChange={e => update('phone', e.target.value)}
            />
          </label>
          <label>
            Email Address
            <input
              required
              type="email"
              placeholder="e.g. basavaraj@ukrentserve.in"
              value={form.email}
              onChange={e => update('email', e.target.value)}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            Vehicle Type
            <select value={form.vehicleType} onChange={e => update('vehicleType', e.target.value)}>
              <option value="auto">Auto Rickshaw (ಆಟೋ ರಿಕ್ಷಾ - 3 seater)</option>
              <option value="car">Passenger Car (ಕಾರು ಪ್ರಯಾಣ - 4-7 seater)</option>
              <option value="goods-van">Goods Van (ಸರಕು ಸಾಗಣೆ ವಾಹನ)</option>
            </select>
          </label>
          <label>
            Vehicle Registration Number (RC)
            <input
              required
              placeholder="e.g. KA 29 A 4589"
              value={form.vehicleRegistrationNumber}
              onChange={e => update('vehicleRegistrationNumber', e.target.value.toUpperCase())}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            Driving Licence Number
            <input
              required
              placeholder="e.g. KA2920150009876"
              value={form.drivingLicenceNumber}
              onChange={e => update('drivingLicenceNumber', e.target.value.toUpperCase())}
            />
          </label>
          <label>
            Operating City
            <input
              required
              placeholder="e.g. Bagalkot"
              value={form.city}
              onChange={e => update('city', e.target.value)}
            />
          </label>
        </div>

        <label>
          Residential Address
          <textarea
            rows={2}
            required
            placeholder="e.g. Old Station Road, Bagalkot"
            value={form.address}
            onChange={e => update('address', e.target.value)}
          />
        </label>

        <label>
          Account Password
          <PasswordInput
            value={form.password}
            onChange={e => update('password', e.target.value)}
            placeholder="Create password (min 8 chars)"
          />
        </label>

        <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--line)' }}>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>MANDATORY DOCUMENTS</span>
          <FileUploadPreview
            label="1. Profile Photograph"
            required
            file={profileImage}
            onChange={setProfileImage}
          />
          <FileUploadPreview
            label="2. Driving Licence Document"
            required
            file={dlDoc}
            onChange={setDlDoc}
          />
          <FileUploadPreview
            label="3. Vehicle RC Document (Optional)"
            file={rcDoc}
            onChange={setRcDoc}
          />
          <FileUploadPreview
            label="4. Address Proof Document"
            file={addressProofDoc}
            onChange={setAddressProofDoc}
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px', marginTop: '12px' }}>
          <input
            type="checkbox"
            checked={form.consent}
            onChange={e => update('consent', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>I give consent for NUK RentServe to verify my driving licence and vehicle RC for platform compliance.</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
          <input
            type="checkbox"
            checked={form.terms}
            onChange={e => update('terms', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>I accept the Driver Partner Terms and Code of Conduct.</span>
        </label>

        {error && <div className="notice error" role="alert">{error}</div>}

        <button className="btn btn-full" disabled={busy}>
          {busy ? 'Registering Driver Account…' : 'Submit Driver Registration'}
        </button>

        <p className="form-note">
          Already registered as driver? <Link to="/driver/login"><b>Driver Sign In</b></Link>
        </p>
      </form>
    </AuthShell>
  );
}

// 5. Student Registration (/register/student)
export function StudentRegister() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    collegeName: '',
    studentIdNumber: '',
    address: '',
    city: 'Bagalkot',
    consent: false,
    terms: false
  });
  const [idCardDoc, setIdCardDoc] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const update = (k, v) => setForm(old => ({ ...old, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!idCardDoc) {
      setError('Student ID card document upload is required for verification.');
      return;
    }
    if (!form.terms) {
      setError('You must accept the Terms and Conditions.');
      return;
    }
    if (!form.consent) {
      setError('Consent is required to verify your college student status.');
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('studentIdCardDocument', idCardDoc);

      const data = await api('auth/register/student', {
        method: 'POST',
        body: fd
      });
      saveSession(data);
      nav('/student/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Student Partner Registration"
      subtitle="Verify your college status to access student housing, flatmate matching and rental benefits."
      badge="STUDENT VERIFICATION"
      asideTitle="Student Housing."
      asideSubtitle="Direct from verified owners."
    >
      <form onSubmit={submit} className="form-stack">
        <label>
          Full Name (as on College ID)
          <input
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Ananya Kulkarni"
            value={form.fullName}
            onChange={e => update('fullName', e.target.value)}
          />
        </label>

        <div className="form-two">
          <label>
            Mobile Number
            <input
              required
              type="tel"
              pattern="[6-9][0-9]{9}"
              placeholder="e.g. 9876543210"
              value={form.phone}
              onChange={e => update('phone', e.target.value)}
            />
          </label>
          <label>
            Email Address (college or personal)
            <input
              required
              type="email"
              placeholder="e.g. ananya@college.edu"
              value={form.email}
              onChange={e => update('email', e.target.value)}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            College / University Name
            <input
              required
              placeholder="e.g. Basaveshwar Engineering College, Bagalkot"
              value={form.collegeName}
              onChange={e => update('collegeName', e.target.value)}
            />
          </label>
          <label>
            Student Roll / USN Number
            <input
              required
              placeholder="e.g. 2BA21CS045"
              value={form.studentIdNumber}
              onChange={e => update('studentIdNumber', e.target.value.toUpperCase())}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            College Locality / Hostels
            <input
              placeholder="e.g. Vidyagiri Hostel Block B"
              value={form.address}
              onChange={e => update('address', e.target.value)}
            />
          </label>
          <label>
            City
            <input
              required
              placeholder="e.g. Bagalkot"
              value={form.city}
              onChange={e => update('city', e.target.value)}
            />
          </label>
        </div>

        <label>
          Account Password
          <PasswordInput
            value={form.password}
            onChange={e => update('password', e.target.value)}
            placeholder="Create password (min 8 chars)"
          />
        </label>

        <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--line)' }}>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '8px' }}>COLLEGE ID UPLOAD</span>
          <FileUploadPreview
            label="College Student ID Card (Photo or PDF)"
            required
            file={idCardDoc}
            onChange={setIdCardDoc}
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px', marginTop: '12px' }}>
          <input
            type="checkbox"
            checked={form.consent}
            onChange={e => update('consent', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>I consent to NUK RentServe verifying my college student identity card.</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
          <input
            type="checkbox"
            checked={form.terms}
            onChange={e => update('terms', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>I accept the Student Partner Terms and Community Rules.</span>
        </label>

        {error && <div className="notice error" role="alert">{error}</div>}

        <button className="btn btn-full" disabled={busy}>
          {busy ? 'Registering Student…' : 'Submit Student Registration'}
        </button>

        <p className="form-note">
          Already verified? <Link to="/student/login"><b>Student Sign In</b></Link>
        </p>
      </form>
    </AuthShell>
  );
}

// 6. Property Owner Registration (/register/owner)
export function OwnerRegister() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    address: '',
    city: 'Bagalkot',
    terms: false
  });
  const [profileImage, setProfileImage] = useState(null);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const update = (k, v) => setForm(old => ({ ...old, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError('');

    if (!phoneVerified || !verificationToken) {
      setError('Please complete mobile OTP verification before submitting.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    if (!form.terms) {
      setError('You must accept the Terms and Conditions to proceed.');
      return;
    }

    setBusy(true);
    try {
      let data;
      if (profileImage) {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
        fd.append('verificationToken', verificationToken);
        fd.append('profileImage', profileImage);
        data = await api('auth/register/owner', {
          method: 'POST',
          body: fd
        });
      } else {
        data = await api('auth/register/owner', {
          method: 'POST',
          body: { ...form, verificationToken }
        });
      }
      saveSession(data);
      nav('/owner/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Property Owner Registration"
      subtitle="Verify your mobile number and register to list houses, rooms, PGs, and shops."
      badge="PROPERTY OWNER REGISTRATION · OTP REQUIRED"
      asideTitle="List with confidence."
      asideSubtitle="Direct tenant enquiries with zero brokerage."
    >
      <form onSubmit={submit} className="form-stack">
        <label>
          Full Name / Property Owner Name
          <input
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Anand Deshmukh"
            value={form.name}
            onChange={e => update('name', e.target.value)}
          />
        </label>

        <PhoneOtpVerification
          purpose="owner-registration"
          role="owner"
          onVerified={(data) => {
            setVerificationToken(data.verificationToken);
            setPhoneVerified(true);
            update('phone', data.phone);
            setError('');
          }}
          onError={(msg) => setError(msg)}
          initialPhone={form.phone}
          buttonLabel="Send OTP"
        />

        <div className="form-two">
          <label>
            Mobile Number
            <input
              required
              type="tel"
              pattern="[6-9][0-9]{9}"
              title="Enter valid 10-digit Indian mobile number"
              placeholder="e.g. 9876543210"
              value={form.phone}
              readOnly={phoneVerified}
              style={phoneVerified ? { background: '#f8fafc', borderColor: '#22c55e', fontWeight: 600 } : {}}
              onChange={e => update('phone', e.target.value)}
            />
          </label>
          <label>
            Email Address
            <input
              required
              type="email"
              placeholder="e.g. anand@ukrentserve.in"
              value={form.email}
              onChange={e => update('email', e.target.value)}
            />
          </label>
        </div>

        <div className="form-two">
          <label>
            Locality / Address
            <input
              placeholder="e.g. Navanagar Sector 5"
              value={form.address}
              onChange={e => update('address', e.target.value)}
            />
          </label>
          <label>
            City / Town
            <input
              required
              placeholder="e.g. Bagalkot"
              value={form.city}
              onChange={e => update('city', e.target.value)}
            />
          </label>
        </div>

        <label>
          Password
          <PasswordInput
            value={form.password}
            onChange={e => update('password', e.target.value)}
            placeholder="At least 8 characters"
          />
        </label>

        <label>
          Confirm Password
          <PasswordInput
            value={form.confirmPassword}
            onChange={e => update('confirmPassword', e.target.value)}
            placeholder="Re-enter your password"
          />
        </label>

        <FileUploadPreview
          label="Profile / Owner Photograph (Optional)"
          accept="image/jpeg,image/png"
          file={profileImage}
          onChange={setProfileImage}
        />

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
          <input
            type="checkbox"
            checked={form.terms}
            onChange={e => update('terms', e.target.checked)}
            style={{ width: 'auto', marginTop: '3px' }}
          />
          <span>I accept the Property Owner Terms of Service and Rental Rules.</span>
        </label>

        {error && <div className="notice error" role="alert">{error}</div>}

        <button className="btn btn-full" disabled={busy}>
          {busy ? 'Creating owner account…' : 'Register as Property Owner'}
        </button>

        <p className="form-note">
          Already registered? <Link to="/login"><b>Sign In Here</b></Link>
        </p>
      </form>
    </AuthShell>
  );
}
