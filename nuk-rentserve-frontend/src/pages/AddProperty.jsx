import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { api, readUser } from '../services/api';
import { useLocationCity } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';
import { PrimaryBtn, ErrorBox } from '../components/ui';

const COMMON_FACILITIES = [
  'Wi-Fi', 'Parking', 'Water Supply 24/7', 'Power Backup',
  'Furnished', 'Attached Bathroom', 'CCTV / Security', 'Kitchen Access'
];

export default function AddProperty() {
  const user = readUser();
  const { city } = useLocationCity();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    type: 'house',
    title: '',
    description: '',
    rent: '',
    deposit: '',
    rentPeriod: 'month',
    address: '',
    location: user?.location || city || 'Bagalkot',
    facilities: ['Parking', 'Water Supply 24/7']
  });
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!user || !['owner', 'student', 'admin'].includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 shadow-sm">
          <span className="eyebrow">PROPERTY OWNER ACCESS</span>
          <h1 className="text-2xl font-extrabold text-[#111827] mt-2 mb-2">
            Owner or Student Partner Account Required
          </h1>
          <p className="text-sm text-[#4B5563] mb-6">
            Register or sign in as a Property Owner or Student Rental Partner to publish houses, rooms, PGs, and commercial shops.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/register/owner" className="btn">Register as Property Owner</Link>
            <Link to="/login" className="btn btn-outline">Sign In</Link>
          </div>
        </div>
      </div>
    );
  }

  const toggleFacility = (fac) => {
    setForm((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(fac)
        ? prev.facilities.filter((f) => f !== fac)
        : [...prev.facilities, fac]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('type', form.type);
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('rent', String(form.rent));
      fd.append('deposit', String(form.deposit || 0));
      fd.append('rentPeriod', form.rentPeriod);
      fd.append('address', form.address.trim());
      fd.append('location', form.location.trim());
      fd.append('facilities', form.facilities.join(', '));
      files.forEach((f) => fd.append('images', f));

      await api('properties', { method: 'POST', body: fd });
      showToast('Property listing published!', 'success');
      navigate(user.role === 'owner' ? '/owner/dashboard' : '/rentals');
    } catch (err) {
      setError(err.message || 'Unable to create property listing.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 shadow-sm">
        <span className="eyebrow">ZERO BROKERAGE LISTING</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1 mb-2">
          List a Rental Property
        </h1>
        <p className="text-xs sm:text-sm text-[#4B5563] mb-6">
          Publish houses, apartments, rooms, PGs, shops, or commercial properties across North Karnataka.
        </p>

        {error && <ErrorBox message={error} />}

        <form onSubmit={handleSubmit} className="form-stack">
          <label>
            Property Type
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="house">House / Apartment</option>
              <option value="room">Rental Room</option>
              <option value="PG">PG / Hostel</option>
              <option value="shop">Shop / Commercial</option>
            </select>
          </label>

          <label>
            Listing Title
            <input
              required
              minLength={3}
              maxLength={120}
              placeholder="e.g. Spacious 2BHK House near Vidyagiri"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>

          <div className="form-two">
            <label>
              Rent (₹)
              <input
                type="number"
                min="0"
                required
                placeholder="8500"
                value={form.rent}
                onChange={(e) => setForm({ ...form, rent: e.target.value })}
              />
            </label>
            <label>
              Security Deposit (₹)
              <input
                type="number"
                min="0"
                placeholder="15000"
                value={form.deposit}
                onChange={(e) => setForm({ ...form, deposit: e.target.value })}
              />
            </label>
          </div>

          <div className="form-two">
            <label>
              Rent Period
              <select
                value={form.rentPeriod}
                onChange={(e) => setForm({ ...form, rentPeriod: e.target.value })}
              >
                <option value="month">Per Month</option>
                <option value="week">Per Week</option>
                <option value="day">Per Day</option>
              </select>
            </label>
            <label>
              City / Taluk / District
              <input
                required
                minLength={2}
                maxLength={200}
                placeholder="Bagalkot"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </label>
          </div>

          <label>
            Full Street Address
            <input
              required
              minLength={3}
              maxLength={300}
              placeholder="Sector 12, Navanagar, Bagalkot"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </label>

          <label>
            Description
            <textarea
              rows={4}
              maxLength={5000}
              placeholder="Describe rooms, water availability, family/student preferences, and landmarks…"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>

          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">Facilities Included</span>
            <div className="flex flex-wrap gap-2">
              {COMMON_FACILITIES.map((fac) => {
                const active = form.facilities.includes(fac);
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => toggleFacility(fac)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      active
                        ? 'bg-[#C8102E] text-white border-[#C8102E]'
                        : 'bg-[#FFFAF5] text-[#111827] border-[#E5E7EB] hover:border-[#C8102E]'
                    }`}
                  >
                    {active ? <Check size={12} strokeWidth={2.5} /> : <Plus size={12} strokeWidth={2.5} />}
                    <span>{fac}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label>
            Property Photos (JPEG, PNG or WebP, max 10)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 10))}
            />
          </label>

          <PrimaryBtn type="submit" disabled={busy} className="w-full py-3">
            {busy ? 'Publishing Property…' : 'Publish Property Listing'}
          </PrimaryBtn>
        </form>
      </div>
    </div>
  );
}
