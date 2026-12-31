# SAKI Collections — Owner's Guide: Managing Products & Publishing on Cloudflare Pages

## 1. How to Upload Products, Edit Prices & Manage Collections

Open **`https://yourdomain.com/admin.html`** (or click **Admin Dashboard** in the website footer).

1. **Sign In**:
   - Initial default passcode: `SAKI@2026`
   - Once deployed on Cloudflare Pages, set your own private password in **Settings → Environment variables → `ADMIN_PASSWORD`**.
2. **Add a New Product**:
   - Click **+ Add New Product**.
   - Drag & drop or choose a product photo from your phone or computer (photos are automatically compressed for fast mobile loading).
   - Enter the **Product Name**, choose **Collection** (`Jewellery` or `Sarees`), select the **Category**, enter the **Selling Price (₹)**, and write a **Short Product Description**.
   - Tick **Mark as New Arrival**, **Mark as Best Seller**, or **Mark as Out of Stock** as needed, then click **Save Product**.
3. **Update Prices Quickly**:
   - In the Admin table, type the new rupee amount directly in the **Selling Price (₹)** box on any row and click **Update**.
4. **Replace a Photo, Edit Details, or Delete**:
   - Click **Edit / Photo** on any product row to replace its image or edit its name, category, or description.
   - Click **Delete** to remove a product permanently.
5. **Update YouTube, Facebook & WhatsApp Channel Links**:
   - Open the **Social & Store Settings** tab in the Admin Dashboard, paste your channel/page URLs, and click **Save Settings Persistently**.

---

## 2. How to Publish on Cloudflare Pages (Free Hosting + Persistent Storage)

### Step A — Create a Free Cloudflare Account & Push Code
1. Create a free GitHub repository (e.g., `saki-collections`) and upload all files in this folder (preserving `assets/`, `css/`, `data/`, `functions/`, `js/`, `lib/`, and `.html` files).
2. Log in to **Cloudflare Dashboard** (`dash.cloudflare.com`) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your repository and configure:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `.`
4. Click **Save and Deploy**.

### Step B — Enable Direct Live Publishing (Cloudflare R2 `product-images` Bucket)
You only need **one** R2 binding — it stores both your product photos and your live catalog JSON (no 25 MB KV limit):
1. In Cloudflare Dashboard, go to **R2 Object Storage** and confirm your bucket named `product-images` exists.
2. Open your Pages project (`saki-collections`) → **Settings → Functions → R2 bucket bindings** → **Add binding**:
   - **Variable name:** `PRODUCT_IMAGES`
   - **R2 bucket:** `product-images`
3. Open **Settings → Environment variables** and add:
   - **Variable name:** `ADMIN_PASSWORD`
   - **Value:** *(your chosen private admin password)*
   - *(Optional)* **Variable name:** `R2_PUBLIC_URL` — only needed if you turn on public access or attach a custom domain (e.g., `https://images.sakicollections.com`). Without it, photos are automatically served from `/api/image?id=...`.
4. Go to **Deployments** → **Retry deployment** (or redeploy after pushing the latest files) so the new R2 binding and password take effect.
   - Once active, the Admin Dashboard badge turns green: **Cloud Sync Active (Cloudflare R2)**.
   - Every new product upload, photo replacement, price update, toggle, or deletion publishes **immediately to the live website** for all visitors.
5. **One-Click Migration for Existing Embedded Photos**:
   - If your existing `data/catalog.json` contains embedded base64 photos, the Admin Dashboard will show a **Move X Photos to R2** button at the top. Click it once to upload all existing photos into `product-images` and publish a lightweight, fast catalog JSON directly to R2.
   - After migrating, click **Export Backup JSON** to save a slim backup copy of `data/catalog.json`.

*(Legacy `SAKI_KV` bindings remain supported as a fallback if already configured, but R2 takes priority whenever `PRODUCT_IMAGES` is bound.)*

---

## 3. How to Connect Your Custom Domain (`sakicollections.com`) with HTTPS

1. Register `sakicollections.com` (via Cloudflare Registrar, Namecheap, GoDaddy, etc.).
2. Open your Cloudflare Pages project → **Custom domains** → **Set up a custom domain**.
3. Enter `sakicollections.com` (and optionally `www.sakicollections.com`).
4. If your domain is on another registrar, Cloudflare will guide you to update your domain's **Nameservers** to Cloudflare's free DNS (or add a CNAME record pointing to `<your-project>.pages.dev`).
5. Under **SSL/TLS → Overview** in Cloudflare, set encryption mode to **Full (strict)** and turn on **Always Use HTTPS** under **SSL/TLS → Edge Certificates**. Cloudflare issues a free SSL certificate automatically.
