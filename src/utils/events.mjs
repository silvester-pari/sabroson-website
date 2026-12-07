export const ARTIST_ID = "15531328";
export const APP_ID = "5dfaa53cf2491bb0a43bacae04c58adb";
export const API_URL = `https://rest.bandsintown.com/artists/id_${ARTIST_ID}/events/?app_id=${APP_ID}&date=all`;

export const TRACK_ARTIST_URL = `https://www.bandsintown.com/a/${ARTIST_ID}?came_from=267&app_id=${APP_ID}&trigger=track`;
export const PLAY_MY_CITY_URL = `https://www.bandsintown.com/a/${ARTIST_ID}?came_from=267&app_id=${APP_ID}&trigger=play_my_city`;

export function getRsvpUrl(event) {
  if (!event?.url) return TRACK_ARTIST_URL;
  return event.url + (event.url.includes("?") ? "&" : "?") + "trigger=rsvp_going";
}

export function getNotifyUrl(event) {
  if (!event?.url) return TRACK_ARTIST_URL;
  return event.url + (event.url.includes("?") ? "&" : "?") + "trigger=notify_me";
}

export function getEventKey(event) {
  if (event?.id !== undefined && event?.id !== null && String(event.id) !== "") {
    return String(event.id);
  }
  return `${event?.datetime || ""}_${event?.venue?.name || ""}`;
}

/**
 * Merge archived events with freshly fetched Bandsintown events.
 * - Past events (datetime < now) in the archive are never deleted.
 * - Live API events add new shows and update matching IDs (e.g. descriptions, offers).
 * - Future events removed from the live API are dropped so cancelled shows don't linger.
 * - If fetchedEvents is not an array (API failure), archivedEvents is returned unchanged.
 */
export function mergeEvents(archivedEvents, fetchedEvents, now = new Date()) {
  const archived = Array.isArray(archivedEvents) ? archivedEvents : [];
  if (!Array.isArray(fetchedEvents)) {
    return archived;
  }

  const map = new Map();

  for (const event of archived) {
    const dt = event?.datetime ? new Date(event.datetime) : null;
    const isPast = dt && !Number.isNaN(dt.getTime()) && dt < now;
    if (isPast || event?.isFake || event?.locked) {
      map.set(getEventKey(event), event);
    }
  }

  for (const event of fetchedEvents) {
    const key = getEventKey(event);
    if (map.get(key)?.locked) {
      continue;
    }
    map.set(key, event);
  }

  return Array.from(map.values()).sort((a, b) => {
    const da = a?.datetime ? new Date(a.datetime).getTime() : 0;
    const db = b?.datetime ? new Date(b.datetime).getTime() : 0;
    return da - db;
  });
}

export function parseEventDate(isoString) {
  if (!isoString) {
    return {
      year: "2026",
      day: "",
      monthShort: "",
      monthFull: "",
      dayOfWeek: "",
      dateFormatted: "",
      dateFormattedFull: "",
      timeFormatted: "",
    };
  }

  const [datePart, timePart] = isoString.split("T");
  const [yearStr, monthStrNum, dayStrNum] = datePart.split("-");
  const year = yearStr;
  const monthIdx = parseInt(monthStrNum, 10) - 1;
  const day = parseInt(dayStrNum, 10);

  const monthNamesShort = ["JAN", "FEB", "MÄR", "APR", "MAI", "JUN", "JUL", "AUG", "SEP", "OKT", "NOV", "DEZ"];
  const monthNamesFull = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const dayOfWeekShort = ["SO", "MO", "DI", "MI", "DO", "FR", "SA"];

  const d = new Date(parseInt(yearStr, 10), monthIdx, day);
  const dow = dayOfWeekShort[d.getDay()];
  const timeStr = timePart ? timePart.substring(0, 5) : "";

  return {
    year,
    day: dayStrNum,
    monthShort: monthNamesShort[monthIdx] || "",
    monthFull: monthNamesFull[monthIdx] || "",
    dayOfWeek: dow,
    dateFormatted: `${dayStrNum}. ${monthNamesShort[monthIdx]} ${yearStr}`,
    dateFormattedFull: `${dow}, ${dayStrNum}. ${monthNamesFull[monthIdx] || ""} ${yearStr}`,
    timeFormatted: timeStr ? `${timeStr} Uhr` : "",
  };
}

export function splitAndGroupEvents(allEvents, now = new Date()) {
  const upcomingEvents = allEvents
    .filter((e) => new Date(e.datetime) >= now)
    .sort((a, b) => new Date(a.datetime) - new Date(b.datetime));

  const pastEvents = allEvents
    .filter((e) => new Date(e.datetime) < now)
    .sort((a, b) => new Date(b.datetime) - new Date(a.datetime));

  const pastEventsByYear = {};
  for (const e of pastEvents) {
    const year = e.datetime.split("-")[0];
    if (!pastEventsByYear[year]) {
      pastEventsByYear[year] = [];
    }
    pastEventsByYear[year].push(e);
  }

  const pastYears = Object.keys(pastEventsByYear).sort((a, b) => Number(b) - Number(a));

  return { upcomingEvents, pastEvents, pastEventsByYear, pastYears };
}
