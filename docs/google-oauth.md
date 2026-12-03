# Google sign-in for KhojSewa

Google sign-in stays off until these server environment variables are set. The application does not ship with working Google credentials.

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create or choose a project.
2. Configure the OAuth consent screen. Add the scopes `openid`, `email`, and `profile`.
3. Create an OAuth 2.0 Client ID of type Web application.
4. Add this authorized redirect URI:

   `http://localhost:3000/api/auth/google/callback`

   Use the live site origin in production, for example `https://example.com/api/auth/google/callback`.

5. Put the values in the server environment, not in frontend code:

```
GOOGLE_CLIENT_ID="the client id from Google"
GOOGLE_CLIENT_SECRET="the client secret from Google"
GOOGLE_REDIRECT_URI="http://localhost:3000/api/auth/google/callback"
```

6. Restart the Next.js server.

The login and registration pages show **Continue with Google**. If the variables are missing, that button returns to the login page and explains that Google sign-in is not configured. A first verified Google email creates one user. The same verified email signs into the existing account and stores the Google subject once. A second Google subject is not attached to an email that is already linked.

Property text translation is separate. Set `TRANSLATION_PROVIDER=google` and `TRANSLATION_API_KEY` to a Google Cloud Translation API key, then run `npm run translate:listings`. Without that key, original listing text is kept and the missing language is left empty.
