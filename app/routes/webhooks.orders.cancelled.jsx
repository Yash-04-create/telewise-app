import twilio from "twilio"
import { authenticate } from "../shopify.server";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export async function action({ request }) {
  const { payload, topic, shop } =
    await authenticate.webhook(request);

  console.log("HMAC VERIFIED");
  console.log(`Received ${topic} from ${shop}`);

  console.log("ORDER CANCELLED RECEIVED");
  const customerName = payload.customer?.first_name || "Customer";
  const orderNumber = payload.order_number;

  const customerPhone =
    payload?.phone ||
    payload?.billing_address?.phone ||
    process.env.TWILIO_WHATSAPP_NUMBER;

    console.log(customerPhone);

  if (!customerPhone) {
    console.log("No phone number found, skipping WhatsApp message");
    return new Response("No phone", { status: 200 });
  }

  const message = `Hello ${customerName}, your order #${orderNumber} has been cancelled.`;

 try {
  const result = await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_NUMBER,
    to: `whatsapp:${customerPhone.replace(/[^\d]/g, "")}`,
    body: message,
  });

  console.log("WhatsApp sent successfully for cancelling the order");
  console.log(result.sid);

} catch (err) {
  console.error("Twilio Error:", err);
} 
  return new Response("OK");
}