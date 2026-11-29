
const HANDLE = "@piwcvictorymtl";

async function youtube(endpoint, params, apiKey) {
  const url = new URL(
    `https://www.googleapis.com/youtube/v3/${endpoint}`
  );

  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, String(value));
  }

  url.searchParams.set("key", apiKey);

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "YouTube API error");
  }

  return data;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "YouTube API key is not configured"
    });
  }

  res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=60"
  );

  try {
    const channelData = await youtube("channels", {
      part: "contentDetails",
      forHandle: HANDLE
    }, apiKey);

    const channel = channelData.items?.[0];

    if (!channel) {
      return res.status(404).json({
        error: "Channel not found"
      });
    }

    const liveData = await youtube("search", {
      part: "snippet",
      channelId: channel.id,
      eventType: "live",
      type: "video",
      maxResults: 1
    }, apiKey);

    const live = liveData.items?.[0];

    if (live?.id?.videoId) {
      return res.status(200).json({
        videoId: live.id.videoId,
        title: live.snippet.title,
        isLive: true
      });
    }

    const uploadsId =
      channel.contentDetails?.relatedPlaylists?.uploads;

    const uploadsData = await youtube("playlistItems", {
      part: "snippet",
      playlistId: uploadsId,
      maxResults: 10
    }, apiKey);

    const latest = uploadsData.items?.find(
      item => item.snippet?.resourceId?.videoId
    );

    if (!latest) {
      return res.status(404).json({
        error: "No videos found"
      });
    }

    return res.status(200).json({
      videoId: latest.snippet.resourceId.videoId,
      title: latest.snippet.title,
      isLive: false
    });

  } catch (error) {
    console.error("YouTube integration error:", error.message);
    return res.status(502).json({
      error: "Could not load YouTube videos"
    });
  }
}
