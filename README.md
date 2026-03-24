# Buzz Lens

Buzz Lens is a lightweight e-commerce utility that:

1. Accepts one product photo.
2. Analyzes product details.
3. Generates:
   - a product title,
   - a short SEO-friendly description,
   - 3 additional images of the same product style:
     - professional studio shot,
     - model try-on,
     - lifestyle use-case image.

## Run locally

Because this is a static site, you can open `index.html` directly, or run a simple local server:

```bash
python -m http.server 8080
```

Then visit <http://localhost:8080>.

## Hugging Face setup

- Paste your Hugging Face API key in the app.
- Current model defaults in `app.js`:
  - Vision captioning: `Salesforce/blip-image-captioning-large`
  - Multimodal copy generation: `Qwen/Qwen2.5-72B-Instruct`
  - Image generation: `black-forest-labs/FLUX.1-dev`

If any model is unavailable for your account tier, replace it in `app.js`.

## Important note for e-commerce accuracy

Buzz Lens uses strict prompts to preserve product details (color/design/shape/material), but generative models can still drift. Always manually review outputs before listing products.
