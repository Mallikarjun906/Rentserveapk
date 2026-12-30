import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, readUser, unwrapItems } from '../services/api';
import { useLocationCity } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';
import { PrimaryBtn, ErrorBox } from '../components/ui';

export default function AddService() {
  const user = readUser();
  const { city } = useLocationCity();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [form, setForm] = useState({
    categoryId: '',
    title: '',
    description: '',
    location: user?.location || city || 'Bagalkot',
    minPrice: '',
    maxPrice: '',
    payUnit: 'fixed',
    workHours: ''
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoadingCategories(true);
    setCategoriesError('');
    api('categories')
      .then((data) => {
        const list = unwrapItems(data);
        setCategories(list);
        if (list.length > 0) {
          setForm((f) => ({ ...f, categoryId: list[0]._id }));
        }
      })
      .catch((err) => {
        setCategoriesError(err.message || 'Unable to load service categories.');
      })
      .finally(() => setLoadingCategories(false));
  }, []);

  if (!user || !['provider', 'admin'].includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 shadow-sm">
          <span className="eyebrow">APPROVED PROVIDER ACCESS</span>
          <h1 className="text-2xl font-extrabold text-[#111827] mt-2 mb-2">
            Service Provider Account Required
          </h1>
          <p className="text-sm text-[#4B5563] mb-6">
            Register as a Service Provider and get verified by our team to publish service listings.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/register/provider" className="btn">Apply as Provider</Link>
            <Link to="/provider/login" className="btn btn-outline">Provider Login</Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const min = Number(form.minPrice || 0);
    const max = Number(form.maxPrice || form.minPrice || 0);
    if (form.maxPrice !== '' && max < min) {
      setError('Maximum price must be greater than or equal to minimum price.');
      return;
    }
    setBusy(true);
    try {
      await api('services', {
        method: 'POST',
        body: {
          categoryId: form.categoryId,
          title: form.title.trim(),
          description: form.description.trim(),
          location: form.location.trim(),
          priceRange: {
            min: Number(form.minPrice || 0),
            max: Number(form.maxPrice || form.minPrice || 0)
          },
          payUnit: form.payUnit,
          workHours: form.workHours.trim()
        }
      });
      showToast('Service listing created!', 'success');
      navigate('/provider/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to publish service listing.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 shadow-sm">
        <span className="eyebrow">SERVICE PROVIDER LISTING</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1 mb-2">
          Publish a Service Listing
        </h1>
        <p className="text-xs sm:text-sm text-[#4B5563] mb-6">
          Add your trade offering so customers across North Karnataka can discover and book you.
        </p>

        {categoriesError && <ErrorBox message={categoriesError} />}
        {error && <ErrorBox message={error} />}

        <form onSubmit={handleSubmit} className="form-stack">
          <label>
            Service Category
            <select
              required
              disabled={loadingCategories}
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              {loadingCategories ? (
                <option value="">Loading categories…</option>
              ) : categories.length === 0 ? (
                <option value="">No categories available</option>
              ) : (
                categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))
              )}
            </select>
          </label>

          <label>
            Service Title
            <input
              required
              minLength={3}
              maxLength={120}
              placeholder="e.g. Residential Wiring & MCB Repair"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>

          <div className="form-two">
            <label>
              Min Price (₹)
              <input
                type="number"
                min="0"
                required
                placeholder="e.g. 299"
                value={form.minPrice}
                onChange={(e) => setForm({ ...form, minPrice: e.target.value })}
              />
            </label>
            <label>
              Max Price (₹)
              <input
                type="number"
                min="0"
                required
                placeholder="e.g. 899"
                value={form.maxPrice}
                onChange={(e) => setForm({ ...form, maxPrice: e.target.value })}
              />
            </label>
          </div>

          <div className="form-two">
            <label>
              City / Service Area
              <input
                required
                placeholder="e.g. Bagalkot"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </label>
            <label>
              Working Hours
              <input
                placeholder="e.g. 8:00 AM - 8:00 PM"
                value={form.workHours}
                onChange={(e) => setForm({ ...form, workHours: e.target.value })}
              />
            </label>
          </div>

          <label>
            Description
            <textarea
              rows={4}
              required
              placeholder="Describe your tools, experience, and included inspection/repairs…"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>

          <PrimaryBtn type="submit" disabled={busy || !form.categoryId} className="w-full py-3">
            {busy ? 'Publishing…' : 'Publish Service Listing'}
          </PrimaryBtn>
        </form>
      </div>
    </div>
  );
}
