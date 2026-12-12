import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="wrap page" style={{ maxWidth: '640px', margin: '64px auto', padding: '0 20px', textAlign: 'center' }}>
      <div className="card" style={{ padding: '40px 28px', borderRadius: '16px', background: '#fff', border: '1px solid var(--border)' }}>
        <p style={{ fontSize: '13px', fontWeight: 800, color: 'var(--red)', letterSpacing: '0.08em', margin: '0 0 8px' }}>
          404 · PAGE NOT FOUND
        </p>
        <h1 style={{ fontSize: '28px', fontWeight: 900, color: 'var(--navy)', margin: '0 0 12px' }}>
          This page could not be found
        </h1>
        <p style={{ color: 'var(--muted)', fontSize: '15px', lineHeight: 1.6, margin: '0 0 24px' }}>
          The link may have moved or is no longer available. Explore local services or rental listings across North Karnataka.
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn-primary">Go Home</Link>
          <Link to="/services" className="btn btn-outline">Browse Services</Link>
          <Link to="/rentals" className="btn btn-outline">Browse Rentals</Link>
        </div>
      </div>
    </main>
  );
}
