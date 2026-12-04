# Setup guide: Supabase, Google sign-in, and hosting

Follow these steps in order to run SpendPulse in cloud mode. Replace `YOUR-PROJECT` with your Supabase project reference, and `YOUR-NAME` and `YOUR-REPOSITORY` with your GitHub values. Console menu names may change over time.

## 1. Supabase project and backend

Create a Supabase project, then run from the repository root:

```bash
supabase link --project-ref YOUR-PROJECT
supabase db push
supabase secrets set ALLOWED_ORIGINS=http://localhost:3000,https://YOUR-NAME.github.io --project-ref YOUR-PROJECT
supabase functions deploy integrations --project-ref YOUR-PROJECT
cp .env.example .env.local
```

In `.env.local`, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

## 2. Allow the owner account

In the Supabase SQL editor, add your Google email in lowercase:

```sql
insert into private.allowed_owners(email) values ('you@example.com');
```

Then under **Authentication → Auth Hooks**, add the **Before User Created** hook: type **Postgres**, schema `public`, function `before_user_created`.

## 3. Google client ID and secret

In [Google Cloud Console](https://console.cloud.google.com/):

1. Create a project and select it.
2. Open **Google Auth Platform → Get started**. Enter the app name and support email, and choose **External**.
3. Under **Audience**, stay in **Testing** and add the owner email as a test user.
4. Under **Clients**, create a **Web application** client.
5. Add **Authorized JavaScript origins**: `http://localhost:3000` and `https://YOUR-NAME.github.io`.
6. Add the **Authorized redirect URI**: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
7. Create the client and copy the client ID and secret. Never commit the secret.

## 4. Connect Google to Supabase

1. Under **Authentication → Providers → Google**, enable the provider, paste the client ID and secret, and save.
2. Under **Authentication → URL Configuration**, set **Site URL** to the production frontend address, for example `https://YOUR-NAME.github.io/YOUR-REPOSITORY/`.
3. Add that address and `http://localhost:3000/` to **Redirect URLs**.

## 5. Test locally

```bash
npm run dev
```

Open http://localhost:3000, sign in under **Settings → Backend connection**, add a test transaction, and refresh to confirm it persists.

## 6. Deploy the frontend

- **GitHub Pages:** add the two `NEXT_PUBLIC_SUPABASE_*` values as Actions variables, then run the **Deploy SpendPulse** workflow.
- **Vercel:** import the repository, add the same two variables, leave `NEXT_PUBLIC_BASE_PATH` empty, and deploy. Then add the Vercel address to Google's JavaScript origins, Supabase redirect URLs, and `ALLOWED_ORIGINS`.

See [deployment](deployment.md) for details and rollback.

## 7. Optional: Gmail import and AI

Sign-in and manual tracking work without this section.

1. For Gmail, enable the **Gmail API** and add the `gmail.readonly` scope under **Data Access**.
2. Add a second redirect URI to the Google client: `https://YOUR-PROJECT.supabase.co/functions/v1/integrations`.
3. Add the secrets you need under **Edge Functions → Secrets**:

| Name | Used for | Value |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | Gmail | Web client ID |
| `GOOGLE_CLIENT_SECRET` | Gmail | Web client secret |
| `GOOGLE_REDIRECT_URI` | Gmail | The URI from step 2 |
| `APP_URL` | Gmail | Frontend address with trailing slash |
| `TOKEN_ENCRYPTION_KEY` | Gmail | Output of `openssl rand -base64 32` |
| `GEMINI_API_KEY` | AI | Key from [Google AI Studio](https://aistudio.google.com/apikey) |

In Testing mode, Google normally expires Gmail refresh tokens after seven days. See [integrations](integrations.md) for behavior and limits.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Sign-in rejected as a private app | The owner email is in `private.allowed_owners`, in lowercase |
| `redirect_uri_mismatch` from Google | The redirect URI in the Google client matches exactly |
| Returned to the wrong address after sign-in | Supabase **Redirect URLs** includes the full frontend address |
| Hydration warning naming `data-gr-*` attributes | Added by the Grammarly browser extension; the layout suppresses it on `body` |
