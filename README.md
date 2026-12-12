# AntiLog Eigen Frontend

Next.js App Router for the Eigen dealership portal. The design is adapted from the login prototype; authentication uses the [Eigen Spring Boot backend](https://github.com/omkarbhoyar/Antilog-Eigen).

## Local setup

Use Node.js 22 and npm. Start the backend first, then:

```powershell
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Open http://localhost:3000. Sign in with a provisioned account or register a dealership, then use the temporary password sent by the backend to activate the account.

The Next.js server uses `BACKEND_URL` (default `http://127.0.0.1:8080`). Auth requests stay on the frontend origin, and the Spring access token is stored in an HttpOnly cookie, not in browser storage. Expired sessions require a new sign-in. Only the email preference and appearance preference are saved in local storage.

## Production

```sh
npm ci
npm run lint
npm run build
npm start
```

Run the Next.js server behind HTTPS. Set `APP_ORIGIN` to the public HTTPS origin without a trailing slash, and `BACKEND_URL` to the backend origin reachable from the Next.js server. Serve both pages and their Next.js auth endpoints from the same public origin.

SSO, passkeys, and live dealership metrics from the prototype are not enabled because the current backend does not support them.
