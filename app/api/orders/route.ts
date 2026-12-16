import { NextResponse, after } from "next/server";
import { emailConfigured } from "@/lib/email";
import { sendOrderEmails } from "@/lib/order-emails";
import { SCREENSHOT_MAX_BYTES, normalizeMobile, validateCheckout, type CheckoutInput } from "@/lib/checkout";
import { OrdersNotConfiguredError, placeOrder, sniffImage } from "@/lib/orders";
import { OTHER_CITY } from "@/data/shipping";

// POST /api/orders (multipart form): checkout fields, items (JSON), optional screenshot.
export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const str = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const input: CheckoutInput = {
    name: str("name"),
    mobile: str("mobile"),
    email: str("email"),
    city: str("city"),
    otherCity: str("otherCity"),
    address: str("address"),
    landmark: str("landmark"),
    payment: str("payment") as CheckoutInput["payment"],
    transferVia: str("transferVia") as CheckoutInput["transferVia"],
  };

  const file = form.get("screenshot");
  const upload = file instanceof File && file.size > 0 ? file : null;
  if (upload && upload.size > SCREENSHOT_MAX_BYTES) {
    return NextResponse.json({ fieldErrors: { screenshot: "Screenshot must be under 5 MB" } }, { status: 400 });
  }

  // Only keep a screenshot for transfer payments
  const screenshotMeta = input.payment === "transfer" && upload ? { size: upload.size, type: upload.type } : null;
  const fieldErrors = validateCheckout(input, screenshotMeta);
  if (Object.keys(fieldErrors).length) {
    return NextResponse.json({ fieldErrors }, { status: 400 });
  }

  let screenshot: Parameters<typeof placeOrder>[2] = null;
  if (input.payment === "transfer" && upload) {
    const data = Buffer.from(await upload.arrayBuffer());
    const ext = sniffImage(data);
    if (!ext) {
      return NextResponse.json({ fieldErrors: { screenshot: "That file isn't a JPG, PNG or WebP image" } }, { status: 400 });
    }
    screenshot = { data, ext };
  }

  let items: unknown;
  try {
    items = JSON.parse(str("items"));
  } catch {
    items = null;
  }

  try {
    const result = await placeOrder(input, items, screenshot);
    if (!result.ok) {
      return NextResponse.json({ cartErrors: result.cartErrors }, { status: 409 });
    }
    const order = result.order;
    const city = input.city === OTHER_CITY ? input.otherCity.trim() : input.city;

    // Confirmation emails go out after the response, so the customer isn't kept waiting
    after(() =>
      sendOrderEmails({
        id: order.id,
        orderNumber: order.orderNumber,
        customer: {
          name: input.name.trim(),
          mobile: normalizeMobile(input.mobile) ?? input.mobile,
          email: input.email.trim().toLowerCase(),
        },
        city,
        address: input.address.trim(),
        landmark: input.landmark.trim(),
        payment: input.payment,
        transferVia: input.transferVia,
        lines: order.lines,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
      }),
    );
    // Send back only what the thank-you page shows (no address or phone).
    return NextResponse.json({
      orderNumber: order.orderNumber,
      firstName: input.name.trim().split(/\s+/)[0],
      payment: input.payment,
      via: input.payment === "transfer" ? input.transferVia : undefined,
      city,
      emailed: emailConfigured(),
      lines: order.lines,
      subtotal: order.subtotal,
      shipping: order.shipping,
      total: order.total,
    });
  } catch (err) {
    if (err instanceof OrdersNotConfiguredError) {
      console.error("Orders can't be saved: add your Supabase keys to .env.local (see docs/SUPABASE_SETUP.md)");
      return NextResponse.json(
        { error: "Online ordering isn't available right now. Please order on WhatsApp or try again later." },
        { status: 503 },
      );
    }
    console.error("Order save failed", err);
    return NextResponse.json({ error: "We couldn't place your order. Please try again." }, { status: 500 });
  }
}
