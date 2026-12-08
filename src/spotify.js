let cachedToken = null;
let tokenExpiresAt = 0;

async function getSpotifyToken() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) {
    throw new Error("Spotify metadata is not configured yet. Add Spotify API credentials in the cloud environment.");
  }

  if (cachedToken && Date.now() < tokenExpiresAt) return cachedToken;

  const basic = Buffer.from(`${id}:${secret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: "grant_type=client_credentials"
  });

  if (!response.ok) throw new Error(`Spotify authorization failed (${response.status}).`);
  const data = await response.json();
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000;
  return cachedToken;
}

export async function spotifyTrackToSearchQuery(input) {
  const match = input.match(/open\.spotify\.com\/track\/([A-Za-z0-9]+)/i);
  if (!match) throw new Error("For this starter version, use a Spotify track link (not an album or playlist link).");

  const token = await getSpotifyToken();
  const response = await fetch(`https://api.spotify.com/v1/tracks/${match[1]}`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!response.ok) throw new Error(`Spotify track lookup failed (${response.status}).`);
  const track = await response.json();
  const artists = (track.artists || []).map(a => a.name).join(" ");
  return `${track.name} ${artists}`.trim();
}
