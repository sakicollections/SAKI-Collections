/* ==========================================================================
   SAKI Collections — Catalog Store, IndexedDB Fallback & WhatsApp Helpers
   ========================================================================== */

export const JEWELLERY_CATEGORIES = [
  'Jhumkas',
  'Earrings',
  'Necklaces',
  'Black Beads',
  'Chains',
  'Pendants',
  'Rings',
  'Bracelets',
  'Ear Chains',
  'Chokers',
  'Bangles'
];

export const SAREE_CATEGORIES = [
  'Daily Wear Sarees',
  'Traditional Sarees',
  'Silk Sarees',
  'Fancy Sarees',
  'Designer Sarees',
  'Festive Sarees'
];

export const RAKHI_CATEGORIES = [
  'Traditional Rakhi',
  'Designer Rakhi',
  'Kundan & Pearl Rakhi',
  'Kids Rakhi',
  'Bhaiya Bhabhi Sets',
  'Rakhi Gift Hampers'
];

export const CELEBRATIONS_CATEGORIES = [
  'Festival Decor',
  'Pooja Essentials',
  'Return Gifts',
  'Gift Hampers',
  'Wedding Accessories',
  'Party Supplies'
];

export const KIDS_TOYS_CATEGORIES = [
  'Soft Toys',
  'Educational Toys',
  'Games & Puzzles',
  'Action Figures',
  'Kids Accessories',
  'Return Gift Toys'
];

export const COLLECTIONS_CONFIG = {
  Jewellery: {
    key: 'Jewellery',
    mode: 'jewellery',
    page: 'jewellery.html',
    idPrefix: 'jwl',
    title: '1-Gram Gold Jewellery Collection',
    shortDesc: 'Temple, bridal, antique & daily-wear 1-gram gold ornaments.',
    categories: JEWELLERY_CATEGORIES,
    defaultImage: 'assets/images/jhumkas.svg',
    heroImage: 'assets/images/hero-jewellery.jpg',
    cardImage: 'assets/images/bridal.jpg',
    instagramUrlKey: 'instagramJewels',
    instagramHandleKey: 'instagramJewelsHandle',
    instagramLabel: 'Instagram Jewellery',
    whatsappChannelUrlKey: 'whatsappChannelJewels',
    whatsappChannelLabel: 'WhatsApp Jewellery'
  },
  Sarees: {
    key: 'Sarees',
    mode: 'sarees',
    page: 'sarees.html',
    idPrefix: 'sar',
    title: 'Signature Saree Collection',
    shortDesc: 'Daily wear, traditional, silk, fancy, designer & festive sarees.',
    categories: SAREE_CATEGORIES,
    defaultImage: 'assets/images/saree-silk.svg',
    heroImage: 'assets/images/hero-sarees.jpg',
    cardImage: 'assets/images/saree-silk1.jpg',
    instagramUrlKey: 'instagramSarees',
    instagramHandleKey: 'instagramSareesHandle',
    instagramLabel: 'Instagram Sarees',
    whatsappChannelUrlKey: 'whatsappChannelSarees',
    whatsappChannelLabel: 'WhatsApp Sarees'
  },
  Rakhi: {
    key: 'Rakhi',
    mode: 'rakhi',
    page: 'rakhi.html',
    idPrefix: 'rkh',
    title: 'Rakhi Collection',
    shortDesc: 'Traditional, designer, kundan, kids & Bhaiya Bhabhi rakhi sets.',
    categories: RAKHI_CATEGORIES,
    defaultImage: 'assets/images/rakhi.jpg',
    heroImage: 'assets/images/hero-rakhi.jpg',
    cardImage: 'assets/images/rakhi.jpg',
    instagramUrlKey: 'instagramRakhi',
    instagramHandleKey: 'instagramRakhiHandle',
    instagramLabel: 'Instagram Rakhi',
    whatsappChannelUrlKey: 'whatsappChannelRakhi',
    whatsappChannelLabel: 'WhatsApp Rakhi'
  },
  Celebrations: {
    key: 'Celebrations',
    mode: 'celebrations',
    page: 'celebrations.html',
    idPrefix: 'cel',
    title: 'Celebrations Collection',
    shortDesc: 'Festival decor, pooja essentials, return gifts & curated hampers.',
    categories: CELEBRATIONS_CATEGORIES,
    defaultImage: 'assets/images/celebrations.jpg',
    heroImage: 'assets/images/hero-celebrations.jpg',
    cardImage: 'assets/images/celebrations.jpg',
    instagramUrlKey: 'instagramCelebrations',
    instagramHandleKey: 'instagramCelebrationsHandle',
    instagramLabel: 'Instagram Celebrations',
    whatsappChannelUrlKey: 'whatsappChannelCelebrations',
    whatsappChannelLabel: 'WhatsApp Celebrations'
  },
  'Kids & Toys': {
    key: 'Kids & Toys',
    mode: 'kids-toys',
    page: 'kids-toys.html',
    idPrefix: 'kid',
    title: 'Kids & Toys Collection',
    shortDesc: 'Soft toys, educational games, kids accessories & return gifts.',
    categories: KIDS_TOYS_CATEGORIES,
    defaultImage: 'assets/images/kids-toys.jpg',
    heroImage: 'assets/images/hero-kids-toys.jpg',
    cardImage: 'assets/images/kids-toys.jpg',
    instagramUrlKey: 'instagramKidsToys',
    instagramHandleKey: 'instagramKidsToysHandle',
    instagramLabel: 'Instagram Kids & Toys',
    whatsappChannelUrlKey: 'whatsappChannelKidsToys',
    whatsappChannelLabel: 'WhatsApp Kids & Toys'
  }
};

export const COLLECTION_NAMES = Object.keys(COLLECTIONS_CONFIG);

export function getCollectionConfig(collectionOrMode) {
  if (COLLECTIONS_CONFIG[collectionOrMode]) return COLLECTIONS_CONFIG[collectionOrMode];
  const byMode = Object.values(COLLECTIONS_CONFIG).find((c) => c.mode === collectionOrMode);
  return byMode || COLLECTIONS_CONFIG.Jewellery;
}

export function extractInstagramHandle(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const parsed = new URL(url.trim());
    return parsed.pathname.split('/').filter(Boolean)[0] || '';
  } catch {
    return '';
  }
}

export function getCollectionInstagram(collectionOrMode, settings = DEFAULT_SETTINGS) {
  const cfg = getCollectionConfig(collectionOrMode);
  const url = String(settings?.[cfg.instagramUrlKey] || '').trim();
  const handle = String(settings?.[cfg.instagramHandleKey] || '').trim() || extractInstagramHandle(url);
  return {
    key: cfg.key,
    label: cfg.instagramLabel,
    url,
    handle
  };
}

export function getAllInstagramLinks(settings = DEFAULT_SETTINGS) {
  return COLLECTION_NAMES.map((name) => getCollectionInstagram(name, settings)).filter((item) => item.url);
}

export function getCollectionWhatsAppChannel(collectionOrMode, settings = DEFAULT_SETTINGS) {
  const cfg = getCollectionConfig(collectionOrMode);
  const saved = String(settings?.[cfg.whatsappChannelUrlKey] || '').trim();
  const url = saved || String(DEFAULT_SETTINGS[cfg.whatsappChannelUrlKey] || '').trim();
  return {
    key: cfg.key,
    label: cfg.whatsappChannelLabel,
    url
  };
}

export function getAllWhatsAppChannelLinks(settings = DEFAULT_SETTINGS) {
  return COLLECTION_NAMES.map((name) => getCollectionWhatsAppChannel(name, settings)).filter((item) => item.url);
}

export const DEFAULT_SETTINGS = {
  businessName: 'SAKI Collections',
  tagline: 'Your Style, Our Passion.',
  whatsappNumber: '919849156281',
  phoneDisplay: '+91 98491 56281',
  email: 'sakicollections.official@gmail.com',
  location: 'Rampally, Secunderabad, Telangana 501301',
  instagramJewels: 'https://www.instagram.com/saki_jewels.collections/',
  instagramJewelsHandle: 'saki_jewels.collections',
  instagramSarees: 'https://www.instagram.com/saki_drapes.collections/',
  instagramSareesHandle: 'saki_drapes.collections',
  instagramRakhi: 'https://www.instagram.com/saki_rakhi.collections/',
  instagramRakhiHandle: 'saki_rakhi.collections',
  instagramCelebrations: 'https://www.instagram.com/saki_celebrations.gifts/',
  instagramCelebrationsHandle: 'saki_celebrations.gifts',
  instagramKidsToys: 'https://www.instagram.com/saki_toysandplay/',
  instagramKidsToysHandle: 'saki_toysandplay',
  youtubeUrl: 'https://www.youtube.com/@SakiCollectionsOfficial',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61597075346653',
  whatsappChannelUrl: 'https://whatsapp.com/channel/0029VbE7WgfA89Mg5YnfAr1G',
  whatsappChannelJewels: 'https://whatsapp.com/channel/0029VbE7WgfA89Mg5YnfAr1G',
  whatsappChannelSarees: 'https://whatsapp.com/channel/0029Vb9UiYs4yltL668neU3S',
  whatsappChannelRakhi: 'https://whatsapp.com/channel/0029Vb9eiBU3GJOsM7Su7R34',
  whatsappChannelCelebrations: 'https://whatsapp.com/channel/0029VbF2D3DBfxo2sVytoZ0o',
  whatsappChannelKidsToys: 'https://whatsapp.com/channel/0029VbENOEK5Ejy3gvvqWQ15'
};

export const FALLBACK_PRODUCTS = [
  {
    id: 'jwl-jhumka-01',
    name: 'Lakshmi Temple Kemp Jhumkas',
    collection: 'Jewellery',
    category: 'Jhumkas',
    price: 1299,
    description: '1-gram gold micro-plated temple jhumkas adorned with ruby kemp stones and freshwater pearl drops.',
    image: 'assets/images/jhumkas.svg',
    isNewArrival: true,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-20T10:00:00.000Z'
  },
  {
    id: 'jwl-earring-01',
    name: 'Royal Emerald Chandbali Earrings',
    collection: 'Jewellery',
    category: 'Earrings',
    price: 1150,
    description: 'Handcrafted crescent chandbali earrings in champagne gold finish with emerald beads and pearl clusters.',
    image: 'assets/images/earrings.svg',
    isNewArrival: true,
    isBestSeller: false,
    outOfStock: false,
    createdAt: '2026-11-21T10:00:00.000Z'
  },
  {
    id: 'jwl-necklace-01',
    name: 'Goddess Lakshmi Heritage Choker',
    collection: 'Jewellery',
    category: 'Necklaces',
    price: 2499,
    description: 'Richly sculpted 1-gram gold temple choker set with ruby stones, gold ghungroo drops, and matching studs.',
    image: 'assets/images/necklaces.svg',
    isNewArrival: true,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-22T10:00:00.000Z'
  },
  {
    id: 'jwl-blackbeads-01',
    name: 'Nallapusalu Two-Line Mangalsutra',
    collection: 'Jewellery',
    category: 'Black Beads',
    price: 899,
    description: 'Classic South Indian black beads chain paired with an intricate 1-gram gold Lakshmi coin pendant.',
    image: 'assets/images/black-beads.svg',
    isNewArrival: false,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-12T10:00:00.000Z'
  },
  {
    id: 'jwl-chain-01',
    name: 'Mayuri Moggapu Gold-Look Chain',
    collection: 'Jewellery',
    category: 'Chains',
    price: 1399,
    description: 'Traditional 24-inch moggapu chain featuring delicate peacock side motifs and lustrous 1-gram gold polish.',
    image: 'assets/images/chains.svg',
    isNewArrival: false,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-10T10:00:00.000Z'
  },
  {
    id: 'jwl-pendant-01',
    name: 'Peacock Kemp Pendant & Stud Set',
    collection: 'Jewellery',
    category: 'Pendants',
    price: 999,
    description: 'Artisanal peacock motif pendant studded with ruby kemp stones and pearl drops on a sleek gold chain.',
    image: 'assets/images/pendants.svg',
    isNewArrival: true,
    isBestSeller: false,
    outOfStock: false,
    createdAt: '2026-11-23T10:00:00.000Z'
  },
  {
    id: 'jwl-antique-01',
    name: 'Nakshi Matte Antique Kasu Haram',
    collection: 'Jewellery',
    category: 'Antique Jewellery',
    price: 3299,
    description: 'Heirloom matte-finish antique Nakshi long haram with traditional coin detailing and matching jhumkas.',
    image: 'assets/images/antique.svg',
    isNewArrival: false,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-08T10:00:00.000Z'
  },
  {
    id: 'jwl-daily-01',
    name: 'Everyday Pearl Drop Sleek Chain',
    collection: 'Jewellery',
    category: 'Daily Wear Jewellery',
    price: 699,
    description: 'Featherlight 1-gram gold-plated daily wear chain with delicate floral charm, skin-friendly and tarnish-resistant.',
    image: 'assets/images/daily-wear.svg',
    isNewArrival: false,
    isBestSeller: false,
    outOfStock: false,
    createdAt: '2026-11-05T10:00:00.000Z'
  },
  {
    id: 'jwl-bridal-01',
    name: 'Maharani Grand Bridal Combo Set',
    collection: 'Jewellery',
    category: 'Bridal Jewellery',
    price: 5499,
    description: 'Complete Telugu & South Indian bridal suite: choker, long haram, jhumkas, maang tikka, and hip belt accent.',
    image: 'assets/images/bridal.svg',
    isNewArrival: true,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-24T10:00:00.000Z'
  },
  {
    id: 'jwl-bangles-01',
    name: 'Kemp Stone Temple Kada Bangles',
    collection: 'Jewellery',
    category: 'Bangles',
    price: 1450,
    description: 'Pair of 2.4 / 2.6 / 2.8 screw-open temple kada bangles finished in antique 1-gram gold with ruby stones.',
    image: 'assets/images/bangles.svg',
    isNewArrival: false,
    isBestSeller: false,
    outOfStock: false,
    createdAt: '2026-11-11T10:00:00.000Z'
  },
  {
    id: 'sar-daily-01',
    name: 'Champagne Linen Zari Daily Saree',
    collection: 'Sarees',
    category: 'Daily Wear Sarees',
    price: 1499,
    description: 'Breathable soft cotton-linen drape in warm champagne ivory with subtle temple border and unstitched blouse.',
    image: 'assets/images/saree-daily.svg',
    isNewArrival: false,
    isBestSeller: false,
    outOfStock: false,
    createdAt: '2026-11-06T10:00:00.000Z'
  },
  {
    id: 'sar-traditional-01',
    name: 'Pochampally Ikkat Maroon Traditional Saree',
    collection: 'Sarees',
    category: 'Traditional Sarees',
    price: 2899,
    description: 'Handloom-inspired deep maroon traditional weave featuring classic geometric ikkat body and rich gold pallu.',
    image: 'assets/images/saree-traditional.svg',
    isNewArrival: true,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-25T10:00:00.000Z'
  },
  {
    id: 'sar-silk-01',
    name: 'Kanjivaram Maroon & Gold Zari Silk Saree',
    collection: 'Sarees',
    category: 'Silk Sarees',
    price: 4599,
    description: 'Regal deep maroon Kanjivaram soft silk saree woven with intricate champagne gold rudraksha and peacock zari.',
    image: 'assets/images/saree-silk.svg',
    isNewArrival: true,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-26T10:00:00.000Z'
  },
  {
    id: 'sar-fancy-01',
    name: 'Rose Gold Shimmer Organza Fancy Saree',
    collection: 'Sarees',
    category: 'Fancy Sarees',
    price: 2199,
    description: 'Lightweight party-ready organza saree with delicate scalloped cutwork border and sequin floral highlights.',
    image: 'assets/images/saree-fancy.svg',
    isNewArrival: true,
    isBestSeller: false,
    outOfStock: false,
    createdAt: '2026-11-27T10:00:00.000Z'
  },
  {
    id: 'sar-designer-01',
    name: 'Royal Velvet Border Designer Georgette Saree',
    collection: 'Sarees',
    category: 'Designer Sarees',
    price: 3499,
    description: 'Flowing wine-maroon georgette designer drape enhanced with zardozi-inspired gold embroidery and designer blouse.',
    image: 'assets/images/saree-designer.svg',
    isNewArrival: false,
    isBestSeller: true,
    outOfStock: false,
    createdAt: '2026-11-15T10:00:00.000Z'
  },
  {
    id: 'sar-festive-01',
    name: 'Banarasi Brocade Crimson Festive Saree',
    collection: 'Sarees',
    category: 'Festive Sarees',
    price: 3899,
    description: 'Celebration-ready Banarasi silk-blend saree with all-over gold floral jaal motifs and grand tassel pallu.',
    image: 'assets/images/saree-festive.svg',
    isNewArrival: true,
    isBestSeller: false,
    outOfStock: false,
    createdAt: '2026-11-28T10:00:00.000Z'
  }
];

const IDB_NAME = 'saki_collections_store';
const IDB_VERSION = 1;
const IDB_STORE = 'catalog_data';
const IDB_KEY = 'catalog_v1';

function openLocalDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function readLocalCatalogOverride() {
  try {
    const db = await openLocalDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    try {
      const raw = localStorage.getItem(IDB_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

export async function writeLocalCatalogOverride(catalog) {
  try {
    const db = await openLocalDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(catalog, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    try {
      localStorage.setItem(IDB_KEY, JSON.stringify(catalog));
      return true;
    } catch {
      return false;
    }
  }
}

export async function clearLocalCatalogOverride() {
  try {
    const db = await openLocalDB();
    await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(IDB_KEY);
  } catch {
    // ignore
  }
}

/**
 * Loads the live catalog:
 * 1. Tries Cloudflare Pages Function `/api/catalog` (R2 / KV-backed persistent cloud store)
 * 2. Falls back to `data/catalog.json` + local IndexedDB override (if edited locally)
 * 3. Falls back to built-in FALLBACK_PRODUCTS when opened via `file://`
 */
export async function loadCatalog() {
  let cloudStatus = {
    mode: 'static',
    r2Connected: false,
    kvConnected: false,
    cloudConnected: false
  };

  try {
    const apiRes = await fetch('/api/catalog', { cache: 'no-store' });
    if (apiRes.ok) {
      const data = await apiRes.json();
      if (data && Array.isArray(data.products)) {
        const r2Connected = Boolean(data.r2Connected);
        const kvConnected = Boolean(data.kvConnected);
        const cloudConnected = Boolean(data.cloudConnected || r2Connected || kvConnected);
        cloudStatus = {
          mode: data.storageMode || (r2Connected ? 'r2' : kvConnected ? 'kv' : 'static'),
          r2Connected,
          kvConnected,
          cloudConnected
        };
        if (cloudConnected || data.products.length > 0) {
          return {
            products: data.products,
            settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
            status: cloudStatus
          };
        }
      }
    }
  } catch {
    // API unavailable in static / local preview
  }

  const localOverride = await readLocalCatalogOverride();
  if (localOverride && Array.isArray(localOverride.products)) {
    return {
      products: localOverride.products,
      settings: { ...DEFAULT_SETTINGS, ...(localOverride.settings || {}) },
      status: { mode: 'local', r2Connected: false, kvConnected: false, cloudConnected: false }
    };
  }

  try {
    const jsonRes = await fetch('data/catalog.json', { cache: 'no-store' });
    if (jsonRes.ok) {
      const data = await jsonRes.json();
      return {
        products: Array.isArray(data.products) ? data.products : FALLBACK_PRODUCTS,
        settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
        status: cloudStatus
      };
    }
  } catch {
    // e.g. opened directly via file:// protocol
  }

  return {
    products: FALLBACK_PRODUCTS,
    settings: { ...DEFAULT_SETTINGS },
    status: { mode: 'fallback', r2Connected: false, kvConnected: false, cloudConnected: false }
  };
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN').format(num);
}

export const MAX_PRODUCT_IMAGES = 6;

/**
 * Returns a normalized array of 1..6 image URLs/paths for any product,
 * maintaining full backward compatibility with single-image products.
 */
export function getProductImages(product) {
  if (!product) return ['assets/images/jhumkas.svg'];
  if (Array.isArray(product.images)) {
    const cleaned = product.images
      .map((img) => (typeof img === 'string' ? img.trim() : ''))
      .filter(Boolean);
    if (cleaned.length > 0) {
      return cleaned.slice(0, MAX_PRODUCT_IMAGES);
    }
  }
  if (typeof product.image === 'string' && product.image.trim()) {
    return [product.image.trim()];
  }
  return [getCollectionConfig(product.collection).defaultImage];
}

export function getPrimaryProductImage(product) {
  return getProductImages(product)[0];
}

export function getProductCode(product) {
  if (!product) return 'SAKI-ITEM';
  if (product.code && String(product.code).trim()) {
    return String(product.code).trim();
  }
  return String(product.id || 'SAKI-ITEM');
}

function getOriginSafe() {
  if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
    return window.location.origin;
  }
  return 'https://sakicollections.com';
}

export function getProductPageUrl(product) {
  const origin = getOriginSafe();
  return `${origin}/product.html?id=${encodeURIComponent(product.id)}`;
}

export function getPublicImageUrl(product) {
  const primary = getPrimaryProductImage(product);
  const origin = getOriginSafe();
  if (primary.startsWith('data:')) {
    return `${origin}/api/product-image?id=${encodeURIComponent(product.id)}`;
  }
  try {
    return new URL(primary, `${origin}/`).href;
  } catch {
    return `${origin}/${primary.replace(/^\/+/, '')}`;
  }
}

export function buildWhatsAppBookingUrl(product, whatsappNumber = DEFAULT_SETTINGS.whatsappNumber) {
  const digits = String(whatsappNumber || DEFAULT_SETTINGS.whatsappNumber).replace(/\D/g, '');
  const priceText = formatINR(product.price);
  const productCode = getProductCode(product);
  const productUrl = getProductPageUrl(product);

  const message = [
    'Hello SAKI Collections!',
    'I am interested in this product.',
    '',
    `Product: ${product.name}`,
    `Price: ₹${priceText}`,
    `Product Code: ${productCode}`,
    `View Product: ${productUrl}`,
    '',
    'Please share the ordering details.'
  ].join('\n');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppChatUrl(text, whatsappNumber = DEFAULT_SETTINGS.whatsappNumber) {
  const digits = String(whatsappNumber || DEFAULT_SETTINGS.whatsappNumber).replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
