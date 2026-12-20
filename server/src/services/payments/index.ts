import { RazorpayPaymentProvider } from './razorpayProvider.js';
import { PaymentProvider } from './types.js';
import { getAllProducts, getProductById, seedProductCatalog } from './catalog.js';
import { dbStore } from '../dbStore.js';

export const paymentProvider: PaymentProvider = new RazorpayPaymentProvider();

export {
  getAllProducts,
  getProductById,
  seedProductCatalog,
  RazorpayPaymentProvider,
  dbStore,
};

export type {
  PaymentProvider,
  ProductPlan,
  CreateOrderParams,
  PaymentOrderResult,
  VerifyPaymentParams,
  VerifyPaymentResult,
} from './types.js';
