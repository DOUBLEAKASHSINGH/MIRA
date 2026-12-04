import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getShippingProvider } from "@/lib/shipping";
import { isValidIndianPostalCode } from "@/lib/utils/state";
import { MIRA_PICKUP_POSTAL_CODE } from "@/services/checkout.service";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      postalCode?: string;
      weightGrams?: number;
    };
    const postalCode = (body.postalCode || "").trim();
    if (!isValidIndianPostalCode(postalCode)) {
      return apiError("INVALID_PIN", "Please enter a valid 6-digit Indian PIN code.", 400);
    }

    const provider = getShippingProvider();
    const result = await provider.checkServiceability({
      pickupPostalCode: MIRA_PICKUP_POSTAL_CODE,
      deliveryPostalCode: postalCode,
      paymentMode: "PREPAID",
      weightGrams: body.weightGrams || 300,
    });

    return apiSuccess(result);
  } catch (error) {
    return apiError(
      "SERVICEABILITY_FAILED",
      error instanceof Error ? error.message : "Could not verify PIN code",
      500
    );
  }
}
