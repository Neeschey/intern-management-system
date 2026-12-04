# Deploy checklist (about 20 minutes)

Repo and config are ready (render.yaml, client/vercel.json, README "Deploy" section). Do these in order:

- [ ] **1. MongoDB Atlas** (free): sign up at mongodb.com/atlas, create a free **M0** cluster, make a database user. Network Access: allow `0.0.0.0/0` (Render's IPs change). Copy the connection string and add the database name: `…mongodb.net/intern-ms`.
- [ ] **2. Render** (API, free): sign up with GitHub, *New → Blueprint*, pick `intern-management-system`. Paste the Atlas string into `MONGO_URI`, leave `CLIENT_URL` blank. Copy the service address (like `https://intern-ms-api.onrender.com`).
- [ ] **3. Vercel** (website, free): sign up with GitHub, import the repo, **Root Directory = `client`**, add env var `VITE_API_URL` = Render address + `/api`. Copy the Vercel address.
- [ ] **4. Render again**: set `CLIENT_URL` to the Vercel address (no trailing slash), let it redeploy.
- [ ] **5. Tell Claude** the Vercel and Render addresses. Do NOT paste the Atlas string (it has your database password). Claude will give you a command to fill the database yourself, then test the live site.

Before recording the demo: open the live site once, because the free Render service sleeps and the first request takes ~30 seconds.

Still to submit after deploy: GitHub repo link (make it public: `gh repo edit Neeschey/intern-management-system --visibility public --accept-visibility-change-consequences`), live link, README (done), short demo video.
