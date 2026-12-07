import fs from 'node:fs';
import path from 'node:path';
import { API_URL, mergeEvents } from '../src/utils/events.mjs';

const CACHE_PATH = path.join(process.cwd(), 'src', 'data', 'events-cache.json');

async function updateCache() {
  console.log(`Fetching events from Bandsintown API...`);
  try {
    let existingEvents = [];
    if (fs.existsSync(CACHE_PATH)) {
      try {
        const raw = fs.readFileSync(CACHE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          existingEvents = parsed;
        }
      } catch (readErr) {
        console.warn(`⚠️ Could not parse existing cache at ${CACHE_PATH}, starting fresh:`, readErr.message);
      }
    }

    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`API returned status ${response.status}: ${response.statusText}`);
    }

    const fetchedEvents = await response.json();
    if (!Array.isArray(fetchedEvents)) {
      throw new Error("API did not return an array of events");
    }

    const mergedEvents = mergeEvents(existingEvents, fetchedEvents, new Date());

    // Ensure directory exists
    const dir = path.dirname(CACHE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const nextJson = JSON.stringify(mergedEvents, null, 2) + '\n';
    const prevJson = fs.existsSync(CACHE_PATH) ? fs.readFileSync(CACHE_PATH, 'utf-8') : '';

    if (nextJson === prevJson) {
      console.log(`ℹ️ Events cache is already up to date (${mergedEvents.length} events).`);
      return;
    }

    fs.writeFileSync(CACHE_PATH, nextJson, 'utf-8');
    console.log(
      `✅ Successfully updated events cache: ${mergedEvents.length} total events (merged ${fetchedEvents.length} from API with ${existingEvents.length} archived) at ${CACHE_PATH}`
    );
  } catch (err) {
    console.error(`❌ Failed to update events cache:`, err.message);
    process.exit(1);
  }
}

updateCache();
