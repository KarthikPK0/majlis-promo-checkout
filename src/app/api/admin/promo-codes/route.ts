import { errorResponse, successResponse } from "@/lib/api/responses";
import { parseJson } from "@/lib/api/request";
import { requireAdmin } from "@/lib/services/admin-auth";
import { createPromoCode, listPromoCodes } from "@/lib/services/admin-promo-codes";
import { createPromoCodeSchema } from "@/lib/validations/admin-promo-code";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return successResponse(await listPromoCodes());
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const body = await parseJson(request, createPromoCodeSchema);
    return successResponse(await createPromoCode(body), 201);
  } catch (error) {
    return errorResponse(error);
  }
}
