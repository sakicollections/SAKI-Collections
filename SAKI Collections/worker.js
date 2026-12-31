/* Cloudflare Worker entry point for SAKI Collections
   Runs /api/* endpoints and dynamic Open Graph tags for /product.html,
   and serves static assets directly via env.ASSETS. */

import { onRequest as productMetaMiddleware } from './functions/_middleware.js';
import * as authApi from './functions/api/auth.js';
import * as catalogApi from './functions/api/catalog.js';
import * as uploadApi from './functions/api/upload.js';
import * as imageApi from './functions/api/image.js';
import * as productImageApi from './functions/api/product-image.js';

const API_ROUTES = {
  '/api/auth': authApi,
  '/api/catalog': catalogApi,
  '/api/upload': uploadApi,
  '/api/image': imageApi,
  '/api/product-image': productImageApi
};

function getMethodHandler(mod, method) {
  switch (method.toUpperCase()) {
    case 'GET':
      return mod.onRequestGet || mod.onRequest || null;
    case 'POST':
      return mod.onRequestPost || mod.onRequest || null;
    case 'PUT':
      return mod.onRequestPut || mod.onRequest || null;
    case 'DELETE':
      return mod.onRequestDelete || mod.onRequest || null;
    case 'HEAD':
      return mod.onRequestHead || mod.onRequestGet || mod.onRequest || null;
    default:
      return mod.onRequest || null;
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    // 1. Handle /api/* routes
    const routeModule = API_ROUTES[pathname];
    if (routeModule) {
      const handler = getMethodHandler(routeModule, request.method);
      if (!handler) {
        return new Response('Method Not Allowed', { status: 405 });
      }
      return handler({
        request,
        env,
        ctx,
        waitUntil: (promise) => ctx.waitUntil(promise)
      });
    }

    // 2. Inject dynamic Open Graph metadata for /product and /product.html
    if (request.method === 'GET' && (pathname === '/product' || pathname === '/product.html')) {
      return productMetaMiddleware({
        request,
        env,
        ctx,
        next: () => env.ASSETS.fetch(request)
      });
    }

    // 3. Fall back to static assets
    return env.ASSETS.fetch(request);
  }
};
