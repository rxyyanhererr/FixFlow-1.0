import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  initializeFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  addDoc,
  query,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import firebaseConfigFromJson from '../../firebase-applet-config.json';
import { UserAccount, Issue, Announcement } from '../types';

// Use environment variables if present (e.g. on Vercel), otherwise fall back to the config JSON file
const metaEnv = (import.meta as any).env || {};
const firebaseConfig = {
  apiKey: (metaEnv.VITE_FIREBASE_API_KEY as string) || firebaseConfigFromJson.apiKey,
  authDomain: (metaEnv.VITE_FIREBASE_AUTH_DOMAIN as string) || firebaseConfigFromJson.authDomain,
  projectId: (metaEnv.VITE_FIREBASE_PROJECT_ID as string) || firebaseConfigFromJson.projectId,
  storageBucket: (metaEnv.VITE_FIREBASE_STORAGE_BUCKET as string) || firebaseConfigFromJson.storageBucket,
  messagingSenderId: (metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID as string) || firebaseConfigFromJson.messagingSenderId,
  appId: (metaEnv.VITE_FIREBASE_APP_ID as string) || firebaseConfigFromJson.appId,
  firestoreDatabaseId: (metaEnv.VITE_FIREBASE_FIRESTORE_DATABASE_ID as string) || firebaseConfigFromJson.firestoreDatabaseId || "",
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Auth
export const auth = getAuth(app);

// Initialize Firestore with experimentalForceLongPolling to bypass iframe/sandboxed environment WebSocket blocks
export const db = firebaseConfig.firestoreDatabaseId 
  ? initializeFirestore(app, { experimentalForceLongPolling: true }, firebaseConfig.firestoreDatabaseId)
  : initializeFirestore(app, { experimentalForceLongPolling: true });

// Collection helper names
export const COLLECTIONS = {
  ACCOUNTS: 'accounts',
  ISSUES: 'issues',
  ANNOUNCEMENTS: 'announcements',
  CHAT_MESSAGES: 'chat_messages',
  APP_SETTINGS: 'app_settings'
};

// Interface for Realtime Chat Messages
export interface ChatMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  message: string;
  timestamp: string; // ISO string
}

// Interface for App settings
export interface AppSettings {
  id: string;
  logoUrl: string;
  themeColor: 'emerald' | 'teal' | 'indigo' | 'violet' | 'amber' | 'rose' | 'blue';
  logoBase64?: string;
}

// Seed helper: check if accounts are empty and populate with default presets
export async function seedDatabaseIfEmpty(
  defaultAccounts: UserAccount[],
  defaultIssues: Issue[],
  defaultAnnouncements: Announcement[]
) {
  try {
    const accSnapshot = await getDocs(collection(db, COLLECTIONS.ACCOUNTS));
    if (accSnapshot.empty) {
      console.log('Seeding default accounts to Firebase...');
      for (const account of defaultAccounts) {
        await setDoc(doc(db, COLLECTIONS.ACCOUNTS, account.id), account);
      }
    }

    const issueSnapshot = await getDocs(collection(db, COLLECTIONS.ISSUES));
    if (issueSnapshot.empty) {
      console.log('Seeding default issues to Firebase...');
      for (const issue of defaultIssues) {
        await setDoc(doc(db, COLLECTIONS.ISSUES, issue.id), issue);
      }
    }

    const annSnapshot = await getDocs(collection(db, COLLECTIONS.ANNOUNCEMENTS));
    if (annSnapshot.empty) {
      console.log('Seeding default announcements to Firebase...');
      for (const ann of defaultAnnouncements) {
        await setDoc(doc(db, COLLECTIONS.ANNOUNCEMENTS, ann.id), ann);
      }
    }

    const settingsDocRef = doc(db, COLLECTIONS.APP_SETTINGS, 'global');
    const settingsDoc = await getDoc(settingsDocRef);
    if (!settingsDoc.exists()) {
      await setDoc(settingsDocRef, {
        id: 'global',
        logoUrl: 'https://chatgpt.com/backend-api/estuary/content?id=file_00000000ecf871fa82b2e38f4d3746a1&ts=495499&p=fs&cid=1&sig=28de1d38bf314aeb84f1fa1d5028325e277731ddc45e7bdabc667026c78e1f5f&v=0',
        themeColor: 'emerald'
      });
    }
  } catch (err) {
    console.error('Error seeding database:', err);
    handleFirestoreError(err, OperationType.WRITE, 'seeding');
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
