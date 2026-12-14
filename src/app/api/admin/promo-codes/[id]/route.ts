import { z } from "zod";
import { errorResponse, successResponse } from "@/lib/api/responses";
import { parseJson } from "@/lib/api/request";
import { validationError } from "@/lib/api/errors";
import { requireAdmin } from "@/lib/services/admin-auth";
import { updatePromoCode } from "@/lib/services/admin-promo-codes";
import { updatePromoCodeSchema } from "@/lib/validations/admin-promo-code";

const promoCodeIdSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  try {
    await requireAdmin(request);
    const id = promoCodeIdSchema.safeParse(context.params.id);
    if (!id.success) {
      throw validationError([{ path: "id", message: "A valid promo-code ID is required." }]);
    }
    const body = await parseJson(request, updatePromoCodeSchema);
    return successResponse(await updatePromoCode(id.data, body));
  } catch (error) {
    return errorResponse(error);
  }
}
