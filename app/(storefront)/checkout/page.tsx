"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, X, Smartphone, CreditCard, Building2 } from "lucide-react";
import { INDIAN_STATES } from "@/lib/utils/state";
import { formatPaiseToINR } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";
import { Button } from "@/components/ui/button";

interface QuoteData {
  subtotalPaise: number;
  discountPaise: number;
  shippingChargePaise: number;
  grandTotalPaise: number;
  codEligible: boolean;
  codMaxOrderPaise: number;
  serviceability: {
    estimatedDaysMin?: number;
    estimatedDaysMax?: number;
  };
  taxBreakdown: {
    taxRegime: "INTRA_STATE" | "INTER_STATE";
    taxableValuePaise: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    totalTaxPaise: number;
  };
}

interface SandboxModalState {
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amountPaise: number;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, fetchCart } = useCartStore();
  const idempotencyKeyRef = useRef<string>("");

  const [recipientName, setRecipientName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateSubdivisionCode, setStateSubdivisionCode] = useState("IN-MH");
  const [postalCode, setPostalCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "COD">("RAZORPAY");

  const [quote, setQuote] = useState<QuoteData | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [sandboxModal, setSandboxModal] = useState<SandboxModalState | null>(null);
  const [sandboxChannel, setSandboxChannel] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");
  const [sandboxProcessing, setSandboxProcessing] = useState(false);

  useEffect(() => {
    idempotencyKeyRef.current = `chk_${crypto.randomUUID()}`;
    fetchCart();
    fetch("/api/account/addresses")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const def = json?.data?.addresses?.[0];
        if (def) {
          setRecipientName(def.recipientName || "");
          setPhone(def.phone || "");
          setLine1(def.line1 || "");
          setLine2(def.line2 || "");
          setCity(def.city || "");
          setStateSubdivisionCode(def.stateSubdivisionCode || "IN-MH");
          setPostalCode(def.postalCode || "");
        }
      })
      .catch(() => {});
  }, [fetchCart]);

  useEffect(() => {
    if (postalCode.length === 6 && (cart?.items.length ?? 0) > 0) {
      setQuoteError(null);
      fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryPostalCode: postalCode,
          stateSubdivisionCode,
          paymentMethod,
        }),
      })
        .then((r) => r.json())
        .then((json) => {
          if (json.success) {
            setQuote(json.data);
          } else {
            setQuote(null);
            setQuoteError(json.error?.message || "Could not verify PIN code.");
          }
        })
        .catch(() => {});
    }
  }, [postalCode, stateSubdivisionCode, paymentMethod, cart?.items.length]);

  async function completeSandboxRazorpay() {
    if (!sandboxModal) return;
    setSandboxProcessing(true);
    setSubmitError(null);

    try {
      const verifyRes = await fetch("/api/payments/razorpay/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: sandboxModal.orderId,
          razorpayOrderId: sandboxModal.razorpayOrderId,
          razorpayPaymentId: `pay_test_${Date.now()}`,
          razorpaySignature: "sandbox",
          isTestSandbox: true,
        }),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.success) {
        setSubmitError(verifyJson.error?.message || "Payment verification failed.");
        setSandboxProcessing(false);
        setSandboxModal(null);
        return;
      }
      await fetchCart();
      router.push(`/checkout/confirmation/${sandboxModal.orderNumber}`);
    } catch {
      setSubmitError("Payment verification failed.");
      setSandboxProcessing(false);
      setSandboxModal(null);
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const orderRes = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestEmail: guestEmail || null,
          paymentMethod,
          idempotencyKey: idempotencyKeyRef.current || undefined,
          deliveryAddress: {
            recipientName,
            phone,
            line1,
            line2,
            city,
            stateSubdivisionCode,
            postalCode,
          },
        }),
      });
      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson.success) {
        setSubmitError(orderJson.error?.message || "Order creation failed.");
        setSubmitting(false);
        return;
      }

      const { orderId, orderNumber, grandTotalPaise } = orderJson.data;

      if (paymentMethod === "COD") {
        await fetchCart();
        router.push(`/checkout/confirmation/${orderNumber}`);
        return;
      }

      const payRes = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const payJson = await payRes.json();
      if (!payRes.ok || !payJson.success) {
        setSubmitError(payJson.error?.message || "Payment gateway init failed.");
        setSubmitting(false);
        return;
      }

      const { razorpayOrderId, isTestSandbox } = payJson.data;

      if (isTestSandbox) {
        setSubmitting(false);
        setSandboxModal({
          orderId,
          orderNumber,
          razorpayOrderId,
          amountPaise: Number(grandTotalPaise || payJson.data.amount),
        });
        return;
      }

      const rzpWindow = window as unknown as {
        Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
      };
      if (rzpWindow.Razorpay) {
        const rzp = new rzpWindow.Razorpay({
          key: payJson.data.keyId,
          amount: payJson.data.amount,
          currency: "INR",
          name: "MIRA",
          description: `Order ${orderNumber}`,
          order_id: razorpayOrderId,
          prefill: {
            name: recipientName,
            email: guestEmail || undefined,
            contact: phone,
          },
          theme: { color: "#181816" },
          handler: async (resp: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpayOrderId: resp.razorpay_order_id,
                razorpaySignature: resp.razorpay_signature,
              }),
            });
            await fetchCart();
            router.push(`/checkout/confirmation/${orderNumber}`);
          },
        });
        rzp.open();
      } else {
        setSubmitError("Razorpay checkout script failed to load. Please retry.");
        setSubmitting(false);
      }
    } catch {
      setSubmitError("Unexpected error placing order.");
      setSubmitting(false);
    }
  }

  const items = cart?.items ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 py-10">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div className="flex items-center justify-between border-b border-mira-border pb-4 mb-8">
        <h1 className="font-serif text-3xl">Secure Checkout</h1>
        <span className="inline-flex items-center gap-1.5 text-xs text-mira-success">
          <Lock className="h-3.5 w-3.5" /> 256-Bit Encrypted Indian Checkout
        </span>
      </div>

      {items.length === 0 ? (
        <div className="border border-mira-border bg-white p-10 text-center space-y-4">
          <p className="font-serif text-2xl">Your shopping bag is empty</p>
          <Link href="/new-in">
            <Button>Continue Shopping</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left: Delivery & Payment */}
          <div className="lg:col-span-7 space-y-6">
            <div className="border border-mira-border bg-white p-6 space-y-4">
              <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
                1. Contact &amp; Indian Delivery Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Full Name *"
                  className="border border-mira-border px-3 py-2.5 text-sm"
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-Digit Mobile (+91) *"
                  className="border border-mira-border px-3 py-2.5 text-sm"
                />
              </div>

              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="Email for GST Invoice & Tracking (Optional if signed in)"
                className="w-full border border-mira-border px-3 py-2.5 text-sm"
              />

              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="Flat / House No., Building, Street *"
                className="w-full border border-mira-border px-3 py-2.5 text-sm"
              />

              <input
                type="text"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                placeholder="Landmark / Locality (Optional)"
                className="w-full border border-mira-border px-3 py-2.5 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City *"
                  className="border border-mira-border px-3 py-2.5 text-sm"
                />
                <select
                  value={stateSubdivisionCode}
                  onChange={(e) => setStateSubdivisionCode(e.target.value)}
                  className="border border-mira-border px-3 py-2.5 text-sm"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st.stateSubdivisionCode} value={st.stateSubdivisionCode}>
                      {st.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-Digit PIN *"
                  className="border border-mira-border px-3 py-2.5 text-sm tabular-nums"
                />
              </div>

              {quoteError && (
                <p className="text-xs text-mira-danger">{quoteError}</p>
              )}
              {quote && (
                <p className="text-xs text-mira-success">
                  Courier serviceable: Est. delivery in {quote.serviceability.estimatedDaysMin}–
                  {quote.serviceability.estimatedDaysMax} days.
                </p>
              )}
            </div>

            <div className="border border-mira-border bg-white p-6 space-y-4">
              <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
                2. Payment Method
              </h2>

              <label className="flex items-start gap-3 border border-mira-border p-4 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "RAZORPAY"}
                  onChange={() => setPaymentMethod("RAZORPAY")}
                  className="mt-0.5"
                />
                <div className="text-xs">
                  <p className="font-semibold text-mira-ink-primary">
                    Razorpay Prepaid (UPI, Google Pay, PhonePe, Cards, Netbanking)
                  </p>
                  <p className="text-mira-ink-secondary mt-0.5">
                    Zero extra fee. Priority dispatch from MIRA New Delhi facility.
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-3 border border-mira-border p-4 cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  disabled={quote ? !quote.codEligible : false}
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-0.5"
                />
                <div className="text-xs">
                  <p className="font-semibold text-mira-ink-primary">
                    Cash on Delivery (COD) (+₹49 handling fee)
                  </p>
                  <p className="text-mira-ink-secondary mt-0.5">
                    {quote && !quote.codEligible
                      ? `Unavailable for this PIN code or orders above ${formatPaiseToINR(quote.codMaxOrderPaise)}.`
                      : "Available up to ₹3,500 on serviceable Indian PIN codes."}
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Right: Server-Authoritative Order & GST Summary */}
          <div className="lg:col-span-5">
            <div className="border border-mira-border bg-white p-6 space-y-4 sticky top-24">
              <h2 className="text-xs uppercase tracking-[0.14em] font-semibold border-b border-mira-border pb-3">
                Order Summary ({cart?.itemCount} Items)
              </h2>

              <div className="space-y-3 max-h-60 overflow-y-auto divide-y divide-mira-border">
                {items.map((item) => (
                  <div key={item.id} className="pt-2 flex justify-between gap-3 text-xs">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-mira-ink-secondary">
                        {item.colour} / {item.sizeLabel} × {item.quantity}
                      </p>
                    </div>
                    <span className="tabular-nums font-medium">
                      {formatPaiseToINR(item.lineTotalPaise)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-mira-border pt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-mira-ink-secondary">Subtotal (incl. GST)</span>
                  <span className="tabular-nums">
                    {formatPaiseToINR(quote?.subtotalPaise ?? cart?.subtotalPaise ?? 0)}
                  </span>
                </div>
                {(quote?.discountPaise ?? cart?.discountPaise ?? 0) > 0 && (
                  <div className="flex justify-between text-mira-success">
                    <span>Discount</span>
                    <span className="tabular-nums">
                      -{formatPaiseToINR(quote?.discountPaise ?? cart?.discountPaise ?? 0)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-mira-ink-secondary">Shipping &amp; Handling</span>
                  <span className="tabular-nums">
                    {(quote?.shippingChargePaise ?? cart?.estimatedShippingPaise ?? 0) === 0
                      ? "Free"
                      : formatPaiseToINR(
                          quote?.shippingChargePaise ?? cart?.estimatedShippingPaise ?? 0
                        )}
                  </span>
                </div>

                {quote?.taxBreakdown && (
                  <div className="bg-mira-canvas border border-mira-border p-3 space-y-1 text-[11px] text-mira-ink-secondary">
                    <p className="font-semibold text-mira-ink-primary">
                      GST Breakdown ({quote.taxBreakdown.taxRegime})
                    </p>
                    <div className="flex justify-between">
                      <span>Taxable Value</span>
                      <span className="tabular-nums">
                        {formatPaiseToINR(quote.taxBreakdown.taxableValuePaise, true)}
                      </span>
                    </div>
                    {quote.taxBreakdown.taxRegime === "INTRA_STATE" ? (
                      <>
                        <div className="flex justify-between">
                          <span>CGST</span>
                          <span className="tabular-nums">
                            {formatPaiseToINR(quote.taxBreakdown.cgstPaise, true)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>SGST</span>
                          <span className="tabular-nums">
                            {formatPaiseToINR(quote.taxBreakdown.sgstPaise, true)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between">
                        <span>IGST</span>
                        <span className="tabular-nums">
                          {formatPaiseToINR(quote.taxBreakdown.igstPaise, true)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-between border-t border-mira-border pt-3 text-base font-semibold">
                  <span>Total Payable</span>
                  <span className="tabular-nums">
                    {formatPaiseToINR(quote?.grandTotalPaise ?? cart?.estimatedTotalPaise ?? 0)}
                  </span>
                </div>
              </div>

              {submitError && (
                <div className="border border-red-200 bg-red-50 p-3 text-xs text-mira-danger">
                  {submitError}
                </div>
              )}

              <Button type="submit" disabled={submitting} className="w-full h-12">
                {submitting
                  ? "Processing..."
                  : paymentMethod === "COD"
                  ? "Confirm COD Order"
                  : `Complete & Pay ${formatPaiseToINR(
                      quote?.grandTotalPaise ?? cart?.estimatedTotalPaise ?? 0
                    )}`}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-mira-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5" /> Atomic SKU Stock Reservation &amp; GST Invoice
              </p>
            </div>
          </div>
        </form>
      )}

      {/* Interactive Razorpay Test Sandbox Checkout Modal */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" />
          <div className="relative z-10 w-full max-w-md border border-mira-border bg-white shadow-2xl overflow-hidden">
            <div className="bg-mira-ink-primary text-mira-canvas px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-mira-canvas/75">
                  Razorpay Test Mode
                </p>
                <p className="font-serif text-xl">M I R A · {formatPaiseToINR(sandboxModal.amountPaise)}</p>
                <p className="text-[11px] text-mira-canvas/75">
                  Order {sandboxModal.orderNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSandboxModal(null)}
                className="text-mira-canvas/80 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs uppercase tracking-widest font-semibold text-mira-ink-secondary">
                Select Payment Option
              </p>

              <div className="space-y-2">
                {[
                  { key: "UPI" as const, label: "UPI (Google Pay, PhonePe, Paytm)", icon: Smartphone },
                  { key: "CARD" as const, label: "Credit / Debit Card (Visa, Mastercard, RuPay)", icon: CreditCard },
                  { key: "NETBANKING" as const, label: "Netbanking (HDFC, ICICI, SBI, Axis)", icon: Building2 },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSandboxChannel(opt.key)}
                      className={`w-full flex items-center gap-3 border p-3 text-left text-xs ${
                        sandboxChannel === opt.key
                          ? "border-mira-ink-primary bg-mira-canvas font-medium"
                          : "border-mira-border hover:border-mira-ink-muted"
                      }`}
                    >
                      <Icon className="h-4 w-4 text-mira-bronze shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <Button
                type="button"
                onClick={completeSandboxRazorpay}
                disabled={sandboxProcessing}
                className="w-full h-11"
              >
                {sandboxProcessing
                  ? "Verifying Payment Signature..."
                  : `Authorize ${sandboxChannel} Payment (${formatPaiseToINR(sandboxModal.amountPaise)})`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
