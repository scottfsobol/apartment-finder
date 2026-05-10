import { toPercent } from '../utils/scoring'

const AMENITY_LABELS = {
  parking: 'Parking',
  cats: 'Cats OK',
  dogs: 'Dogs OK',
  hardwood: 'Hardwood / Vinyl Floors',
  ac: 'A/C',
  dishwasher: 'Dishwasher',
  doorman: 'Doorman',
  hardwood: 'Hardwood Floors',
}

function availabilityLabel(apt) {
  if (apt.futureDays === null || apt.futureDays === undefined) {
    return 'Available now'
  }
  if (apt.futureDays <= 30) return 'Available now — ready before your date'
  if (apt.futureDays <= 60) return 'Available now — contact to hold for your date'
  return 'Available now — may be rented before your move-in date'
}

function MatchRing({ score }) {
  const pct = toPercent(score)
  const color = pct >= 80 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#94a3b8'
  return (
    <div className="match-ring" style={{ '--ring-color': color }}>
      <span className="match-pct" style={{ color }}>{pct}%</span>
      <span className="match-label">match</span>
    </div>
  )
}

function ApartmentCard({ apt, rank }) {
  const bedroomLabel = apt.bedrooms === 0 ? 'Studio' : `${apt.bedrooms} BR`

  return (
    <div className={`apt-card ${rank === 0 ? 'apt-card--top' : ''}`}>
      {rank === 0 && <div className="top-pick-badge">Top Pick</div>}

      <div className="apt-card-header">
        <div className="apt-card-info">
          <h3 className="apt-name">{apt.name}</h3>
          <p className="apt-neighborhood">{apt.neighborhood}{apt.unit ? ` · Unit ${apt.unit}` : ''}</p>
        </div>
        <MatchRing score={apt.score} />
      </div>

      <p className="apt-description">{apt.description}</p>

      <div className="apt-stats">
        <div className="apt-stat">
          <span className="apt-stat-value">${apt.rent.toLocaleString()}</span>
          <span className="apt-stat-label">/ month</span>
        </div>
        <div className="apt-stat">
          <span className="apt-stat-value">{bedroomLabel}</span>
          <span className="apt-stat-label">{apt.bathrooms} BA</span>
        </div>
        <div className="apt-stat">
          <span className="apt-stat-value">{apt.sqft.toLocaleString()}</span>
          <span className="apt-stat-label">sq ft</span>
        </div>
      </div>

      <div className="apt-amenities">
        {apt.amenities.map((a) => (
          <span
            key={a}
            className={`amenity-tag ${apt.matchedAmenities.includes(a) ? 'amenity-tag--matched' : ''}`}
          >
            {AMENITY_LABELS[a] || a}
          </span>
        ))}
        {apt.missingAmenities && apt.missingAmenities.length > 0 && apt.missingAmenities.map((a) => (
          <span key={`miss-${a}`} className="amenity-tag amenity-tag--missing">
            ✕ {AMENITY_LABELS[a] || a}
          </span>
        ))}
      </div>

      <div className="apt-footer">
        <span className="apt-availability">{availabilityLabel(apt)}</span>
        <a href={apt.listingUrl} className="btn-view" target="_blank" rel="noreferrer">
          View Listing
        </a>
      </div>
    </div>
  )
}

export default function Results({ results, onRestart, onBack }) {
  return (
    <div className="results-container">
      <div className="results-header">
        <h2 className="results-title">Your Top Matches</h2>
        <p className="results-subtitle">
          We ranked {results.length} apartments based on your preferences.
        </p>
      </div>

      <div className="results-grid">
        {results.map((apt, i) => (
          <ApartmentCard key={apt.id} apt={apt} rank={i} />
        ))}
      </div>

      <div className="results-footer">
        <button className="btn-secondary" onClick={onBack}>
          ← Back
        </button>
        <button className="btn-secondary" onClick={onRestart}>
          Start Over
        </button>
      </div>
    </div>
  )
}
