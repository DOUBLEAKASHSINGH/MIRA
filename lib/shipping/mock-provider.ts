import crypto from "crypto";
import { isValidIndianPostalCode } from "@/lib/utils/state";
import type {
  CreateShipmentRequest,
  CreateShipmentResult,
  LabelResult,
  RateQuote,
  RateQuoteRequest,
  ServiceabilityRequest,
  ServiceabilityResult,
  ShippingProvider,
  TrackingResult,
  WebhookVerificationResult,
} from "./types";

function getDeliveryZone(postalCode: string): { daysMin: number; daysMax: number; basePaise: bigint; codSupported: boolean } {
  const clean = postalCode.trim();
  const prefix = clean.slice(0, 2);

  // Delhi NCR (MIRA home facility in New Delhi 1100xx)
  if (prefix === "11" || prefix === "12" || prefix === "20") {
    return { daysMin: 1, daysMax: 2, basePaise: 5900n, codSupported: true };
  }
  // Major metros (Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata, Pune, Ahmedabad)
  if (["40", "41", "56", "60", "50", "70", "38"].includes(prefix)) {
    return { daysMin: 2, daysMax: 4, basePaise: 7900n, codSupported: true };
  }
  // Remote / Islands
  if (["74", "68", "79", "19"].includes(prefix)) {
    return { daysMin: 5, daysMax: 7, basePaise: 12900n, codSupported: false };
  }
  // Rest of India
  return { daysMin: 3, daysMax: 5, basePaise: 9900n, codSupported: true };
}

export class MockShippingProvider implements ShippingProvider {
  readonly providerKey = "mock";

  async checkServiceability(req: ServiceabilityRequest): Promise<ServiceabilityResult> {
    if (!isValidIndianPostalCode(req.deliveryPostalCode)) {
      return {
        serviceable: false,
        codSupported: false,
        courierOptions: [],
      };
    }

    const zone = getDeliveryZone(req.deliveryPostalCode);
    const weightSlab = BigInt(Math.max(1, Math.ceil(req.weightGrams / 500)));
    const standardRate = zone.basePaise + (weightSlab - 1n) * 2500n;
    const codSupported = zone.codSupported;

    if (req.paymentMode === "COD" && !codSupported) {
      return {
        serviceable: true,
        estimatedDaysMin: zone.daysMin,
        estimatedDaysMax: zone.daysMax,
        codSupported: false,
        courierOptions: [
          {
            courierCode: "MOCK_BLUEDART",
            courierName: "BlueDart Surface (Mock)",
            ratePaise: standardRate + 1500n,
            estimatedDeliveryDays: zone.daysMin,
          },
        ],
      };
    }

    return {
      serviceable: true,
      estimatedDaysMin: zone.daysMin,
      estimatedDaysMax: zone.daysMax,
      codSupported,
      courierOptions: [
        {
          courierCode: "MOCK_DELHIVERY",
          courierName: "Delhivery Express (Mock)",
          ratePaise: standardRate,
          estimatedDeliveryDays: zone.daysMin,
        },
        {
          courierCode: "MOCK_BLUEDART",
          courierName: "BlueDart Air (Mock)",
          ratePaise: standardRate + 3000n,
          estimatedDeliveryDays: Math.max(1, zone.daysMin - 1),
        },
      ],
    };
  }

  async calculateRates(req: RateQuoteRequest): Promise<RateQuote[]> {
    const serviceability = await this.checkServiceability({
      pickupPostalCode: req.pickupPostalCode,
      deliveryPostalCode: req.deliveryPostalCode,
      paymentMode: req.paymentMode,
      weightGrams: req.parcel.weightGrams,
    });

    if (!serviceability.serviceable) {
      return [];
    }

    const codChargePaise = req.paymentMode === "COD" ? 4900n : 0n;
    return serviceability.courierOptions.map((opt) => ({
      courierCode: opt.courierCode,
      courierName: opt.courierName,
      freightPaise: opt.ratePaise,
      codChargePaise,
      totalRatePaise: opt.ratePaise + codChargePaise,
      estimatedDays: opt.estimatedDeliveryDays,
    }));
  }

  async createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult> {
    const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
    const courierName =
      req.preferredCourierCode === "MOCK_BLUEDART"
        ? "BlueDart Air (Mock)"
        : "Delhivery Express (Mock)";

    return {
      providerName: "MockShippingProvider",
      providerShipmentId: `mock_shp_${req.fulfilmentGroupId.slice(-6)}_${suffix}`,
      providerOrderId: `mock_ord_${req.orderNumber}`,
      awbCode: `MIRA${Date.now().toString().slice(-6)}${suffix.slice(0, 4)}`,
      courierName,
      status: "CREATED",
      rawMetadata: {
        mode: "mock",
        pickupPostalCode: req.pickupAddress.postalCode,
        deliveryPostalCode: req.deliveryAddress.postalCode,
      },
    };
  }

  async generateLabel(providerShipmentId: string): Promise<LabelResult> {
    return {
      labelUrl: `/api/admin/shipments/label?shipmentId=${encodeURIComponent(providerShipmentId)}`,
      mimeType: "application/pdf",
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    };
  }

  async getTracking(awbOrShipmentId: string): Promise<TrackingResult> {
    const now = new Date();
    const earlier = new Date(now.getTime() - 4 * 60 * 60 * 1000);
    return {
      awbCode: awbOrShipmentId,
      currentStatus: "PICKUP_SCHEDULED",
      estimatedDeliveryDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
      trackingUrl: `https://track.mira.in/awb/${encodeURIComponent(awbOrShipmentId)}`,
      events: [
        {
          timestamp: earlier,
          status: "CREATED",
          location: "New Delhi — MIRA Atelier Facility",
          description: "Shipment manifest generated by MIRA warehouse.",
        },
        {
          timestamp: now,
          status: "PICKUP_SCHEDULED",
          location: "New Delhi Hub",
          description: "Courier pickup scheduled.",
        },
      ],
    };
  }

  async cancelShipment(_providerShipmentId: string, _reason?: string): Promise<{ cancelled: boolean }> {
    return { cancelled: true };
  }

  async verifyWebhook(headers: Headers, rawBody: string): Promise<WebhookVerificationResult> {
    const expectedToken = process.env.SHIPROCKET_WEBHOOK_TOKEN || "mira-mock-webhook-secret";
    const providedToken = headers.get("x-shipping-signature") || headers.get("x-api-key") || "";

    const expectedBuf = Buffer.from(expectedToken);
    const providedBuf = Buffer.from(providedToken);
    const verified =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!verified) {
      return { verified: false };
    }

    try {
      const parsed = JSON.parse(rawBody) as {
        eventId?: string;
        awbCode?: string;
        providerShipmentId?: string;
        status?: WebhookVerificationResult["normalizedStatus"];
        description?: string;
      };
      return {
        verified: true,
        externalEventId: parsed.eventId || `mock_evt_${crypto.createHash("sha256").update(rawBody).digest("hex").slice(0, 16)}`,
        awbCode: parsed.awbCode,
        providerShipmentId: parsed.providerShipmentId,
        normalizedStatus: parsed.status || "IN_TRANSIT",
        eventTimestamp: new Date(),
        description: parsed.description || "Status updated via mock webhook",
      };
    } catch {
      return { verified: false };
    }
  }
}
