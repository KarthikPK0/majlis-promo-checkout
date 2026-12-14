import { NextResponse } from "next/server";
import { ApiError, SupabaseConfigurationError } from "@/lib/api/errors";

export type SuccessEnvelope<T> = {
  success: true;
  data: T;
};

export type ErrorEnvelope = {
  success: false;
  error: {
    code: string;
    message: string;
    issues?: Array<{ path: string; message: string }>;
  };
};

export function successResponse<T>(data: T, status = 200): NextResponse<SuccessEnvelope<T>> {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(error: unknown): NextResponse<ErrorEnvelope> {
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.issues ? { issues: error.issues } : {}),
        },
      },
      { status: error.status },
    );
  }

  if (error instanceof SupabaseConfigurationError) {
    const message =
      process.env.NODE_ENV === "production"
        ? "The server is not configured to access its database."
        : error.message;
    return NextResponse.json(
      {
        success: false,
        error: { code: "SERVER_CONFIGURATION_ERROR", message },
      },
      { status: 500 },
    );
  }

  console.error("Unhandled API error.");
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      },
    },
    { status: 500 },
  );
}
