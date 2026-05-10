#!/usr/bin/env node
// Usage: node scripts/import.js <xml-url>
// Fetches your Buildium XML feed and writes src/data/apartments.js
// Neighborhood is determined by postal code from the XML address:
//   15213 → Oakland | 15232 → Shadyside | 15217 → Squirrel Hill
// Properties with any other zip code are skipped.

import https from 'node:https'
import http from 'node:http'
import { writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { XMLParser } from 'fast-xml-parser'

const __dirname = dirname(fileURLToPath(import.meta.url))

const url = process.argv[2]
if (!url) {
  console.error('Usage: node scripts/import.js <xml-url>')
  process.exit(1)
}

const ZIP_TO_NEIGHBORHOOD = {
  '15213': 'Oakland',
  '15232': 'Shadyside',
  '15217': 'Squirrel Hill',
}

const NEIGHBORHOOD_LIFESTYLE = {
  Oakland: 'urban',
  Shadyside: 'urban',
  'Squirrel Hill': 'suburban',
}

const AMENITY_MAP = {
  Garage: 'parking',
  Parking: 'parking',
  Pets: ['cats', 'dogs'],
  PetsAllowed: ['cats', 'dogs'],
  CatsAllowed: 'cats',
  DogsAllowed: 'dogs',
  OutdoorSpace: 'outdoor_space',
  Balcony: 'outdoor_space',
  Patio: 'outdoor_space',
  Deck: 'outdoor_space',
  AirConditioning: 'ac',
  CentralAir: 'ac',
  Dishwasher: 'dishwasher',
  Doorman: 'doorman',
  Concierge: 'doorman',
}

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http
    let data = ''
    mod.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        fetchUrl(res.headers.location).then(resolve).catch(reject)
        return
      }
      res.on('data', chunk => data += chunk)
      res.on('end', () => resolve(data))
      res.on('error', reject)
    }).on('error', reject)
  })
}

function toArray(val) {
  if (val === undefined || val === null) return []
  return Array.isArray(val) ? val : [val]
}

function stripHtml(str) {
  return (str || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function toTitleCase(str) {
  return str.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())
}

function toTitleCaseName(name) {
  const base = (name || '').split(/\s*--\s*/)[0].trim()
  return toTitleCase(base)
}

function getUnit(marketingName) {
  const parts = (marketingName || '').split(' - ')
  return parts[parts.length - 1].trim()
}

// Address can be a single object or an array — search all of them for a PostalCode
function getPostalCode(property) {
  const addresses = toArray(property.PropertyID?.Address)
  for (const addr of addresses) {
    const zip = String(addr?.PostalCode ?? '').trim().replace(/\D/g, '').slice(0, 5)
    if (zip.length === 5) return zip
  }
  return ''
}

function mapAmenities(amenityNodes) {
  return [...new Set(
    toArray(amenityNodes)
      .flatMap(a => {
        const val = AMENITY_MAP[a['@_AmenityType']]
        return Array.isArray(val) ? val : val ? [val] : []
      })
  )]
}

async function main() {
  console.log('Fetching XML from', url)
  const xml = await fetchUrl(url)

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    isArray: (name) => ['Property', 'Floorplan', 'Amenity', 'Room', 'File', 'Address'].includes(name),
  })

  let data
  try {
    data = parser.parse(xml)
  } catch (e) {
    console.error('Failed to parse XML:', e.message)
    process.exit(1)
  }

  const root = data.PhysicalProperty
  if (!root) {
    console.error('Invalid XML: missing <PhysicalProperty> root element')
    process.exit(1)
  }

  const properties = toArray(root.Property).filter(p => p.PropertyID)
  console.log(`Found ${properties.length} properties in XML`)

  let id = 1
  let skipped = 0
  const apartments = []

  for (const property of properties) {
    const zip = getPostalCode(property)
    const neighborhood = ZIP_TO_NEIGHBORHOOD[zip]
    if (!neighborhood) {
      skipped++
      continue
    }

    const marketingName = property.PropertyID?.MarketingName || 'Unknown'
    const displayName = toTitleCaseName(marketingName)
    const unit = getUnit(marketingName)
    const lifestyle = NEIGHBORHOOD_LIFESTYLE[neighborhood]
    const desc = stripHtml(property.Information?.LongDescription)
    const propAmenities = mapAmenities(property.Amenity)
    const floorplans = toArray(property.Floorplan)

    for (const fp of floorplans) {
      const rooms = toArray(fp.Room)
      const bedroomRoom = rooms.find(r => r['@_RoomType'] === 'Bedroom')
      const bathRoom = rooms.find(r => r['@_RoomType'] === 'Bathroom')

      const bedrooms = bedroomRoom ? (Number(bedroomRoom.Count) || 0) : 0
      const bathrooms = bathRoom ? (Number(bathRoom.Count) || 1) : 1
      const sqft = fp.SquareFeet?.['@_Min'] ? Number(fp.SquareFeet['@_Min']) : 0

      const rent = fp.EffectiveRent?.['@_Min']
        ? Number(fp.EffectiveRent['@_Min'])
        : fp.MarketRent?.['@_Min']
        ? Number(fp.MarketRent['@_Min'])
        : 0

      const fpAmenities = mapAmenities(fp.Amenity)
      const amenities = [...new Set([...propAmenities, ...fpAmenities])]
      const listingUrl = fp.FloorplanAvailabilityURL || '#'
      const fpDesc = stripHtml(fp.LongDescription) || desc

      apartments.push({
        id: id++,
        name: displayName,
        unit,
        neighborhood,
        area: neighborhood,
        rent,
        bedrooms,
        bathrooms,
        sqft,
        amenities,
        available: 'now',
        lifestyle,
        listingUrl,
        description: fpDesc,
      })
    }
  }

  const outputPath = resolve(__dirname, '../src/data/apartments.js')
  const output = [
    '// Auto-generated by scripts/import.js — do not edit manually',
    `// Last updated: ${new Date().toISOString()}`,
    `export const apartments = ${JSON.stringify(apartments, null, 2)}`,
    '',
  ].join('\n')

  writeFileSync(outputPath, output)

  console.log(`\n✓ Wrote ${apartments.length} apartments to src/data/apartments.js`)
  console.log(`  Skipped ${skipped} properties (unrecognized zip code)`)

  const counts = {}
  for (const apt of apartments) counts[apt.neighborhood] = (counts[apt.neighborhood] || 0) + 1
  for (const [hood, count] of Object.entries(counts)) {
    console.log(`  ${hood}: ${count} units`)
  }
}

main().catch(err => {
  console.error('Error:', err.message)
  process.exit(1)
})
