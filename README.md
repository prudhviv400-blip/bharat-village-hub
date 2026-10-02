# Rural Roots Connect

Build "Rural Roots", a mobile-first web app that helps Indian villagers and farmers.

DESIGN (minimalist): clean white background, near-black text, one green accent color, generous whitespace, one simple sans-serif font (Inter), large readable text (16px+ body), thin line icons, no heavy borders or gradients, big tap targets. On phones use a bottom tab bar (Home, Agriculture, Market, Chatbot, Profile). Home shows a short greeting, a small weather/climate alert strip, and simple cards linking to Health, Education, Schemes, Add Product and My Products.

FEATURES:

1. Auth: sign up / login (email + password), Profile page (name, village, district, state, preferred language).
2. Agriculture: user enters or detects location and season; show suggested crops to grow with short reasons (soil/season/water needs). Include a weather and climate alert section using a free weather API (Open-Meteo).
3. Health: list of nearby hospitals and health centres based on location, with call and map-directions links.
4. Education: nearby schools and colleges, same simple list style with map links.
5. Schemes: searchable, filterable list of Indian government schemes (agriculture, health, education, housing, women, etc.) with a simple eligibility check (state, occupation, land holding, category) and how-to-apply steps. Seed it with a solid starter dataset of well-known central schemes (e.g. PM-KISAN, Ayushman Bharat, PMAY, PM Fasal Bima Yojana, Kisan Credit Card, Soil Health Card, e-NAM).
6. Market: browse farmer products with search and category filter; Add Product (name, category, price, quantity, photo, contact/village); My Products (edit, delete, mark sold). Requires login to add products.
7. Chatbot: plain chat screen that answers in whatever Indian language the user writes in (Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Urdu, etc.), focused on farming, health, education, schemes and market help. Add voice input via the browser speech recognition where supported. Call the AI from a secure backend function, never from the browser, keep the model name in one config so it is easy to change, and store the API key as a secret.

BACKEND: enable Lovable Cloud for auth, database (profiles, products, schemes) with row-level security so users can only edit their own products and profile.

Build order: design system and navigation first, then auth and Market, then Agriculture, Schemes, Health and Education, then the Chatbot. Keep code clean and simple.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://bharat-village-hub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6a37a8b9-2384-416e-bf80-d74c4d1f1ee6).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Chatbot model

The chat page sends text messages to the app's server route (`/api/chat`). For local text-chat development with Ollama, add `CHAT_PROVIDER=ollama` and the Ollama settings from `.env.example` to your existing `.env` file, then start Ollama. This local mode is disabled in production.

For a hosted deployment, set `CHAT_PROVIDER=gemini` and `GEMINI_API_KEY` as server-side environment variables in the deployment dashboard. Never expose the key with a `VITE_` prefix or commit it to Git. The `/api/live-token` route issues short-lived, single-use tokens for Gemini Live so browsers can connect directly for real-time voice chat without exposing the permanent API key. Free-tier usage has quotas, and Google may use free-tier content to improve its products; see the Gemini API pricing and terms before sharing sensitive information.
