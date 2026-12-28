import { randomUUID } from "node:crypto";

// ==========================================
// CONFIGURATION
// ==========================================

const HANDLE = "@piwcvictorymtl";
const YOUTUBE_API = "https://www.googleapis.com/youtube/v3";

const CACHE_LIVE = 900;
const CACHE_OFFLINE = 1800;
const CACHE_FAST = 300;
const CACHE_UNKNOWN = 300;

const API_TIMEOUT = 8000;
const REDIS_TIMEOUT = 3000;
const SEARCH_DAILY_LIMIT = 85;

const KEY =
  "piwc:youtube:v1:" +
  (process.env.VERCEL_ENV || "production");

// ==========================================
// LOCAL CACHE
// ==========================================

let localRecord = null;
let channelCache = null;
let channelPending = null;
let refreshPending = null;
let retryAfter = 0;

// ==========================================
// MONTREAL TIME ZONE
// ==========================================

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Toronto",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23"
});

const weekdays = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat"
];

function parseWindows(raw) {
  if (!raw?.trim()) return [];

  return raw.split(",").map(entry => {
    const match = entry.trim().match(
      /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d{2}):(\d{2})-(\d{2}):(\d{2})$/
    );

    if (!match) {
      throw new Error("Invalid service window");
    }

    const [, day, sh, sm, eh, em] = match;

    const valid =
      +sh < 24 &&
      +eh < 24 &&
      +sm < 60 &&
      +em < 60;

    const start = +sh * 60 + +sm;
    const end = +eh * 60 + +em;

    if (!valid || start === end) {
      throw new Error("Invalid service window");
    }

    return {
      day: weekdays.indexOf(day),
      start,
      end
    };
  });
}

function inWindow(date, windows) {
  const parts = Object.fromEntries(
    clock.formatToParts(date).map(
      p => [p.type, p.value]
    )
  );

  const day = weekdays.indexOf(parts.weekday);
  const minute = +parts.hour * 60 + +parts.minute;

  return windows.some(w =>
    w.start < w.end
      ? day === w.day &&
        minute >= w.start &&
        minute < w.end
      : (
          day === w.day &&
          minute >= w.start
        ) ||
        (
          day === (w.day + 1) % 7 &&
          minute < w.end
        )
  );
}

// ==========================================
// DYNAMIC CACHE DURATION
// ==========================================

function cacheDuration(data, shared, windows) {
  if (data.liveStatus === "unknown") {
    return shared ? CACHE_UNKNOWN : CACHE_LIVE;
  }

  if (data.isLive) {
    return shared ? CACHE_FAST : CACHE_LIVE;
  }

  if (!shared || !windows.length) {
    return CACHE_OFFLINE;
  }

  const now = Date.now();

  if (inWindow(new Date(now), windows)) {
    return CACHE_FAST;
  }

  // Prevent cached offline information from
  // remaining fresh into a scheduled service.

  const nextMinute =
    Math.floor(now / 60000) * 60000 + 60000;

  for (let i = 0; i < CACHE_OFFLINE / 60; i++) {
    const next = nextMinute + i * 60000;

    if (inWindow(new Date(next), windows)) {
      return Math.max(
        1,
        Math.min(
          CACHE_OFFLINE,
          Math.floor((next - now) / 1000)
        )
      );
    }
  }

  return CACHE_OFFLINE;
}

// ==========================================
// VERCEL / UPSTASH REDIS CONFIGURATION
// ==========================================

function redisConfig() {
  const configurations = [
    {
      url: process.env.KV_REST_API_URL?.trim(),
      token: process.env.KV_REST_API_TOKEN?.trim()
    },
    {
      url: process.env.UPSTASH_REDIS_REST_URL?.trim(),
      token: process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
    }
  ];

  // Select a complete credential pair
  // from the same integration.

  const config = configurations.find(
    c => c.url && c.token
  );

  if (
    !config &&
    configurations.every(c => !c.url && !c.token)
  ) {
    return null;
  }

  if (
    !config ||
    new URL(config.url).protocol !== "https:"
  ) {
    throw new Error("Incomplete Redis configuration");
  }

  return config;
}

// ==========================================
// SECURE REDIS REQUESTS
// ==========================================

async function redis(config, ...command) {
  const response = await fetch(config.url, {
    method: "POST",
    redirect: "error",

    signal: AbortSignal.timeout(REDIS_TIMEOUT),

    headers: {
      Authorization: "Bearer " + config.token,
      "Content-Type": "application/json",
      Accept: "application/json"
    },

    body: JSON.stringify(command)
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error("Shared cache unavailable");
  }

  return data.result;
}

// ==========================================
// YOUTUBE SEARCH QUOTA PROTECTION
// ==========================================

async function reserveSearch(config) {
  if (!config) {
    return true;
  }

  // YouTube resets its daily quota
  // at midnight Pacific Time.

  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());

  const script = [
    "local n = tonumber(redis.call('GET', KEYS[1]) or '0')",
    "if n >= tonumber(ARGV[1]) then return 0 end",
    "redis.call('INCR', KEYS[1])",
    "redis.call('EXPIRE', KEYS[1], 172800)",
    "return 1"
  ].join("\n");

  const allowed = await redis(
    config,
    "EVAL",
    script,
    1,
    "piwc:youtube:search-quota:" + date,
    SEARCH_DAILY_LIMIT
  );

  return Number(allowed) === 1;
}

// ==========================================
// SECURE YOUTUBE API REQUESTS
// ==========================================

async function youtube(endpoint, params, apiKey) {
  const url = new URL(
    YOUTUBE_API + "/" + endpoint
  );

  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, String(value));
  }

  // Send the private API key through a
  // request header instead of the URL.

  const response = await fetch(url, {
    signal: AbortSignal.timeout(API_TIMEOUT),
    redirect: "error",

    headers: {
      Accept: "application/json",
      "x-goog-api-key": apiKey
    }
  });

  if (!response.ok) {
    console.warn(
      "YouTube request failed:",
      endpoint,
      response.status
    );

    throw new Error("YouTube request failed");
  }

  return response.json();
}

// ==========================================
// CHANNEL INFORMATION
// ==========================================

async function getChannel(apiKey) {
  const id =
    process.env.YOUTUBE_CHANNEL_ID?.trim();

  const uploads =
    process.env.YOUTUBE_UPLOADS_ID?.trim();

  // Optional predefined channel identifiers.

  if (id && uploads) {
    if (
      !/^UC[A-Za-z0-9_-]{22}$/.test(id) ||
      !/^UU[A-Za-z0-9_-]{22}$/.test(uploads)
    ) {
      throw new Error(
        "Invalid configured channel identifiers"
      );
    }

    return { id, uploads };
  }

  // Reuse cached channel information.

  if (
    channelCache &&
    channelCache.expiresAt > Date.now()
  ) {
    return channelCache;
  }

  if (channelPending) {
    return channelPending;
  }

  channelPending = (async () => {
    const data = await youtube(
      "channels",
      {
        part: "contentDetails",
        forHandle: HANDLE,

        fields:
          "items(id,contentDetails/relatedPlaylists/uploads)"
      },
      apiKey
    );

    const channel = data.items?.[0];

    if (
      !channel?.id ||
      !channel.contentDetails?.relatedPlaylists?.uploads
    ) {
      throw new Error("Channel not found");
    }

    channelCache = {
      id: channel.id,

      uploads:
        channel.contentDetails.relatedPlaylists.uploads,

      expiresAt: Date.now() + 86400000
    };

    return channelCache;
  })();

  try {
    return await channelPending;
  } finally {
    channelPending = null;
  }
}

// ==========================================
// VIDEO VALIDATION
// ==========================================

function validId(id) {
  return (
    typeof id === "string" &&
    /^[A-Za-z0-9_-]{11}$/.test(id)
  );
}

function isPlayable(video) {
  return (
    validId(video?.id) &&

    typeof video.snippet?.title === "string" &&

    video.status?.privacyStatus === "public" &&

    video.status?.embeddable === true &&

    ["live", "none"].includes(
      video.snippet?.liveBroadcastContent
    )
  );
}

// ==========================================
// FETCH VIDEO DETAILS
// ==========================================

async function getVideos(ids, apiKey) {
  const unique = [...new Set(ids)].filter(validId);

  if (!unique.length) {
    return new Map();
  }

  const data = await youtube(
    "videos",
    {
      part: "snippet,status",

      id: unique.join(","),

      fields:
        "items(id,snippet(title,liveBroadcastContent),status(privacyStatus,embeddable,uploadStatus))"
    },
    apiKey
  );

  return new Map(
    (data.items || [])
      .filter(isPlayable)
      .map(video => [video.id, video])
  );
}

// ==========================================
// STANDARD RESPONSE
// ==========================================

function responseData(video, liveStatus) {
  return {
    videoId: video.id,
    title: video.snippet.title,
    isLive: liveStatus === "live",
    liveStatus,
    checkedAt: new Date().toISOString(),
    stale: false
  };
}

// ==========================================
// AUTOMATIC LIVESTREAM DETECTION
// ==========================================

async function refresh(apiKey, config, previous) {
  // Check an existing livestream first
  // before performing another search.

  if (
    previous?.data.isLive &&
    validId(previous.data.videoId)
  ) {
    const existing = (
      await getVideos(
        [previous.data.videoId],
        apiKey
      )
    ).get(previous.data.videoId);

    if (
      existing?.snippet.liveBroadcastContent === "live"
    ) {
      return responseData(existing, "live");
    }
  }

  const channel = await getChannel(apiKey);

  const searchPromise = (async () => {
    if (!await reserveSearch(config)) {
      throw new Error("Search quota reserved");
    }

    return youtube(
      "search",
      {
        part: "snippet",
        channelId: channel.id,
        eventType: "live",
        type: "video",
        videoEmbeddable: "true",
        maxResults: 5,
        fields: "items(id/videoId)"
      },
      apiKey
    );
  })();

  // Fetch livestreams and recent uploads
  // in parallel.

  const [liveResult, uploadsResult] =
    await Promise.allSettled([
      searchPromise,

      youtube(
        "playlistItems",
        {
          part: "contentDetails",
          playlistId: channel.uploads,
          maxResults: 30,
          fields: "items(contentDetails/videoId)"
        },
        apiKey
      )
    ]);

  const liveIds =
    liveResult.status === "fulfilled"
      ? (liveResult.value.items || [])
          .map(item => item.id?.videoId)
          .filter(validId)
      : [];

  const uploadIds =
    uploadsResult.status === "fulfilled"
      ? (uploadsResult.value.items || [])
          .map(item => item.contentDetails?.videoId)
          .filter(validId)
      : [];

  // Retain the previous livestream
  // as a potential fallback.

  const oldLiveId =
    previous?.data.isLive
      ? previous.data.videoId
      : null;

  const candidates = [
    ...new Set([
      ...liveIds,
      ...uploadIds,
      oldLiveId
    ])
  ].filter(validId);

  const videos = await getVideos(
    candidates,
    apiKey
  );

  // Prioritize active livestreams.

  const live = candidates
    .map(id => videos.get(id))
    .find(
      video =>
        video?.snippet.liveBroadcastContent === "live"
    );

  if (live) {
    return responseData(live, "live");
  }

  // Otherwise, display the latest
  // public, embeddable, processed video.

  const latest = [...uploadIds, oldLiveId]
    .filter(validId)
    .map(id => videos.get(id))
    .find(
      video =>
        video?.snippet.liveBroadcastContent === "none" &&
        video.status.uploadStatus === "processed"
    );

  if (!latest) {
    throw new Error("No playable videos");
  }

  return responseData(
    latest,
    liveResult.status === "fulfilled"
      ? "offline"
      : "unknown"
  );
}

// ==========================================
// VERCEL CDN CACHE HEADERS
// ==========================================

function setCache(res, record) {
  const ttl = Math.max(
    1,
    Math.floor(
      (record.expiresAt - Date.now()) / 1000
    )
  );

  const grace =
    record.data.isLive ? 120 : 300;

  res.setHeader(
    "Cache-Control",
    "public, max-age=0, must-revalidate"
  );

  res.setHeader(
    "Vercel-CDN-Cache-Control",

    "public, max-age=" + ttl +
    ", stale-while-revalidate=30" +
    ", stale-if-error=" + grace
  );
}

function sendRecord(res, record) {
  setCache(res, record);

  return res.status(200).json(record.data);
}

// ==========================================
// ERROR RECOVERY
// ==========================================

function expiredFallback(res, record) {
  // During an outage, retain the previously
  // cached video for up to one hour.

  if (
    record?.data &&
    Date.now() - Date.parse(record.data.checkedAt)
      <= 3600000
  ) {
    return res.status(200).json({
      ...record.data,
      isLive: false,
      liveStatus: "unknown",
      stale: true
    });
  }

  res.setHeader("Retry-After", "60");

  return res.status(503).json({
    error: "YouTube videos temporarily unavailable"
  });
}

// ==========================================
// UPDATE SHARED AND LOCAL CACHE
// ==========================================

async function updateRecord(
  apiKey,
  config,
  windows,
  previous
) {
  const data = await refresh(
    apiKey,
    config,
    previous
  );

  const record = {
    data,

    expiresAt:
      Date.now() +
      cacheDuration(
        data,
        !!config,
        windows
      ) * 1000
  };

  if (config) {
    await redis(
      config,
      "SET",
      KEY + ":video",
      JSON.stringify(record),
      "EX",
      86400
    );
  }

  localRecord = record;

  return record;
}

// ==========================================
// CACHE VALIDATION
// ==========================================

function parseRecord(value) {
  if (!value) {
    return null;
  }

  const record = JSON.parse(value);

  if (
    !validId(record?.data?.videoId) ||

    typeof record.data.title !== "string" ||

    typeof record.data.checkedAt !== "string" ||

    !Number.isFinite(record.expiresAt) ||

    !["live", "offline", "unknown"].includes(
      record.data.liveStatus
    )
  ) {
    return null;
  }

  return record;
}

const fresh = record =>
  record && record.expiresAt > Date.now();

// ==========================================
// MAIN VERCEL API HANDLER
// ==========================================

export default async function handler(req, res) {

  // Security headers.

  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  res.setHeader(
    "X-Content-Type-Options",
    "nosniff"
  );

  res.setHeader(
    "Referrer-Policy",
    "no-referrer"
  );

  res.setHeader(
    "X-Robots-Tag",
    "noindex"
  );

  // Allow only GET requests.

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  // Reject custom query parameters to
  // reduce unnecessary cache bypasses.

  if ((req.url || "").includes("?")) {
    return res.status(400).json({
      error: "Query parameters are not supported"
    });
  }

  // Load the API key privately on the server.

  const apiKey =
    process.env.YOUTUBE_API_KEY?.trim();

  if (!apiKey) {
    return res.status(503).json({
      error: "YouTube videos temporarily unavailable"
    });
  }

  let config;
  let windows;

  try {
    config = redisConfig();

    windows = parseWindows(
      process.env.YOUTUBE_SERVICE_WINDOWS
    );

  } catch {
    console.error(
      "Invalid YouTube cache configuration"
    );

    return res.status(503).json({
      error: "YouTube videos temporarily unavailable"
    });
  }

  // Return the local cached video
  // when it is still fresh.

  if (fresh(localRecord)) {
    return sendRecord(res, localRecord);
  }

  let previous = localRecord;
  let lockToken = null;

  // Release only the distributed lock
  // owned by the current request.

  async function releaseLock() {
    if (!config || !lockToken) {
      return;
    }

    const token = lockToken;

    lockToken = null;

    const release =
      "if redis.call('GET', KEYS[1]) == ARGV[1] " +
      "then return redis.call('DEL', KEYS[1]) " +
      "else return 0 end";

    await redis(
      config,
      "EVAL",
      release,
      1,
      KEY + ":lock",
      token
    ).catch(() => {});
  }

  try {

    // ======================================
    // SHARED REDIS CACHE
    // ======================================

    if (config) {
      const stored = parseRecord(
        await redis(
          config,
          "GET",
          KEY + ":video"
        )
      );

      if (stored) {
        previous = localRecord = stored;
      }

      if (fresh(previous)) {
        return sendRecord(res, previous);
      }

      if (Date.now() < retryAfter) {
        return expiredFallback(res, previous);
      }

      // Prevent multiple server instances
      // from refreshing the same cache.

      const token = randomUUID();

      const acquired = await redis(
        config,
        "SET",
        KEY + ":lock",
        token,
        "NX",
        "EX",
        90
      );

      if (acquired !== "OK") {
        return expiredFallback(res, previous);
      }

      lockToken = token;

      // Recheck after obtaining the lock.

      const latest = parseRecord(
        await redis(
          config,
          "GET",
          KEY + ":video"
        )
      );

      if (latest) {
        previous = localRecord = latest;
      }

      if (fresh(previous)) {
        await releaseLock();

        return sendRecord(res, previous);
      }

      // Apply a cooldown after failed requests.

      if (
        await redis(
          config,
          "GET",
          KEY + ":cooldown"
        )
      ) {
        await releaseLock();

        return expiredFallback(res, previous);
      }

      try {
        const record = await updateRecord(
          apiKey,
          config,
          windows,
          previous
        );

        await releaseLock();

        return sendRecord(res, record);

      } catch (error) {
        await redis(
          config,
          "SET",
          KEY + ":cooldown",
          "1",
          "EX",
          60
        ).catch(() => {});

        throw error;
      }
    }

    // ======================================
    // FALLBACK CACHE WITHOUT REDIS
    // ======================================

    if (Date.now() < retryAfter) {
      return expiredFallback(res, previous);
    }

    // Share the same pending refresh across
    // simultaneous requests in this instance.

    if (!refreshPending) {
      refreshPending = updateRecord(
        apiKey,
        null,
        windows,
        previous
      )
        .catch(error => {
          retryAfter = Date.now() + 60000;

          throw error;
        })
        .finally(() => {
          refreshPending = null;
        });
    }

    return sendRecord(
      res,
      await refreshPending
    );

  } catch {
    retryAfter = Date.now() + 60000;

    console.warn(
      "YouTube refresh temporarily unavailable"
    );

    await releaseLock();

    return expiredFallback(res, previous);

  } finally {
    await releaseLock();
  }
}