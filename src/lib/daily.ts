// Thin server-side wrapper around the Daily.co REST API used for live classes.
// Works on the free Daily plan (10,000 participant-minutes/month): create an
// account at https://dashboard.daily.co, copy the API key from the
// "Developers" tab, and set it as DAILY_API_KEY in .env.local.
// REST reference: https://docs.daily.co/reference

const DAILY_API_BASE = "https://api.daily.co/v1";

// Classes auto-close after 4h (see /api/classroom/active). The Daily room gets
// a little extra headroom so it outlives the app-level session; Daily deletes
// expired rooms automatically, so nothing lingers on the account.
const ROOM_TTL_SEC = 5 * 60 * 60;

export class DailyConfigError extends Error {}

function authHeaders(): Record<string, string> {
  const key = process.env.DAILY_API_KEY;
  if (!key) {
    throw new DailyConfigError(
      "Video calling is not configured: DAILY_API_KEY is missing. Create a free account at https://dashboard.daily.co and add its API key to .env.local."
    );
  }
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
}

async function dailyRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${DAILY_API_BASE}${path}`, {
      ...init,
      headers: { ...authHeaders(), ...(init?.headers as Record<string, string>) },
    });
  } catch {
    throw new Error("Could not reach the Daily.co API. Check your internet connection.");
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Daily API error ${res.status} on ${path}: ${body.slice(0, 300)}`);
  }
  // Some endpoints (e.g. room deletion) can return an empty body
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : ({} as T);
}

export interface DailyRoom {
  name: string;
  url: string;
}

// Creates a private room — only participants holding a meeting token minted by
// this server can join. Room names must be unique per Daily account, so we
// derive them from the classroom's ObjectId.
export async function createDailyRoom(name: string): Promise<DailyRoom> {
  const room = await dailyRequest<DailyRoom & { url: string }>("/rooms", {
    method: "POST",
    body: JSON.stringify({
      name,
      privacy: "private",
      properties: {
        exp: Math.floor(Date.now() / 1000) + ROOM_TTL_SEC,
      },
    }),
  });
  return { name: room.name, url: room.url };
}

export async function deleteDailyRoom(name: string): Promise<void> {
  await dailyRequest(`/rooms/${encodeURIComponent(name)}`, { method: "DELETE" });
}

export async function createMeetingToken(opts: {
  roomName: string;
  userName: string;
  isOwner: boolean;
}): Promise<string> {
  const data = await dailyRequest<{ token: string }>("/meeting-tokens", {
    method: "POST",
    body: JSON.stringify({
      properties: {
        room_name: opts.roomName,
        user_name: opts.userName,
        is_owner: opts.isOwner,
        exp: Math.floor(Date.now() / 1000) + ROOM_TTL_SEC,
      },
    }),
  });
  return data.token;
}
