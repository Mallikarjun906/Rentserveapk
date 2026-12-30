import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Home, MapPin, Wrench } from 'lucide-react';

export default function ListingCard({ item, kind }) {
  const [imgError, setImgError] = useState(false);
  const id = item.id || item._id;
  const title = item.title || item.name || item.displayName || 'Listing';
  const location = item.location || item.city || item.address || 'Karnataka';
  const image = item.images?.[0]?.url || item.images?.[0] || item.image || '';

  return (
    <article className="listing-card">
      {image && !imgError ? (
        <img
          className="listing-image"
          src={image}
          alt={title}
          width={400}
          height={240}
          loading="lazy"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="listing-placeholder">
          {kind === 'property' ? <Home size={28} aria-hidden="true" /> : <Wrench size={26} aria-hidden="true" />}
        </div>
      )}
      <div className="listing-body">
        <div className="eyebrow">
          {kind === 'property' ? item.type || 'RENTAL' : item.category?.name || item.category || kind.toUpperCase()}
        </div>
        <h3>{title}</h3>
        <p className="muted inline-flex items-center gap-1">
          <MapPin size={13} aria-hidden="true" />
          <span>{location}</span>
        </p>
        {item.description && <p className="listing-description">{item.description}</p>}
        <div className="listing-bottom">
          <strong>
            {item.rent != null
              ? `₹${item.rent}/month`
              : item.priceRange?.min != null
              ? `₹${item.priceRange.min}${
                  item.priceRange.max && item.priceRange.max !== item.priceRange.min ? `–₹${item.priceRange.max}` : ''
                }`
              : item.price || 'Contact for price'}
          </strong>
          <Link
            className="text-link inline-flex items-center gap-1"
            to={kind === 'property' ? `/rentals/${id}` : kind === 'service' ? `/services/${id}` : `/transport/${id}`}
          >
            <span>View details</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
