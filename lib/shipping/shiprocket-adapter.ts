import crypto from "crypto";
import { getStateBySubdivisionCode } from "@/lib/utils/state";
import { paiseToRupeesNumber, rupeesToPaiseBigInt } from "@/lib/money";
import type {
  CreateShipmentRequest,
  CreateShipmentResult,
  LabelResult,
  NormalizedShipmentStatus,
  RateQuote,
  RateQuoteRequest,
  ServiceabilityRequest,
  ServiceabilityResult,
  ShippingProvider,
  TrackingResult,
  WebhookVerificationResult,
} from "./types";

const SHIPROCKET_STATUS_MAP: Record<string, NormalizedShipmentStatus> = {
  NEW: "CREATED",
  "PICKUP SCHEDULED": "PICKUP_SCHEDULED",
  "PICKED UP": "IN_TRANSIT",
  "IN TRANSIT": "IN_TRANSIT",
  "OUT FOR DELIVERY": "OUT_FOR_DELIVERY",
  DELIVERED: "DELIVERED",
  "RTO INITIATED": "RTO_INITIATED",
  "RTO DELIVERED": "RTO_DELIVERED",
  CANCELED: "CANCELLED",
  CANCELLED: "CANCELLED",
};

export class ShiprocketAdapter implements ShippingProvider {
  readonly providerKey = "shiprocket";
  private baseUrl: string;
  private cachedToken: { token: string; expiresAt: number } | null = null;

  constructor() {
    this.baseUrl =
      process.env.SHIPROCKET_API_URL || "https://apiv2.shiprocket.in/v1/external";
  }

  private async getAuthToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) {
      return this.cachedToken.token;
    }

    const email = process.env.SHIPROCKET_EMAIL;
    const password = process.env.SHIPROCKET_PASSWORD;
    if (!email || !password) {
      throw new Error("Shiprocket credentials are not configured.");
    }

    const response = await fetch(`${this.baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Shiprocket authentication failed (${response.status})`);
    }

    const data = (await response.json()) as { token?: string };
    if (!data.token) {
      throw new Error("Shiprocket auth response missing token");
    }

    // Cache token for 8 days (Shiprocket tokens are valid ~10 days)
    this.cachedToken = {
      token: data.token,
      expiresAt: Date.now() + 8 * 24 * 60 * 60 * 1000,
    };
    return data.token;
  }

  async checkServiceability(req: ServiceabilityRequest): Promise<ServiceabilityResult> {
    const token = await this.getAuthToken();
    const weightKg = Math.max(0.1, req.weightGrams / 1000).toFixed(2);
    const params = new URLSearchParams({
      pickup_postcode: req.pickupPostalCode,
      delivery_postcode: req.deliveryPostalCode,
      cod: req.paymentMode === "COD" ? "1" : "0",
      weight: weightKg,
    });

    const response = await fetch(
      `${this.baseUrl}/courier/serviceability/?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      throw new Error(`Shiprocket serviceability failed (${response.status})`);
    }

    const payload = (await response.json()) as {
      data?: {
        available_courier_companies?: Array<{
          courier_company_id: number;
          courier_name: string;
          rate: number;
          estimated_delivery_days?: string;
          cod: number;
        }>;
      };
    };

    const companies = payload.data?.available_courier_companies ?? [];
    if (companies.length === 0) {
      return { serviceable: false, codSupported: false, courierOptions: [] };
    }

    const courierOptions = companies.slice(0, 4).map((c) => ({
      courierCode: String(c.courier_company_id),
      courierName: c.courier_name,
      ratePaise: rupeesToPaiseBigInt(c.rate),
      estimatedDeliveryDays: Number(c.estimated_delivery_days || 4) || 4,
    }));

    const days = courierOptions.map((c) => c.estimatedDeliveryDays);
    return {
      serviceable: true,
      estimatedDaysMin: Math.min(...days),
      estimatedDaysMax: Math.max(...days),
      codSupported: companies.some((c) => c.cod === 1),
      courierOptions,
    };
  }

  async calculateRates(req: RateQuoteRequest): Promise<RateQuote[]> {
    const serviceability = await this.checkServiceability({
      pickupPostalCode: req.pickupPostalCode,
      deliveryPostalCode: req.deliveryPostalCode,
      paymentMode: req.paymentMode,
      weightGrams: req.parcel.weightGrams,
    });

    return serviceability.courierOptions.map((c) => ({
      courierCode: c.courierCode,
      courierName: c.courierName,
      freightPaise: c.ratePaise,
      codChargePaise: 0n,
      totalRatePaise: c.ratePaise,
      estimatedDays: c.estimatedDeliveryDays,
    }));
  }

  async createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult> {
    const token = await this.getAuthToken();
    const deliveryState = getStateBySubdivisionCode(req.deliveryAddress.stateSubdivisionCode);

    const payload = {
      order_id: `${req.orderNumber}-${req.fulfilmentGroupId.slice(-4)}`,
      order_date: new Date().toISOString().slice(0, 10),
      pickup_location: "MIRA Warehouse",
      billing_customer_name: req.deliveryAddress.name,
      billing_last_name: "",
      billing_address: req.deliveryAddress.line1,
      billing_address_2: req.deliveryAddress.line2 || "",
      billing_city: req.deliveryAddress.city,
      billing_pincode: req.deliveryAddress.postalCode,
      billing_state: deliveryState?.name || "Delhi",
      billing_country: "India",
      billing_phone: req.deliveryAddress.phone.replace(/\D/g, "").slice(-10),
      shipping_is_billing: true,
      order_items: req.items.map((item) => ({
        name: item.name,
        sku: item.skuCode,
        units: item.quantity,
        selling_price: paiseToRupeesNumber(item.unitPricePaise, 2),
        hsn: item.hsnCode,
      })),
      payment_method: req.paymentMode === "COD" ? "COD" : "Prepaid",
      sub_total: paiseToRupeesNumber(
        req.items.reduce(
          (sum, i) => sum + i.unitPricePaise * BigInt(i.quantity),
          0n
        ),
        2
      ),
      length: req.parcel.lengthCm,
      breadth: req.parcel.breadthCm,
      height: req.parcel.heightCm,
      weight: Math.max(0.1, req.parcel.weightGrams / 1000),
    };

    const res = await fetch(`${this.baseUrl}/orders/create/adhoc`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Shiprocket create order failed (${res.status})`);
    }

    const result = (await res.json()) as {
      shipment_id?: number;
      order_id?: number;
      awb_code?: string;
      courier_name?: string;
    };

    return {
      providerName: "Shiprocket",
      providerShipmentId: String(result.shipment_id || ""),
      providerOrderId: result.order_id ? String(result.order_id) : undefined,
      awbCode: result.awb_code || `SR-${result.shipment_id || Date.now()}`,
      courierName: result.courier_name || "Shiprocket Courier",
      status: "CREATED",
      rawMetadata: result as unknown as Record<string, unknown>,
    };
  }

  async generateLabel(providerShipmentId: string): Promise<LabelResult> {
    const token = await this.getAuthToken();
    const res = await fetch(`${this.baseUrl}/courier/generate/label`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ shipment_id: [Number(providerShipmentId)] }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      throw new Error(`Shiprocket label generation failed (${res.status})`);
    }
    const data = (await res.json()) as { label_url?: string };
    return {
      labelUrl: data.label_url || "",
      mimeType: "application/pdf",
    };
  }

  async getTracking(awbOrShipmentId: string): Promise<TrackingResult> {
    const token = await this.getAuthToken();
    const res = await fetch(
      `${this.baseUrl}/courier/track/awb/${encodeURIComponent(awbOrShipmentId)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!res.ok) {
      throw new Error(`Shiprocket tracking lookup failed (${res.status})`);
    }
    const data = (await res.json()) as {
      tracking_data?: {
        track_url?: string;
        etd?: string;
        shipment_track_activities?: Array<{
          date: string;
          status: string;
          location: string;
          activity: string;
        }>;
      };
    };

    const activities = data.tracking_data?.shipment_track_activities ?? [];
    const mappedEvents = activities.map((act) => ({
      timestamp: new Date(act.date),
      status:
        SHIPROCKET_STATUS_MAP[act.status.toUpperCase()] || "IN_TRANSIT",
      location: act.location,
      description: act.activity,
    }));

    return {
      awbCode: awbOrShipmentId,
      currentStatus: mappedEvents[0]?.status || "IN_TRANSIT",
      estimatedDeliveryDate: data.tracking_data?.etd
        ? new Date(data.tracking_data.etd)
        : undefined,
      trackingUrl: data.tracking_data?.track_url,
      events: mappedEvents,
    };
  }

  async cancelShipment(providerShipmentId: string): Promise<{ cancelled: boolean }> {
    const token = await this.getAuthToken();
    const res = await fetch(`${this.baseUrl}/orders/cancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ ids: [Number(providerShipmentId)] }),
      signal: AbortSignal.timeout(10000),
    });
    return { cancelled: res.ok };
  }

  async verifyWebhook(headers: Headers, rawBody: string): Promise<WebhookVerificationResult> {
    const expectedToken = process.env.SHIPROCKET_WEBHOOK_TOKEN;
    if (!expectedToken) {
      return { verified: false };
    }
    const provided = headers.get("x-api-key") || "";
    const expectedBuf = Buffer.from(expectedToken);
    const providedBuf = Buffer.from(provided);
    const verified =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!verified) return { verified: false };

    try {
      const body = JSON.parse(rawBody) as {
        awb?: string;
        shipment_id?: number;
        current_status?: string;
        etd?: string;
        scans?: Array<{ date: string; activity: string }>;
      };
      const statusKey = (body.current_status || "").toUpperCase();
      return {
        verified: true,
        externalEventId: `sr_${body.awb || body.shipment_id}_${crypto.createHash("sha256").update(rawBody).digest("hex").slice(0, 12)}`,
        awbCode: body.awb,
        providerShipmentId: body.shipment_id ? String(body.shipment_id) : undefined,
        normalizedStatus: SHIPROCKET_STATUS_MAP[statusKey] || "IN_TRANSIT",
        eventTimestamp: new Date(),
        description: body.scans?.[0]?.activity || body.current_status || "Tracking update",
      };
    } catch {
      return { verified: false };
    }
  }
}
