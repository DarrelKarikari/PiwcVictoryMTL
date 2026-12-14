
const HANDLE = "@piwcvictorymtl";
const YOUTUBE_API = "https://www.googleapis.com/youtube/v3";

const CACHE_LIVE = 900;
const CACHE_OFFLINE = 1800;
const API_TIMEOUT = 8000;

async function youtube(endpoint, params, apiKey) {
  const url = new URL(`${YOUTUBE_API}/${endpoint}`);

  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, String(value));
  }

  url.searchParams.set("key", apiKey);

  const response = await fetch(url, {
    signal: AbortSignal.timeout(API_TIMEOUT),
    headers: {
      Accept: "application/json"
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error?.message ||
      `YouTube API error: ${response.status}`
    );
  }

  return data;
}

function setCache(res, isLive) {
  const duration = isLive ? CACHE_LIVE : CACHE_OFFLINE;

  res.setHeader(
    "Cache-Control",
    `public, max-age=0, s-maxage=${duration}, stale-while-revalidate=60`
  );
}

function isPlayable(video) {
  return (
    video?.id &&
    video.status?.privacyStatus === "public" &&
    video.status?.embeddable === true &&
    video.snippet?.liveBroadcastContent !== "upcoming"
  );
}

function sendVideo(res, video) {
  const isLive =
    video.snippet.liveBroadcastContent === "live";

  setCache(res, isLive);

  return res.status(200).json({
    videoId: video.id,
    title: video.snippet.title,
    isLive
  });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "YouTube API key is not configured"
    });
  }

  try {
    const channelData = await youtube("channels", {
      part: "contentDetails",
      forHandle: HANDLE,
      fields: "items(id,contentDetails/relatedPlaylists/uploads)"
    }, apiKey);

    const channel = channelData.items?.[0];

    if (!channel) {
      return res.status(404).json({
        error: "Channel not found"
      });
    }

    const uploadsId =
      channel.contentDetails?.relatedPlaylists?.uploads;

    if (!uploadsId) {
      return res.status(404).json({
        error: "Uploads playlist not found"
      });
    }

    const [liveResult, uploadsResult] =
      await Promise.allSettled([

        youtube("search", {
          part: "snippet",
          channelId: channel.id,
          eventType: "live",
          type: "video",
          videoEmbeddable: "true",
          maxResults: 5,
          fields: "items(id/videoId)"
        }, apiKey),

        youtube("playlistItems", {
          part: "contentDetails",
          playlistId: uploadsId,
          maxResults: 15,
          fields: "items(contentDetails/videoId)"
        }, apiKey)

      ]);

    if (liveResult.status === "rejected") {
      console.warn(
        "Livestream search failed:",
        liveResult.reason?.message
      );
    }

    if (uploadsResult.status === "rejected") {
      console.warn(
        "Uploads request failed:",
        uploadsResult.reason?.message
      );
    }

    const liveIds =
      liveResult.status === "fulfilled"
        ? (liveResult.value.items || [])
            .map(item => item.id?.videoId)
            .filter(Boolean)
        : [];

    const uploadIds =
      uploadsResult.status === "fulfilled"
        ? (uploadsResult.value.items || [])
            .map(item => item.contentDetails?.videoId)
            .filter(Boolean)
        : [];

    const videoIds = [
      ...new Set([...liveIds, ...uploadIds])
    ];

    if (!videoIds.length) {
      const failed =
        liveResult.status === "rejected" ||
        uploadsResult.status === "rejected";

      return res.status(failed ? 502 : 404).json({
        error: failed
          ? "Could not load YouTube videos"
          : "No videos found"
      });
    }

    const videosData = await youtube("videos", {
      part: "snippet,status",
      id: videoIds.join(","),
      fields: "items(id,snippet(title,liveBroadcastContent),status(privacyStatus,embeddable))"
    }, apiKey);

    const videos = (videosData.items || [])
      .filter(isPlayable);

    const videoMap = new Map(
      videos.map(video => [video.id, video])
    );

    const live = videoIds
      .map(id => videoMap.get(id))
      .find(video =>
        video?.snippet?.liveBroadcastContent === "live"
      );

    if (live) {
      return sendVideo(res, live);
    }

    const latest = uploadIds
      .map(id => videoMap.get(id))
      .find(video =>
        video?.snippet?.liveBroadcastContent === "none"
      );

    if (!latest) {
      return res.status(
        uploadsResult.status === "rejected" ? 502 : 404
      ).json({
        error: "No playable videos found"
      });
    }

    return sendVideo(res, latest);

  } catch (error) {
    console.error(
      "YouTube integration error:",
      error.message
    );

    return res.status(502).json({
      error: "Could not load YouTube videos"
    });
  }
}
