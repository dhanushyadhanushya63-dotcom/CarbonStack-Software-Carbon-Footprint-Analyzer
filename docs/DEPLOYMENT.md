# CarbonStack Deployment Guide

## Option 1: GitHub Pages (Frontend Static Hosting)
1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, select **Deploy from a branch** → branch `main` → folder `/ (root)`.
3. Save and open the published URL (root `index.html` redirects to `frontend/index.html`).

## Option 2: Netlify Drop / Git Deploy
- Connect this repository in Netlify.
- **Publish directory:** `frontend`
- **Build command:** *(leave empty — pure static HTML/CSS/JS)*

## Option 3: Connecting Future Java Spring Boot Backend
1. Deploy Spring Boot API (`http://localhost:8080/api/v1` locally or your HTTPS domain in production).
2. Enable CORS for your frontend origin in Spring Security.
3. Configure MySQL credentials & SMTP mail credentials strictly via environment variables (never in `frontend/js/`).
4. Set `BASE_URL` and flip `USE_BACKEND: true` in `frontend/js/api.js`.
