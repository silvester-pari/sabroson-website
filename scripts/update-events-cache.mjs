import fs from 'node:fs';
import path from 'node:path';

const ARTIST_ID = "15531328";
const APP_ID = "5dfaa53cf2491bb0a43bacae04c58adb";
const API_URL = `https://rest.bandsintown.com/artists/id_${ARTIST_ID}/events/?app_id=${APP_ID}&date=all`;
const CACHE_PATH = path.join(process.cwd(), 'src', 'data', 'events-cache.json');

async function updateCache() {
  console.log(`Fetching events from Bandsintown API...`);
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`API returned status ${response.status}: ${response.statusText}`);
    }

    const events = await response.json();
    if (!Array.isArray(events)) {
      throw new Error("API did not return an array of events");
    }

    // Ensure directory exists
    const dir = path.dirname(CACHE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(CACHE_PATH, JSON.stringify(events, null, 2), 'utf-8');
    console.log(`✅ Successfully updated events cache with ${events.length} events at ${CACHE_PATH}`);
  } catch (err) {
    console.error(`❌ Failed to update events cache:`, err.message);
    process.exit(1);
  }
}

updateCache();
