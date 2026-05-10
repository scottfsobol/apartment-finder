#!/usr/bin/env node
// Usage: node scripts/debug.js <xml-url>
// Prints the first 5 properties showing exactly how Address/PostalCode is parsed

import https from 'node:https'
import http from 'node:http'
import { XMLParser } from 'fast-xml-parser'

const url = process.argv[2]
if (!url) { console.error('Usage: node scripts/debug.js <xml-url>'); process.exit(1) }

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

const xml = await fetchUrl(url)

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => ['Property', 'Floorplan', 'Amenity', 'Room', 'File', 'Address'].includes(name),
})

const data = parser.parse(xml)
const properties = toArray(data.PhysicalProperty?.Property).filter(p => p.PropertyID)

console.log(`Total properties: ${properties.length}\n`)

for (const prop of properties.slice(0, 5)) {
  console.log('--- MarketingName:', prop.PropertyID?.MarketingName)
  console.log('    PropertyID.Address raw:', JSON.stringify(prop.PropertyID?.Address))
  const addresses = toArray(prop.PropertyID?.Address)
  for (const addr of addresses) {
    console.log('    PostalCode field:', addr?.PostalCode, '| type:', typeof addr?.PostalCode)
  }
  console.log()
}
