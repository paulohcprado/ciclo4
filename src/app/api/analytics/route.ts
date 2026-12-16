import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

const ANALYTICS_PATH = path.join(process.cwd(), "data", "analytics.json");

interface AnalyticsData {
  totalUniqueVisitors: number;
  totalPageViews: number;
  uniqueHashes: string[];
  daily: Record<
    string,
    {
      uniqueVisitors: number;
      pageViews: number;
      hashes: string[];
    }
  >;
  updatedAt: string;
}

async function readAnalytics(): Promise<AnalyticsData> {
  try {
    const raw = await fs.readFile(ANALYTICS_PATH, "utf-8");
    return JSON.parse(raw) as AnalyticsData;
  } catch {
    return {
      totalUniqueVisitors: 0,
      totalPageViews: 0,
      uniqueHashes: [],
      daily: {},
      updatedAt: new Date().toISOString(),
    };
  }
}

async function writeAnalyticsAtomic(data: AnalyticsData): Promise<void> {
  data.updatedAt = new Date().toISOString();
  await fs.mkdir(path.dirname(ANALYTICS_PATH), { recursive: true });
  const tmp = `${ANALYTICS_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmp, ANALYTICS_PATH);
}

export async function GET() {
  const data = await readAnalytics();
  const today = new Date().toISOString().slice(0, 10);
  const todayStats = data.daily[today] ?? { uniqueVisitors: 0, pageViews: 0 };

  return NextResponse.json({
    totalUniqueVisitors: data.totalUniqueVisitors,
    todayUniqueVisitors: todayStats.uniqueVisitors,
    totalPageViews: data.totalPageViews,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const clientVisitorId = String(body.visitorId ?? "").trim();
  const ip =
    request.headers.get("x-forwarded-for") ??
    request.headers.get("x-real-ip") ??
    "local";
  const ua = request.headers.get("user-agent") ?? "";

  const rawIdentity = clientVisitorId || `${ip}|${ua}`;
  const visitorHash = crypto
    .createHash("sha256")
    .update(`ciclo4-salt-v1|${rawIdentity}`)
    .digest("hex");

  const data = await readAnalytics();
  const today = new Date().toISOString().slice(0, 10);

  if (!data.uniqueHashes.includes(visitorHash)) {
    data.uniqueHashes.push(visitorHash);
    data.totalUniqueVisitors = data.uniqueHashes.length;
  }
  data.totalPageViews += 1;

  if (!data.daily[today]) {
    data.daily[today] = { uniqueVisitors: 0, pageViews: 0, hashes: [] };
  }
  if (!data.daily[today].hashes.includes(visitorHash)) {
    data.daily[today].hashes.push(visitorHash);
    data.daily[today].uniqueVisitors = data.daily[today].hashes.length;
  }
  data.daily[today].pageViews += 1;

  await writeAnalyticsAtomic(data);

  return NextResponse.json({
    totalUniqueVisitors: data.totalUniqueVisitors,
    todayUniqueVisitors: data.daily[today].uniqueVisitors,
    totalPageViews: data.totalPageViews,
  });
}
