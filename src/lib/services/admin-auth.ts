import "server-only";

import { ApiError, databaseError } from "@/lib/api/errors";
import { createSupabaseAuthClient, createSupabaseServiceClient } from "@/lib/supabase/clients";

export type AdminAuthDependencies = {
  verifyAccessToken: (token: string) => Promise<string | null>;
  hasAdminRecord: (userId: string) => Promise<boolean>;
};

const supabaseAdminAuthDependencies: AdminAuthDependencies = {
  async verifyAccessToken(token) {
    const { data, error } = await createSupabaseAuthClient().auth.getUser(token);
    if (error || !data.user) {
      return null;
    }
    return data.user.id;
  },
  async hasAdminRecord(userId) {
    const { data, error } = await createSupabaseServiceClient()
      .from("admin_users")
      .select("id")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      throw databaseError();
    }
    return data !== null;
  },
};

export function getBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return null;
  }
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization.trim());
  return match?.[1] ?? null;
}

export async function requireAdmin(
  request: Request,
  dependencies: AdminAuthDependencies = supabaseAdminAuthDependencies,
): Promise<{ userId: string }> {
  const token = getBearerToken(request);
  if (!token) {
    throw new ApiError("UNAUTHORIZED", "A valid bearer token is required.", 401);
  }

  const userId = await dependencies.verifyAccessToken(token);
  if (!userId) {
    throw new ApiError("UNAUTHORIZED", "The access token is invalid or expired.", 401);
  }

  if (!(await dependencies.hasAdminRecord(userId))) {
    throw new ApiError("FORBIDDEN", "Admin access is required.", 403);
  }

  return { userId };
}
