import { errorResponse, successResponse } from "@/lib/api/responses";
import { parseJson } from "@/lib/api/request";
import { createOrder } from "@/lib/services/orders";
import { createOrderRequestSchema } from "@/lib/validations/checkout";

export async function POST(request: Request) {
  try {
    const body = await parseJson(request, createOrderRequestSchema);
    const order = await createOrder(body.items, body.promoCode);
    return successResponse(order, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
