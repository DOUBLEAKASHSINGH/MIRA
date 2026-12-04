export interface AddressInput {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  stateSubdivisionCode: string; // ISO 3166-2 e.g. "IN-DL", "IN-MH"
  gstStateCode: string;         // 2-digit string e.g. "07", "27"
  postalCode: string;
  countryCode: "IN";
}

export interface ParcelDimensions {
  weightGrams: number;
  lengthCm: number;
  breadthCm: number;
  heightCm: number;
}

export interface ServiceabilityRequest {
  pickupPostalCode: string;
  deliveryPostalCode: string;
  paymentMode: "PREPAID" | "COD";
  weightGrams: number;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  estimatedDaysMin?: number;
  estimatedDaysMax?: number;
  codSupported: boolean;
  courierOptions: Array<{
    courierCode: string;
    courierName: string;
    ratePaise: bigint;
    estimatedDeliveryDays: number;
  }>;
}

export interface RateQuoteRequest {
  pickupPostalCode: string;
  deliveryPostalCode: string;
  parcel: ParcelDimensions;
  declaredValuePaise: bigint;
  paymentMode: "PREPAID" | "COD";
}

export interface RateQuote {
  courierCode: string;
  courierName: string;
  freightPaise: bigint;
  codChargePaise: bigint;
  totalRatePaise: bigint;
  estimatedDays: number;
}

export interface CreateShipmentRequest {
  fulfilmentGroupId: string;
  orderNumber: string;
  pickupAddress: AddressInput;
  deliveryAddress: AddressInput;
  parcel: ParcelDimensions;
  items: Array<{
    skuCode: string;
    name: string;
    quantity: number;
    unitPricePaise: bigint;
    hsnCode: string;
  }>;
  paymentMode: "PREPAID" | "COD";
  collectableAmountPaise: bigint; // 0 for PREPAID
  preferredCourierCode?: string;
}

export type NormalizedShipmentStatus =
  | "CREATED"
  | "PICKUP_SCHEDULED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "RTO_INITIATED"
  | "RTO_DELIVERED"
  | "CANCELLED"
  | "EXCEPTION";

export interface CreateShipmentResult {
  providerName: string;
  providerShipmentId: string;
  providerOrderId?: string;
  awbCode: string;
  courierName: string;
  status: NormalizedShipmentStatus;
  rawMetadata?: Record<string, unknown>;
}

export interface LabelResult {
  labelUrl: string;
  mimeType: "application/pdf";
  expiresAt?: Date;
}

export interface TrackingResult {
  awbCode: string;
  currentStatus: NormalizedShipmentStatus;
  estimatedDeliveryDate?: Date;
  trackingUrl?: string;
  events: Array<{
    timestamp: Date;
    status: NormalizedShipmentStatus;
    location?: string;
    description: string;
  }>;
}

export interface WebhookVerificationResult {
  verified: boolean;
  externalEventId?: string;
  awbCode?: string;
  providerShipmentId?: string;
  normalizedStatus?: NormalizedShipmentStatus;
  eventTimestamp?: Date;
  description?: string;
}

export interface ShippingProvider {
  readonly providerKey: string;
  checkServiceability(req: ServiceabilityRequest): Promise<ServiceabilityResult>;
  calculateRates(req: RateQuoteRequest): Promise<RateQuote[]>;
  createShipment(req: CreateShipmentRequest): Promise<CreateShipmentResult>;
  generateLabel(providerShipmentId: string): Promise<LabelResult>;
  getTracking(awbOrShipmentId: string): Promise<TrackingResult>;
  cancelShipment(providerShipmentId: string, reason?: string): Promise<{ cancelled: boolean }>;
  verifyWebhook(headers: Headers, rawBody: string): Promise<WebhookVerificationResult>;
}
