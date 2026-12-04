import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  const startTime = Date.now();
  let dbStatus = "DISCONNECTED";
  let dbLatencyMs: number | null = null;

  try {
    // Test database connectivity if DATABASE_URL is configured
    if (process.env.DATABASE_URL) {
      const dbStart = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - dbStart;
      dbStatus = "CONNECTED";
    } else {
      dbStatus = "NOT_CONFIGURED (Pending Stage 2 Database Credentials)";
    }
  } catch (error) {
    dbStatus = `ERROR: ${error instanceof Error ? error.message : "Connection failed"}`;
  }

  const responseTimeMs = Date.now() - startTime;

  return NextResponse.json(
    {
      status: "HEALTHY",
      service: "mira-d2c-platform",
      version: "0.1.0",
      stage: "Stage 1: Project Initialization & Technical Foundation",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      checks: {
        api: "OK",
        database: {
          status: dbStatus,
          latencyMs: dbLatencyMs,
        },
      },
      metrics: {
        responseTimeMs,
      },
    },
    { status: 200 }
  );
}
