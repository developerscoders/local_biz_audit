import { dbStore, type ProductDocument, ProductDocumentSchema } from '../dbStore.js';
import { ProductPlan } from './types.js';

export type { ProductDocument };
export { ProductDocumentSchema };

/**
 * Fetches an authoritative product definition from Firestore.
 * Validates the document strictly via Zod and fails closed if inactive,
 * missing, unsupported currency, or invalid price.
 */
export async function getProductById(productId: string): Promise<ProductPlan> {
  if (!productId || typeof productId !== 'string') {
    throw new Error('Valid product ID is required');
  }

  // Read authoritative product from Firestore
  const doc = await dbStore.getProduct(productId);
  if (!doc) {
    throw new Error(`Product '${productId}' not found in database`);
  }

  return {
    id: doc.id,
    name: doc.name,
    tagline: doc.tagline || '',
    description: doc.description,
    pricePaise: doc.pricePaise,
    priceFormatted: doc.priceFormatted,
    currency: doc.currency,
    billingType: doc.billingType,
    interval: doc.interval,
    providerPlanId: doc.providerPlanId,
    badge: doc.badge,
    features: doc.features || [],
  };
}

/**
 * Reads all active products from Firestore.
 * Fails closed if the database cannot be queried or returns no active products.
 */
export async function getAllProducts(): Promise<ProductPlan[]> {
  const docs = await dbStore.listActiveProducts();
  if (!docs || docs.length === 0) {
    throw new Error('No active products found in database');
  }

  return docs.map((doc) => ({
    id: doc.id,
    name: doc.name,
    tagline: doc.tagline || '',
    description: doc.description,
    pricePaise: doc.pricePaise,
    priceFormatted: doc.priceFormatted,
    currency: doc.currency,
    billingType: doc.billingType,
    interval: doc.interval,
    providerPlanId: doc.providerPlanId,
    badge: doc.badge,
    features: doc.features || [],
  }));
}

/**
 * Idempotently seeds initial product catalog into Firestore without overwriting existing documents
 */
export async function seedProductCatalog(): Promise<{ created: string[]; preserved: string[] }> {
  return await dbStore.seedInitialProducts();
}
