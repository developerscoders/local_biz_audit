import { runFirestoreHealthCheck } from '../services/firestoreHealth.js';

async function main() {
  console.log('='.repeat(78));
  console.log('LocalBiz Audit — Firebase Cloud Firestore Connectivity & Security Diagnostics');
  console.log('='.repeat(78));

  try {
    const report = await runFirestoreHealthCheck();

    console.log(`Timestamp:        ${report.timestamp}`);
    console.log(`Target Project:   ${report.projectId}`);
    console.log(`Target Database:  ${report.databaseId}`);
    console.log(`Credential Mode:  ${report.credentialSource}`);
    console.log('-'.repeat(78));
    console.log(`[1/4] Admin SDK Initialization:     ${report.checks.adminAppInitialized ? '✓ PASSED' : '✗ FAILED'}`);
    console.log(`[2/4] Product Catalog Read:         ${report.checks.productCatalogAccessible ? '✓ PASSED' : '✗ FAILED'}`);
    console.log(`[3/4] Diagnostic Write / Readback:  ${report.checks.writeDiagnosticDoc && report.checks.readDiagnosticDoc ? '✓ PASSED' : '✗ FAILED'}`);
    console.log(`[4/4] Diagnostic Cleanup:           ${report.checks.cleanupDiagnosticDoc ? '✓ PASSED' : '✗ FAILED'}`);
    console.log('-'.repeat(78));

    if (report.details?.knownProductFound) {
      console.log(`Product Verified: '${report.details.productId}' found (${report.details.productPriceFormatted})`);
    }

    if (report.status === 'healthy') {
      console.log('\n[RESULT] ✓ Cloud Firestore is AUTHORITATIVE and FULLY CONNECTED.');
      console.log('All order, payment, subscription, entitlement, and product records will persist directly to Cloud Firestore.');
      console.log('='.repeat(78));
      process.exit(0);
    } else {
      console.error('\n[RESULT] ✗ Cloud Firestore is UNHEALTHY or UNREACHABLE.');
      console.error(`Error Code:       ${report.errorCode}`);
      console.error(`Error Message:    ${report.error}`);
      console.error(`\nActionable Advice:\n${report.diagnosticAdvice}`);
      console.log('='.repeat(78));
      process.exit(1);
    }
  } catch (err: unknown) {
    console.error('\n[UNEXPECTED ERROR] Diagnostics script threw an unhandled exception:', err);
    console.log('='.repeat(78));
    process.exit(1);
  }
}

main();
