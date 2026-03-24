const productImageInput = document.getElementById("productImage");
const productContextInput = document.getElementById("productContext");
const runBtn = document.getElementById("runBtn");
const titleOut = document.getElementById("titleOut");
const seoOut = document.getElementById("seoOut");
const statusOut = document.getElementById("status");
const imgStudio = document.getElementById("imgStudio");
const imgModel = document.getElementById("imgModel");
const imgLifestyle = document.getElementById("imgLifestyle");

const VISION_MODEL = "Salesforce/blip-image-captioning-large";
const CHAT_MODEL = "Qwen/Qwen2.5-72B-Instruct";
const IMAGE_MODEL = "black-forest-labs/FLUX.1-schnell"; // free tier

function setStatus(message) {
  statusOut.textContent = `${new Date().toLocaleTimeString()} - ${message}`;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function callProxy({ endpoint, body, isImageRequest = false }) {
  const res = await fetch("/api/proxy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint, body, isImageRequest }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Proxy error ${res.status}`);
  return data;
}

async function callCaptionModel(imageFile) {
  const dataUrl = await fileToDataUrl(imageFile);
  const base64 = dataUrl.split(",")[1];
  const data = await callProxy({
    endpoint: `https://api-inference.huggingface.co/models/${VISION_MODEL}`,
    body: { inputs: base64 },
  });
  return data?.[0]?.generated_text || "";
}

async function callChatModel(imageDataUrl, caption, extraContext) {
  const prompt = [
    "You are an ecommerce copywriter and product detail auditor.",
    "Rules:",
    "1) Keep exact product details from the image and context. Do NOT alter color, design, pattern, shape, or key attributes.",
    "2) Create one concise product title (max 12 words).",
    "3) Create one SEO description (40-70 words) that is accurate and conversion-focused.",
    "4) Return strict JSON only in this schema:",
    '{"title":"...","seo_description":"...","locked_product_details":"..."}',
    "Use the image, caption, and notes below.",
    `Caption: ${caption || "N/A"}`,
    `Notes: ${extraContext || "N/A"}`,
  ].join("\n");

  const data = await callProxy({
    endpoint: "https://router.huggingface.co/v1/chat/completions",
    body: {
      model: CHAT_MODEL,
      messages: [{ role: "user", content: [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ]}],
      temperature: 0.2,
      response_format: { type: "json_object" },
    },
  });

  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error("Chat model returned empty content.");
  return JSON.parse(content);
}

function buildImagePrompts(lockedDetails) {
  const constraints = `Exact preservation constraints: ${lockedDetails}. Maintain identical product color, design, shape, texture, and material. No modifications.`;
  return {
    studio: `Commercial product photography on clean white background, studio lighting, ultra sharp, centered product. ${constraints}`,
    modelTryOn: `Fashion model try-on shot in professional setting featuring the same exact product. ${constraints}`,
    lifestyle: `Lifestyle use case scene with natural environment where the same exact product is being used. ${constraints}`,
  };
}

async function generateImage(prompt) {
  const data = await callProxy({
    endpoint: `https://api-inference.huggingface.co/models/${IMAGE_MODEL}`,
    body: { inputs: prompt, parameters: { guidance_scale: 6.5, num_inference_steps: 28, width: 1024, height: 1024 } },
    isImageRequest: true,
  });
  if (!data.image) throw new Error("No image returned from model.");
  return data.image;
}

runBtn.addEventListener("click", async () => {
  const imageFile = productImageInput.files?.[0];
  const extraContext = productContextInput.value.trim();

  if (!imageFile) { setStatus("Please upload a product image."); return; }

  runBtn.disabled = true;
  try {
    setStatus("Reading uploaded image...");
    const imageDataUrl = await fileToDataUrl(imageFile);

    setStatus("Analyzing product details...");
    const caption = await callCaptionModel(imageFile);

    setStatus("Generating title and SEO copy...");
    const copy = await callChatModel(imageDataUrl, caption, extraContext);

    titleOut.textContent = copy.title || "No title generated.";
    seoOut.textContent = copy.seo_description || "No description generated.";

    const lockedDetails = copy.locked_product_details || `${caption}. ${extraContext}`;
    const prompts = buildImagePrompts(lockedDetails);

    setStatus("Generating professional studio image...");
    imgStudio.src = await generateImage(prompts.studio);

    setStatus("Generating model try-on image...");
    imgModel.src = await generateImage(prompts.modelTryOn);

    setStatus("Generating lifestyle image...");
    imgLifestyle.src = await generateImage(prompts.lifestyle);

    setStatus("Done. Review generated assets before publishing.");
  } catch (error) {
    console.error(error);
    setStatus(`Failed: ${error.message}`);
  } finally {
    runBtn.disabled = false;
  }
});
