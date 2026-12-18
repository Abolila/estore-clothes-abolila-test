# AI Media Prompts — ABOLILA STORE

Used by the `ai-media` service. `[PRODUCT]` / `[SHOE]` is replaced by the product's English name + color + material.
Every generation starts from the real product photo (image-to-image / reference image) so the garment stays accurate.
All outputs go to an **approval queue** in admin — nothing is published automatically.

## Image styles
| Style | Use | Ratio | Prompt |
|---|---|---|---|
| استوديو أبيض | صور المتجر الأساسية — خلفية موحّدة لكل المنتجات | 4:5 | `Product cutout of [PRODUCT] on seamless white studio background, softbox lighting, subtle floor shadow, e-commerce catalog photo, 4:5` |
| مانيكان مخفي | يُظهر قصّة القطعة وشكلها على الجسم بدون موديل | 4:5 | `Ghost mannequin shot of [PRODUCT], front view, invisible mannequin, natural fabric folds, pure white background, high detail` |
| أزقة الحجر القديم | بانرات ومنشورات بطابع محلي دافئ | 16:9 | `Model wearing [PRODUCT] walking past warm limestone arches in an old city alley, golden hour, editorial fashion photo, 35mm, shallow depth of field` |
| فلات لاي | منشورات إنستغرام وتشكيلات "أطقم كاملة" | 1:1 | `Flat lay of [PRODUCT] neatly folded with matching accessories on light linen, top-down view, soft daylight, minimal styling, 1:1` |
| حذاء على قاعدة حجرية | صفحة الأحذية والإعلانات | 1:1 | `[SHOE] on a rough stone pedestal, dramatic side light, dark gray seamless background, product hero shot, crisp details, 1:1` |
| أطفال في الحديقة | قسم الأولادي وحملات العودة للمدارس | 4:5 | `Child wearing [PRODUCT] playing in a sunny park, candid motion, bright natural light, cheerful lifestyle photo, 4:5` |

## Videos
| Video | Input | Output | Prompt |
|---|---|---|---|
| Hero banner | 3–6 product photos | 16:9, 8 s loop, no audio, MP4+WebM, poster image | `Slow cinematic dolly around a clothing rack with neatly hung shirts and dresses, soft studio light, monochrome set, seamless loop, 8 seconds, 16:9` |
| 360° spin | 3–5 photos of one product | 9:16, 6 s | `Smooth 360-degree turntable rotation of [PRODUCT] on white background, studio light, seamless loop` |
| Before / after | original + enhanced image | 9:16, 6 s | wipe transition built in code (no AI model needed) |
| Weekly collection | latest 'new arrivals' | 9:16, 12–15 s | built in code from product images + text, optional AI motion per shot |
| Shoe step | shoe photo | 9:16, 6 s | `[SHOE] taking a slow step on stone pavement, low angle, shallow depth of field, natural light` |

## Rules
- Never change the garment's color, logo, print or cut; reject outputs that do (admin review).
- No real people's faces from the web; AI models only, clearly generic.
- Store prompt, model, seed and source image with every output (audit + regenerate).
- Provider is swappable behind one adapter (image: e.g. Imagen / GPT-Image / Flux; video: e.g. Veo / Runway / Kling). API keys in `.env`; monthly budget cap in settings.
