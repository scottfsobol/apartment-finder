// Scoring weights: budget (30) + bedrooms (25) + neighborhood (15) + mustHaves (15) + moveIn (5) = 90
function scoreApartment(apartment, answers) {
  let score = 0

  // Budget: 30 pts — hard cap, no credit if over budget
  const { max } = answers.budget
  if (max === Infinity || apartment.rent <= max) {
    score += 30
  } else if (apartment.rent <= max * 1.1) {
    score += 18
  } else if (apartment.rent <= max * 1.2) {
    score += 8
  }

  // Bedrooms: 25 pts — full if apartment matches any selected size, partial if off by 1
  const bedroomList = answers.bedrooms || []
  if (bedroomList.length === 0) {
    score += 25
  } else if (bedroomList.includes(apartment.bedrooms)) {
    score += 25
  } else if (bedroomList.some((b) => Math.abs(apartment.bedrooms - b) === 1)) {
    score += 10
  }

  // Neighborhood: 15 pts — full if apartment is in any selected neighborhood
  const neighborhoodList = answers.neighborhood || []
  if (neighborhoodList.length === 0 || neighborhoodList.includes(apartment.area)) {
    score += 15
  }

  // Make-or-breaks: 15 pts if all present; -8 pts per missing feature (min contribution -15)
  const mustHaves = answers.amenities || []
  if (mustHaves.length === 0) {
    score += 15
  } else {
    const missing = mustHaves.filter((a) => !apartment.amenities.includes(a))
    score += Math.max(15 - missing.length * 10, -15)
  }

  // Move-in: 5 pts
  // All current listings are 'now'. For future dates, penalize as the gap widens
  // so ASAP users see available-now units first; future users aren't buried in stale listings.
  const moveIn = answers.moveIn
  if (!moveIn || moveIn === 'flexible') {
    score += 5
  } else if (moveIn === 'now') {
    if (apartment.available === 'now') score += 5
  } else {
    // User picked a specific date — available-now is fine but risky if far out
    const days = Math.floor((new Date(moveIn) - new Date()) / 86400000)
    if (apartment.available === 'now') {
      if (days <= 30) score += 5
      else if (days <= 60) score += 3
      else score += 1
    }
  }

  return score
}

export function rankApartments(apartments, answers) {
  const moveIn = answers.moveIn
  const futureDays = (moveIn && moveIn !== 'now' && moveIn !== 'flexible')
    ? Math.floor((new Date(moveIn) - new Date()) / 86400000)
    : null

  return apartments
    .map((apt) => {
      const raw = scoreApartment(apt, answers)
      const mustHaves = answers.amenities || []
      const matchedAmenities = mustHaves.filter((a) => apt.amenities.includes(a))
      const missingAmenities = mustHaves.filter((a) => !apt.amenities.includes(a))
      return { ...apt, score: raw, matchedAmenities, missingAmenities, futureDays }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
}

export function toPercent(score) {
  return Math.round((score / 100) * 100)
}
