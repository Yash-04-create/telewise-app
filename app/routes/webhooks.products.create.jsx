import { authenticate } from "../shopify.server";

export async function action({ request }) {
  const { payload, topic, shop } =
    await authenticate.webhook(request);

  console.log("HMAC VERIFIED");
  console.log(`Received ${topic} from ${shop}`);

  console.log("PRODUCT CREATED");
  console.log(payload);

  await fetch("https://webhook.site/87dbf1fc-da75-4e9a-ab7e-0c45c8f4f3ba", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return new Response("OK", { status: 200 });
}