# Photo API backend

The frontend calls `GET /api/photos`. This API creates 1-hour signed URLs from a **private** Supabase Storage bucket. The Supabase service-role key stays on the server.

## Configure

1. Create a Supabase Storage bucket (private by default) and upload the three photo files.
2. Copy `.env.example` to `.env` and set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_PHOTOS_BUCKET`.
3. Set `PHOTO_1_PATH`, `PHOTO_2_PATH`, and `PHOTO_3_PATH` to the object paths in the bucket. Paths may include folders, such as `birthday/marin-1.jpg`.
4. Run with Node.js 18 or newer: `node server.js` (from this folder).

The frontend expects the API at the same origin. For a separately hosted frontend, set `window.SWEET_BDAY_PHOTO_API` to the backend URL before `script.js` loads, and configure `FRONTEND_ORIGIN` on the backend to the frontend's origin.
