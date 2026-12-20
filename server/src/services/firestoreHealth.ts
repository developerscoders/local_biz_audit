import { adminApp, adminDb, TARGET_FIREBASE_PROJECT_ID, TARGET_FIRESTORE_DATABASE_ID, credentialSource } from './firebaseAdmin.js';
import { ProductDocumentSchema } from './dbStore.js';

export interface FirestoreHealthReport {
  status: 'healthy' | 'unhealthy';
  initialized: boolean;
  projectId: string;
  databaseId: string;
  credentialSource: string;
  checks: {
    adminAppInitialized: boolean;
    productCatalogAccessible: boolean;
    writeDiagnosticDoc: boolean;
    readDiagnosticDoc: boolean;
    cleanupDiagnosticDoc: boolean;
  };
  details?: {
    knownProductFound?: boolean;
    productId?: string;
    productPriceFormatted?: string;
  };
  error?: string;
  errorCode?: string | number;
  diagnosticAdvice?: string;
  timestamp: string;
}

/**
 * Performs a safe, non-destructive health and connectivity check against Cloud Firestore.
 * Does not use or touch real customer payment, order, or user records.
 * Uses a disposable document in the '_diagnostics' collection and cleans it up immediately.
 */
export async function runFirestoreHealthCheck(): Promise<FirestoreHealthReport> {
  const timestamp = new Date().toISOString();
  const checks = {
    adminAppInitialized: false,
    productCatalogAccessible: false,
    writeDiagnosticDoc: false,
    readDiagnosticDoc: false,
    cleanupDiagnosticDoc: false,
  };

  const details: FirestoreHealthReport['details'] = {};

  try {
    // 1. Verify Firebase Admin SDK is initialized
    if (!adminApp || !adminApp.name) {
      return {
        status: 'unhealthy',
        initialized: false,
        projectId: TARGET_FIREBASE_PROJECT_ID,
        databaseId: TARGET_FIRESTORE_DATABASE_ID,
        credentialSource,
        checks,
        error: 'Firebase Admin SDK app is not initialized',
        errorCode: 'APP_NOT_INITIALIZED',
        diagnosticAdvice: 'Ensure initializeApp is called in firebaseAdmin.ts with a valid project ID.',
        timestamp,
      };
    }
    checks.adminAppInitialized = true;

    // 2. Read known product document (intro_deep_audit)
    const productDocRef = adminDb.collection('products').doc('intro_deep_audit');
    const productSnap = await productDocRef.get();
    checks.productCatalogAccessible = true;

    if (productSnap.exists) {
      details.knownProductFound = true;
      details.productId = productSnap.id;
      const data = productSnap.data();
      const parsed = ProductDocumentSchema.safeParse({ id: productSnap.id, ...data });
      if (parsed.success) {
        details.productPriceFormatted = parsed.data.priceFormatted;
      }
    } else {
      details.knownProductFound = false;
    }

    // 3. Write and read disposable diagnostic document in _diagnostics collection
    const disposableId = `diag_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const diagDocRef = adminDb.collection('_diagnostics').doc(disposableId);

    const testPayload = {
      testId: disposableId,
      purpose: 'firestore_connectivity_check',
      timestamp,
      environment: process.env.NODE_ENV || 'development',
    };

    await diagDocRef.set(testPayload);
    checks.writeDiagnosticDoc = true;

    // 4. Read back disposable document to verify data integrity
    const readBackSnap = await diagDocRef.get();
    if (!readBackSnap.exists || readBackSnap.data()?.testId !== disposableId) {
      throw new Error('Disposable diagnostic document could not be read back accurately');
    }
    checks.readDiagnosticDoc = true;

    // 5. Clean up disposable document
    await diagDocRef.delete();
    checks.cleanupDiagnosticDoc = true;

    return {
      status: 'healthy',
      initialized: true,
      projectId: TARGET_FIREBASE_PROJECT_ID,
      databaseId: TARGET_FIRESTORE_DATABASE_ID,
      credentialSource,
      checks,
      details,
      timestamp,
    };
  } catch (err: unknown) {
    const errorObj = err as any;
    const errorCode = errorObj?.code || errorObj?.status || 'FIRESTORE_ERROR';
    const rawMessage = errorObj?.message || String(err);

    // Provide safe, specific, actionable advice based on standard GCP error codes
    let diagnosticAdvice = 'Verify that the server has network connectivity to Google Cloud APIs.';
    if (String(errorCode) === '7' || rawMessage.includes('PERMISSION_DENIED')) {
      diagnosticAdvice =
        `Service account lacks Cloud Datastore IAM permissions on project '${TARGET_FIREBASE_PROJECT_ID}' and database '${TARGET_FIRESTORE_DATABASE_ID}'. ` +
        `Grant the 'Cloud Datastore User' (roles/datastore.user) or 'Firebase Admin SDK Administrator Service Agent' role in GCP IAM Console, ` +
        `or configure GOOGLE_APPLICATION_CREDENTIALS / FIREBASE_SERVICE_ACCOUNT_KEY in the server environment.`;
    } else if (rawMessage.includes('credential') || rawMessage.includes('Could not load the default credentials')) {
      diagnosticAdvice =
        `No Google Cloud credentials found. Set the GOOGLE_APPLICATION_CREDENTIALS environment variable to the path of your service account key file, ` +
        `or set FIREBASE_SERVICE_ACCOUNT_KEY with the JSON content of your service account.`;
    } else if (String(errorCode) === '5' || rawMessage.includes('NOT_FOUND')) {
      diagnosticAdvice =
        `The Firestore database '${TARGET_FIRESTORE_DATABASE_ID}' was not found in project '${TARGET_FIREBASE_PROJECT_ID}'. ` +
        `Verify that Cloud Firestore is provisioned in Native mode in the Firebase Console.`;
    }

    return {
      status: 'unhealthy',
      initialized: checks.adminAppInitialized,
      projectId: TARGET_FIREBASE_PROJECT_ID,
      databaseId: TARGET_FIRESTORE_DATABASE_ID,
      credentialSource,
      checks,
      details,
      error: rawMessage,
      errorCode,
      diagnosticAdvice,
      timestamp,
    };
  }
}
