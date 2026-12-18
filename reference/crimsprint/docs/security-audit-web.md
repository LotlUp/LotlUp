# Web and authentication security audit — Session 2

**No high or critical findings were confirmed.** This was a static review of the requested files plus an npm registry audit. The reviewed copy of `src/lib/account.ts` includes local changes.

| Severity | Function or surface | Problem | How an attacker would do it | Suggested fix |
| --- | --- | --- | --- | --- |
| Medium | [Next.js 16.4.2](../package.json#L17), [Cache Components](../next.config.ts#L5) | The pinned runtime dependency is in the affected range of seven advisories. Cache Components are enabled. | Crafted requests can affect shared cached output on vulnerable routes. The route conditions were outside this review. | Upgrade to the npm-recommended 16.4.6 and verify authenticated caching behavior. |
| Low | [Response headers](../next.config.ts#L3) | The app declares no CSP, `frame-ancestors`, or `X-Frame-Options`. Effective host headers are unverified. | If the host permits framing, a malicious site can disguise app controls in an iframe. Signed-in impact depends on cookie delivery. | Set CSP `frame-ancestors 'none'` unless embedding is required. Add an app-compatible CSP. |
| Low | [`afterSignIn`](../src/lib/account.ts#L9) | The sign-in handler automatically saves a browser draft to an unfinished profile without checking ownership at the write site. | If a stale draft survives an account switch on a shared browser, it can populate the next learner’s goals. | Bind pending drafts to the intended account before saving, or ask the signed-in learner to confirm the draft. |
| Low | [Admin denial screen](../src/app/admin/page.tsx#L71) | The denial screen exposes the role field and the SQL operators use to promote the current account. | A signed-in non-admin can load the route and read the privilege-grant instructions. | Return a generic forbidden page and keep promotion instructions in operator documentation. |

## Routes and redirects

The proxy checks for a verified, non-anonymous user and redirects protected paths to login. Both `next` consumers call `safeNext`. Its implementation and the `isPublic` allowlist are outside scope, so open redirects and exact signed-out coverage remain unverified.

## Email codes and account enumeration

Login automatically requests a new code on `email_not_confirmed`. Login and signup call Auth from the browser, so guessing, resend, and enumeration protections depend on provider enforcement. Signup’s generic verification screen depends on the provider response. The requested `reset-password` and `auth` directories are absent. The code refers to `/verify` and `/forgot`, whose implementations were outside scope. Code expiry, attempt limits, resend limits, and responses for existing versus unknown addresses remain unverified.

## Secrets

No hardcoded service-role key or credential was found in the scoped files. The clients read the publishable key from the environment. `.env.local`, repository history, and out-of-scope files were excluded.

## Cookie flags

Session tokens are readable by same-origin JavaScript under browser-managed auth. `HttpOnly` would require server-managed tokens. The proxy delegates `Secure` and `SameSite` to SDK cookie options. Verify the effective flags and HSTS at deployment. Preserve refresh cache-control headers on redirects, which currently copy only the refreshed cookies.

## Admin access

A signed-in non-admin can load the editor shell and initiate RPC calls. The four privileged RPCs use the existing `require_admin()` guard described in Session 1’s scope. The reviewed frontend showed no bypass of that guard.

## Dependency audit

`npm audit` reported **8 moderate package entries**. `npm audit --omit=dev` reported **1 moderate package entry**, Next.js. Cache Components are enabled, making the fallback-shell advisory the first deployment check. The other Next.js advisories require specific cache patterns, image optimization, Edge routes, or self-hosted response forwarding. The seven omitted entries trace to `minimatch` in the ESLint toolchain and concern development or CI. [Next.js fallback-shell advisory](https://github.com/advisories/GHSA-vvgp-ww4w-46vf) · [minimatch advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)
