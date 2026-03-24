export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const HF_API_KEY = process.env.HF_API_KEY;
  if (!HF_API_KEY) {
    return res.status(500).json({ error: "Server API key not configured." });
  }

  const { endpoint, body, isImageRequest } = req.body;

  if (!endpoint) {
    return res.status(400).json({ error: "Missing endpoint." });
  }

  try {
    const hfRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${HF_API_KEY}`,
        "Content-Type": isImageRequest ? "application/json" : "application/json",
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });

    if (!hfRes.ok) {
      const errText = await hfRes.text();
      return res.status(hfRes.status).json({ error: errText });
    }

    if (isImageRequest) {
      // Return image as base64
      const arrayBuffer = await hfRes.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      const contentType = hfRes.headers.get("content-type") || "image/jpeg";
      return res.status(200).json({ image: `data:${contentType};base64,${base64}` });
    } else {
      const data = await hfRes.json();
      return res.status(200).json(data);
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
