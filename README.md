# CRUX — Render Free / No Login File Sharing

Discord login has been completely removed. Visitors can select or drag files and create public share links without signing in.

## Features
- Multi-file upload (up to 100 files per share)
- Drag & drop and file picker
- Share link creation
- Individual downloads
- Download all files as one ZIP in the browser
- Persistent object storage through Supabase Storage

## Important: Render Free storage
Render Free Web Services do not provide a persistent local disk. CRUX therefore stores file contents and share manifests in Supabase Storage. The Render service can use the Free plan while files remain in the Supabase bucket, subject to Supabase plan limits and availability.

## One-time storage setup
1. Create a project at https://supabase.com/dashboard
2. Open Storage and create a bucket named `crux-files`.
3. Set the bucket to **Public** (public share links and file URLs are used).
4. In Project Settings → API, copy the Project URL and `service_role` key.
5. Put them in `config.json`:

```json
{
  "supabaseUrl": "https://YOUR-PROJECT.supabase.co",
  "supabaseServiceRoleKey": "YOUR_SUPABASE_SERVICE_ROLE_KEY",
  "supabaseBucket": "crux-files"
}
```

Keep the service-role key private. Do not commit the completed `config.json` to GitHub. On Render, add a Secret File at `/etc/secrets/config.json` with the JSON above. The app reads that file automatically. For local development, it reads the root `config.json`.

## Deploy to Render
1. Push this project to GitHub (leave your real config out of GitHub).
2. In Render, create **New → Web Service** and connect the repository.
3. Choose **Free**.
4. Build command: `npm install && npm run build`
5. Start command: `npm run start`
6. Add the Render Secret File `/etc/secrets/config.json` containing your Supabase settings.
7. Deploy.

No Discord Developer Portal setup, OAuth redirect URI, Client ID, Client Secret, or AUTH_SECRET is required.

## Limits and public access
- Maximum 100 files per share.
- Maximum 50 MB per file in this build.
- Anyone can upload; anyone with a share link can download.
- Uploaded objects are stored in a public Supabase bucket. Anyone who obtains a direct file URL can access that file.
- This build does not include user accounts, per-user ownership, upload quotas, or abuse throttling. For a public internet service, add rate limits and storage quotas before broad release.
- Supabase Free has storage/bandwidth limits and may pause inactive projects. This is persistent external storage, not unlimited storage.
- Render Free may sleep after inactivity; first access after sleeping may be delayed.

## Local development
```bash
npm install
npm run dev
```
Open http://localhost:3000.
