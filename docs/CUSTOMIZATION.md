# Customization — From Demo to Your App

This template demonstrates Igniral integration with a `demo` resource and `files` resource. Follow these steps to adapt it to your own schema and branding.

## Overview

```
Your Igniral schema  →  OpenAPI spec  →  TypeScript interface  →  *Service.ts  →  Pages + routes
```

The integration layer (`src/api/config.ts`) rarely needs changes. Most customization happens in services, pages, and routes.

## Step 1: Update environment and OpenAPI

1. Create your application in the [Igniral dashboard](https://igniral.com).
2. Update `.env` with your `VITE_IGNIRAL_APP_URL` and `VITE_IGNIRAL_APPLICATION_ID`.
3. Export your OpenAPI spec from Igniral and save it **locally** (for example `my-app-openapi.yaml`). Use it as a reference when writing TypeScript interfaces and service paths — **do not commit** tenant-specific exports (URLs, application IDs, and tokens belong in `.env`, not in Git).
4. Update redirect URIs in the dashboard for each environment (local, staging, production).

## Step 2: Create a service for your resource

Copy [`src/services/demoService.ts`](../src/services/demoService.ts) as a starting point:

```typescript
// src/services/productService.ts
import { fetchApi, postApi, putApi, deleteApi } from '../api/config';

export interface Product {
  id: string;
  name: string;
  price: number;
  createdAt?: string;
  updatedAt?: string;
}

function toArray<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response;
  const obj = response as { content?: T[]; data?: T[] };
  if (obj?.content && Array.isArray(obj.content)) return obj.content;
  if (obj?.data && Array.isArray(obj.data)) return obj.data;
  return [];
}

export const productService = {
  getAll: async (query?: string): Promise<Product[]> => {
    const endpoint = query ? `/products?query=${encodeURIComponent(query)}` : '/products';
    return toArray<Product>(await fetchApi(endpoint));
  },

  getById: async (id: string): Promise<Product | undefined> => {
    try {
      return await fetchApi(`/products/${id}`);
    } catch {
      return undefined;
    }
  },

  create: async (item: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> => {
    return postApi('/products', { id: crypto.randomUUID(), ...item });
  },

  update: async (id: string, patch: Partial<Product>): Promise<Product> => {
    return putApi(`/products/${id}`, { id, ...patch });
  },

  remove: async (id: string): Promise<void> => {
    await deleteApi(`/products/${id}`);
  },
};
```

Adjust paths (`/products`) to match your Igniral schema resource name.

## Step 3: Add pages and routes

1. Copy demo pages as a template:
   - `src/pages/DemoList.tsx` → `ProductList.tsx`
   - `src/pages/DemoNew.tsx` → `ProductNew.tsx`
   - `src/pages/DemoDetail.tsx` → `ProductDetail.tsx`
2. Copy `src/components/DemoForm.tsx` → `ProductForm.tsx` and update fields.
3. Register routes in [`src/App.tsx`](../src/App.tsx):

```typescript
const ProductList = lazy(() => import('./pages/ProductList'));
// ...

<Route path="/products" element={<ProtectedRoute><ProductList /></ProtectedRoute>} />
<Route path="/products/new" element={<ProtectedRoute><ProductNew /></ProtectedRoute>} />
<Route path="/products/:id" element={<ProtectedRoute><ProductDetail /></ProtectedRoute>} />
```

4. Add navigation links in [`src/components/Layout.tsx`](../src/components/Layout.tsx).

## Step 4: Rename the application

| Item | What to change |
|------|----------------|
| `package.json` | `"name"` field |
| `index.html` | `<title>` |
| `README.md` | Project title and description |
| CSS variables | `src/index.css` — colors, fonts |
| Default redirect after login | `AuthCallback.tsx`, `Login.tsx` — change `/demo` to your home route |

## Step 5: Remove demo resources (optional)

If you do not need the demo resource:

1. Delete `src/services/demoService.ts` and `src/pages/Demo*.tsx`, `src/components/DemoForm.tsx`.
2. Remove demo routes from `App.tsx` and nav links from `Layout.tsx`.
3. Update the post-login redirect to your primary resource.

Keep `files` integration if your schema includes file fields, or remove similarly.

## Step 6: Handle read-only mode

If your users may hit Igniral plan limits, keep [`ReadOnlyContext`](../src/context/ReadOnlyContext.tsx) and call `markReadOnlyFromError(error)` in your page catch blocks:

```typescript
const { markReadOnlyFromError, readOnly } = useReadOnly();

try {
  await productService.create(data);
} catch (error) {
  markReadOnlyFromError(error);
  setError(getApiErrorMessage(error));
}
```

Disable create/edit/delete buttons when `readOnly` is true.

## Step 7: Production configuration

Update hardcoded URLs in:

- `.env` (and production env vars on your host)
- [`nginx.conf.example`](../nginx.conf.example) — `proxy_pass` targets
- [`vite.config.ts`](../vite.config.ts) — defaults are fallbacks only; `.env` takes precedence in dev

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full production checklist.

## What you typically do NOT change

| File | Reason |
|------|--------|
| `src/api/config.ts` | Generic HTTP client — works for any resource |
| `src/api/twoFactorApi.ts` | Auth endpoints are platform-standard |
| `src/api/passwordApi.ts` | Password reset is platform-standard |
| `src/context/AuthContext.tsx` | Session management is resource-agnostic |
| Proxy pattern in `vite.config.ts` | Required for CORS in development |

## Adding a backend (BFF) later

For production apps that need httpOnly cookies or server-side secrets, add a thin backend that:

1. Handles OAuth callback and sets secure cookies
2. Proxies App API calls with the token from the cookie
3. Keeps Igniral credentials off the client

See [SECURITY.md](./SECURITY.md) for tradeoffs and recommendations.
