const crypto = require("crypto");

const PIXEL_ID = process.env.META_PIXEL_ID || "927969766396467";
const GRAPH_API_VERSION = "v21.0";

function sha256(value) {
  if (!value) return undefined;
  return crypto.createHash("sha256").update(value).digest("hex");
}

function normalizeText(value) {
  if (!value) return "";
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function normalizePhone(value) {
  if (!value) return "";
  return String(value).replace(/\D/g, "");
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const accessToken = process.env.META_CAPI_TOKEN;
  if (!accessToken) {
    return res.status(500).json({
      error: "META_CAPI_TOKEN is not configured in Vercel Environment Variables"
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const eventName = body.event_name;

    if (!["CompleteRegistration", "ViewContent"].includes(eventName)) {
      return res.status(400).json({ error: "Unsupported event_name" });
    }

    const forwardedFor = req.headers["x-forwarded-for"];
    const clientIp = Array.isArray(forwardedFor)
      ? forwardedFor[0]
      : (forwardedFor ? forwardedFor.split(",")[0].trim() : req.socket?.remoteAddress);
    const clientUserAgent = req.headers["user-agent"] || body.client_user_agent || "";

    // Build user_data according to Meta CAPI spec
    const userData = {
      client_user_agent: clientUserAgent
    };
    if (clientIp) userData.client_ip_address = clientIp;
    if (body.fbp) userData.fbp = body.fbp;
    if (body.fbc) userData.fbc = body.fbc;

    if (eventName === "CompleteRegistration") {
      const phone = normalizePhone(body.phone);
      if (phone) userData.ph = [sha256(phone)];

      const fullName = String(body.full_name || "").trim();
      if (fullName) {
        const parts = fullName.split(/\s+/);
        const firstName = normalizeText(parts[0]);
        const lastName = normalizeText(parts.length > 1 ? parts.slice(1).join("") : parts[0]);
        if (firstName) userData.fn = [sha256(firstName)];
        if (lastName) userData.ln = [sha256(lastName)];
      }

      const city = normalizeText(body.city);
      if (city) userData.ct = [sha256(city)];

      const country = normalizeText(body.country || "uz");
      if (country) userData.country = [sha256(country)];
    }

    const eventPayload = {
      event_name: eventName,
      event_time: Math.floor(Date.now() / 1000),
      action_source: "website",
      event_source_url: body.event_source_url || req.headers.referer || "",
      event_id: body.event_id,
      user_data: userData
    };

    if (eventName === "CompleteRegistration") {
      eventPayload.data_processing_options = [];
      eventPayload.data_processing_options_country = 0;
      eventPayload.data_processing_options_state = 0;
      if (body.custom_data && typeof body.custom_data === "object") {
        eventPayload.custom_data = body.custom_data;
      }
    } else if (body.custom_data && typeof body.custom_data === "object") {
      eventPayload.custom_data = body.custom_data;
    }

    const graphBody = { data: [eventPayload] };
    if (process.env.META_TEST_EVENT_CODE) {
      graphBody.test_event_code = process.env.META_TEST_EVENT_CODE;
    }

    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${PIXEL_ID}/events?access_token=${encodeURIComponent(accessToken)}`;
    const fbRes = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(graphBody)
    });
    const fbJson = await fbRes.json();

    if (!fbRes.ok) {
      return res.status(fbRes.status).json({ status: "error", meta: fbJson });
    }

    return res.status(200).json({ status: "ok", events_received: fbJson.events_received || 1 });
  } catch (err) {
    return res.status(500).json({ status: "error", message: String(err) });
  }
};
