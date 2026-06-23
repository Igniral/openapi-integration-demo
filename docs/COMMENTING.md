# Commenting Standards

This template uses **selective documentation** — not every function is commented. The goal is to teach Igniral integration without cluttering UI code.

## Three levels

### Level 1 — Tutorial block (`═══`)

Use at the top of **integration and infrastructure files** (one block per file):

```typescript
/**
 * ═══════════════════════════════════════════════════════════════════════════
 * demoService.ts — CRUD service layer for /api/demo
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * TUTORIAL: Consuming the IgniralConsumeAPI app API
 * ...
 */
```

**Applies to:**

- `src/api/*.ts`
- `src/services/*.ts`
- `vite.config.ts`
- `nginx.conf.example`

### Level 2 — JSDoc on exported functions

Every **exported** function, hook, and service method should have JSDoc with:

- One-line summary
- `@param` for each parameter (when not obvious)
- `@returns` when the return type needs clarification
- HTTP endpoint reference when calling Igniral

```typescript
/**
 * Email/password login against Igniral Auth.
 *
 * Endpoint (via proxy): POST /api/auth/api/oauth/login
 * @param email - User email registered in Igniral
 * @param password - User password
 * @returns Login response with token or 2FA challengeId
 */
export const loginApi = async (email: string, password: string): Promise<LoginResponse> => {
```

**Applies to:**

- All exports in `src/api/`
- All exports in `src/services/`
- Context hooks: `useAuth`, `useReadOnly`, provider components

### Level 3 — Inline comments

Use sparingly for **non-obvious logic only**:

- Response shape normalization (`toArray`)
- CORS workarounds and dev middleware
- Performance optimizations (caching, deduplication)
- Security-sensitive steps (URL cleanup after OAuth)

```typescript
// Igniral may return a plain array, { content: [] }, or { data: [] }.
function toArray<T>(response: unknown): T[] { ... }
```

## What NOT to comment

| Code | Reason |
|------|--------|
| React event handlers (`handleSubmit`, `handleClick`) | Name and JSX are self-explanatory |
| Simple state setters | Obvious from context |
| Pure presentational JSX | Clutters the template |
| Standard React patterns (`useState`, `useEffect` deps) | Well-known conventions |

For UI files, a **one-line file header** is enough:

```typescript
/** Login.tsx — Sign-in screen (email + Google + 2FA challenge) */
```

## Examples in this repo

| Good example | File |
|--------------|------|
| Tutorial block + JSDoc | `src/api/config.ts` |
| Service method docs with endpoints | `src/services/demoService.ts` |
| Complex logic explained inline | `src/services/filesService.ts` |
| Minimal UI header only | `src/pages/Login.tsx` |

## When adding new code

1. New Igniral resource → copy `demoService.ts` pattern (Level 1 block + Level 2 JSDoc on methods)
2. New auth endpoint → add to `src/api/` with full JSDoc including HTTP method and path
3. New page → one-line file header; comment only non-obvious business logic
4. New dev middleware → explain why it exists (usually CORS) in Level 1 or Level 3

## Language

Comments in source code are in **English** to match the existing codebase and serve international template users. User-facing UI strings may be localized separately.
