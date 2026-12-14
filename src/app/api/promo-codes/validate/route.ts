import { errorResponse, successResponse } from "@/lib/api/responses";
import { parseJson } from "@/lib/api/request";
import { validatePromoForItems } from "@/lib/services/promo-codes";
import { validatePromoRequestSchema } from "@/lib/validations/checkout";

export async function POST(request: Request) {
  try {
    const body = await parseJson(request, validatePromoRequestSchema);
    const result = await validatePromoForItems(body.code, body.items);
    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
