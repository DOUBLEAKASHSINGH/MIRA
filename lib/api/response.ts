import { NextResponse } from "next/server";
import { serializeJsonSafe } from "@/lib/money";

export interface ApiErrorDetail {
  field?: string;
  issue: string;
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data: serializeJsonSafe(data),
      meta: {
        timestamp: new Date().toISOString(),
        requestId: `req_mira_${crypto.randomUUID().slice(0, 8)}`,
      },
    },
    { status }
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  details?: ApiErrorDetail[]
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details && details.length > 0 ? { details } : {}),
      },
      meta: {
        timestamp: new Date().toISOString(),
        requestId: `req_mira_${crypto.randomUUID().slice(0, 8)}`,
      },
    },
    { status }
  );
}
