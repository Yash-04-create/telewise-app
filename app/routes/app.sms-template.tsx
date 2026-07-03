import { useState, useMemo } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { useLoaderData, Form } from "react-router";
import prisma from "../db.server";
import { authenticate } from "../shopify.server";

const FONT_LINK_ID = "sms-template-fonts";
if (typeof document !== "undefined" && !document.getElementById(FONT_LINK_ID)) {
  const link = document.createElement("link");
  link.id = FONT_LINK_ID;
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap";
  document.head.appendChild(link);
}

const TEMPLATES = [
  {
    title: "Order confirmation",
    blurb: "Simple, fast confirmation",
    text: "Hi {{customer_name}}, your order {{order_number}} for {{currency}} {{total_price}} has been placed!",
  },
  {
    title: "Order with product",
    blurb: "Includes item detail",
    text: "Dear {{customer_name}}, your order {{order_number}} for {{product_name}} (Qty {{quantity}}) worth {{currency}} {{total_price}} is confirmed!",
  },
  {
    title: "Friendly confirmation",
    blurb: "Warmer, casual tone",
    text: "Thank you {{customer_name}}! Order {{order_number}} worth {{currency}} {{total_price}} is confirmed and will be delivered soon.",
  },
];

const VARIABLES = [
  "{{customer_name}}",
  "{{order_number}}",
  "{{total_price}}",
  "{{currency}}",
  "{{email}}",
  "{{shipping_address}}",
  "{{product_name}}",
  "{{quantity}}",
];

const SAMPLE_DATA = {
  "{{customer_name}}": "Yash",
  "{{order_number}}": "1003",
  "{{currency}}": "USD",
  "{{total_price}}": "749.95",
  "{{product_name}}": "iPhone 16",
  "{{quantity}}": "2",
  "{{email}}": "yash@gmail.com",
  "{{shipping_address}}": "New Delhi",
};

function renderPreview(text) {
  let result = text;
  for (const [token, value] of Object.entries(SAMPLE_DATA)) {
    result = result.split(token).join(value);
  }
  return result;
}

function segmentInfo(charCount) {
  if (charCount === 0) return { segments: 0, limit: 160 };
  if (charCount <= 160) return { segments: 1, limit: 160 };
  const segments = Math.ceil(charCount / 153);
  return { segments, limit: segments * 153 };
}

const colors = {
  bg: "#0F1411",
  surface: "#161D18",
  surfaceRaised: "#1B2420",
  border: "#283129",
  borderStrong: "#36433A",
  text: "#ECEAE2",
  textMuted: "#8B9A8F",
  accent: "#5FE3A1",
  accentDim: "#1F3D2C",
  amber: "#E8A23D",
  bubbleGreen: "#1E5A3F",
};

export async function action({ request }: ActionFunctionArgs) {
  console.log("=====ACTION CALLED=====");
  const { session } = await authenticate.admin(request);

  const formData = await request.formData();

  const name = formData.get("name") as string;
  const template = formData.get("template") as string;

  await prisma.smsTemplate.upsert({
    where: {
      shop_name: {
        shop: session.shop,
        name,
      },
    },
    update: {
      template,
    },
    create: {
      shop: session.shop,
      name,
      template,
    },
  });

  return { success: true };
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  const templates = await prisma.smsTemplate.findMany({
    where: {
      shop: session.shop,
    },
    orderBy: {
      name: "asc",
    },
  });

  return { templates };
}

export default function SmsTemplatePage() {
  const { templates } = useLoaderData<typeof loader>();
  const [template, setTemplate] = useState(TEMPLATES[0].text);
  const [activeTitle, setActiveTitle] = useState(TEMPLATES[0].title);
  const [saved, setSaved] = useState(false);

  const preview = useMemo(() => renderPreview(template), [template]);
  const charCount = preview.length;
  const { segments, limit } = segmentInfo(charCount);

  const insertVariable = (v) => {
    setActiveTitle(null);
    setTemplate((t) => (t.endsWith(" ") || t.length === 0 ? t + v : t + " " + v));
  };

  const handleSave = () => {
    setSaved(true);
    window.clearTimeout(handleSave._t);
    handleSave._t = window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div
      style={{
        fontFamily: "'Inter', sans-serif",
        background: colors.bg,
        color: colors.text,
        minHeight: "100vh",
        padding: "48px 32px",
      }}
    >
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 40 }}>
          <p
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 12,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: colors.accent,
              margin: "0 0 10px",
            }}
          >
            Telewise &middot; order notifications
          </p>
          <h1
            style={{
              fontFamily: "'Fraunces', serif",
              fontWeight: 600,
              fontSize: 38,
              margin: "0 0 8px",
              letterSpacing: "-0.01em",
            }}
          >
            SMS template composer
          </h1>
          <p style={{ color: colors.textMuted, fontSize: 15, margin: 0, maxWidth: 560 }}>
            Write the message your customers see the moment an order comes in. Pick a
            starting point, drop in order variables, and check the segment count before
            you save.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.15fr 0.85fr",
            gap: 32,
            alignItems: "start",
          }}
        >
          {/* LEFT COLUMN */}
          <Form method='post'>
            <SectionLabel>Start from a template</SectionLabel>
            <div style={{ display: "grid", gap: 10, marginBottom: 28 }}>
              {TEMPLATES.map((item) => {
                const isActive = activeTitle === item.title;
                return (
                  <div
                    key={item.title}
                    onClick={() => {
                      setTemplate(item.text);
                      setActiveTitle(item.title);
                    }}
                    style={{
                      border: `1px solid ${isActive ? colors.accent : colors.border}`,
                      background: isActive ? colors.accentDim : colors.surface,
                      borderRadius: 10,
                      padding: "14px 16px",
                      cursor: "pointer",
                      transition: "border-color 120ms ease, background 120ms ease",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        marginBottom: 6,
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 14.5 }}>{item.title}</span>
                      <span
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 11,
                          color: isActive ? colors.accent : colors.textMuted,
                        }}
                      >
                        {item.blurb}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 13.5,
                        lineHeight: 1.5,
                        color: colors.textMuted,
                      }}
                    >
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>

            <SectionLabel>Message body</SectionLabel>
            <textarea
              rows={6}
              value={template}
              onChange={(e) => {
                setTemplate(e.target.value);
                setActiveTitle(null);
              }}
              style={{
                width: "100%",
                background: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: 10,
                color: colors.text,
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 13.5,
                lineHeight: 1.6,
                padding: 14,
                resize: "vertical",
                boxSizing: "border-box",
                outline: "none",
              }}
              onFocus={(e) => (e.target.style.borderColor = colors.accent)}
              onBlur={(e) => (e.target.style.borderColor = colors.border)}
            />

            <div style={{ marginTop: 24 }}>
              <SectionLabel>Insert a variable</SectionLabel>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {VARIABLES.map((v) => (
                  <button
                    key={v}
                    onClick={() => insertVariable(v)}
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 12.5,
                      background: "transparent",
                      color: colors.accent,
                      border: `1px solid ${colors.borderStrong}`,
                      borderRadius: 7,
                      padding: "7px 11px",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = colors.accent;
                      e.currentTarget.style.background = colors.accentDim;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = colors.borderStrong;
                      e.currentTarget.style.background = "transparent";
                    }}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
                <input
                  type="hidden"
                  name="name"
                  value={activeTitle || "Custom Template"}
                />

                <input
                  type="hidden"
                  name="template"
                  value={template}
                />
            <button
              type="submit"
              onClick={handleSave}
              style={{
                marginTop: 28,
                background: colors.accent,
                color: "#0B1410",
                border: "none",
                borderRadius: 8,
                padding: "12px 22px",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "'Inter', sans-serif",
              }}
            >
              {saved ? "Template saved" : "Save template"}
            </button>
          </Form>

          {/* RIGHT COLUMN â€” phone preview */}
          <div style={{ position: "sticky", top: 32 }}>
            <SectionLabel>Live preview</SectionLabel>
            <div
              style={{
                background: colors.surfaceRaised,
                border: `1px solid ${colors.border}`,
                borderRadius: 18,
                padding: "20px 18px 18px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  paddingBottom: 14,
                  marginBottom: 14,
                  borderBottom: `1px solid ${colors.border}`,
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: colors.accentDim,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: colors.accent,
                    fontFamily: "'Fraunces', serif",
                    fontWeight: 600,
                    fontSize: 14,
                  }}
                >
                  T
                </div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>Telewise Store</div>
                  <div style={{ fontSize: 11.5, color: colors.textMuted }}>SMS &middot; just now</div>
                </div>
              </div>

              <div
                style={{
                  background: colors.bubbleGreen,
                  color: "#EAFBF0",
                  borderRadius: "14px 14px 14px 3px",
                  padding: "12px 14px",
                  fontSize: 14,
                  lineHeight: 1.55,
                  minHeight: 24,
                  wordBreak: "break-word",
                }}
              >
                {preview || (
                  <span style={{ color: "#7FB99A" }}>Your message preview appears here</span>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: `1px solid ${colors.border}`,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11.5,
                  color: colors.textMuted,
                }}
              >
                <span>
                  {charCount} char{charCount === 1 ? "" : "s"}
                </span>
                <span style={{ color: segments > 1 ? colors.amber : colors.textMuted }}>
                  {segments} segment{segments === 1 ? "" : "s"} &middot; {limit} limit
                </span>
              </div>
            </div>

            <p style={{ fontSize: 12.5, color: colors.textMuted, marginTop: 12, lineHeight: 1.6 }}>
              Sample order data (Yash, #1003, iPhone 16) fills the variables above so you
              can see exactly what ships in the webhook payload.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <p
      style={{
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11.5,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: colors.textMuted,
        margin: "0 0 12px",
      }}
    >
      {children}
    </p>
  );
}
