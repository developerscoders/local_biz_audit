import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase.js';
import { AuditReport } from '../types/audit.js';

export interface SavedAuditSummary {
  id: string;
  userId: string;
  targetUrl: string;
  finalUrl: string;
  domain: string;
  overallScore: number;
  seoScore: number;
  performanceScore: number;
  securityMobileScore: number;
  stats: {
    passed: number;
    warnings: number;
    failed: number;
    total: number;
  };
  report: AuditReport;
  createdAt: string;
}

export async function saveAuditToFirestore(
  report: AuditReport,
  userId: string
): Promise<void> {
  const path = `audits/${report.id}`;
  try {
    const docRef = doc(db, 'audits', report.id);
    const data: SavedAuditSummary = {
      id: report.id,
      userId,
      targetUrl: report.targetUrl,
      finalUrl: report.finalUrl,
      domain: report.domain,
      overallScore: report.scores.overall,
      seoScore: report.scores.seo,
      performanceScore: report.scores.performance,
      securityMobileScore: report.scores.securityMobile,
      stats: {
        passed: report.stats.passed,
        warnings: report.stats.warnings,
        failed: report.stats.failed,
        total: report.stats.total,
      },
      report,
      createdAt: report.timestamp,
    };
    await setDoc(docRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserAudits(userId: string): Promise<SavedAuditSummary[]> {
  const path = 'audits';
  try {
    const q = query(collection(db, path), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const results: SavedAuditSummary[] = [];
    snapshot.forEach((docSnap) => {
      results.push(docSnap.data() as SavedAuditSummary);
    });
    // Sort newest first
    results.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

export async function deleteSavedAudit(auditId: string): Promise<void> {
  const path = `audits/${auditId}`;
  try {
    await deleteDoc(doc(db, 'audits', auditId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
