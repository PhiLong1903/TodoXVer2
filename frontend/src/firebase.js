import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  doc,
  getDocFromServer,
  initializeFirestore,
} from "firebase/firestore";
import fallbackConfig from "../../firebase-applet-config.json";

export const BOOTSTRAPPED_ADMIN_EMAIL = "longlong1234nt@gmail.com";

function readEnv(key) {
  const val = import.meta.env[key];
  return typeof val === "string" ? val.trim() : "";
}

function isValidDatabaseId(id) {
  if (!id || typeof id !== "string") return false;
  const trimmed = id.trim();
  if (trimmed === "(default)") return true;
  // Valid Firestore database IDs contain lowercase letters, digits, and hyphens (never an App ID with ':')
  return /^[a-z][a-z0-9-]{2,62}[a-z0-9]$/.test(trimmed);
}

const envConfig = {
  apiKey: readEnv("VITE_FIREBASE_API_KEY"),
  authDomain: readEnv("VITE_FIREBASE_AUTH_DOMAIN"),
  projectId: readEnv("VITE_FIREBASE_PROJECT_ID"),
  storageBucket: readEnv("VITE_FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: readEnv("VITE_FIREBASE_MESSAGING_SENDER_ID"),
  appId: readEnv("VITE_FIREBASE_APP_ID"),
};

const hasCompleteEnvConfig =
  Boolean(envConfig.apiKey) &&
  Boolean(envConfig.authDomain) &&
  Boolean(envConfig.projectId) &&
  Boolean(envConfig.storageBucket) &&
  Boolean(envConfig.messagingSenderId) &&
  Boolean(envConfig.appId);

const rawEnvDatabaseId = readEnv("VITE_FIREBASE_DATABASE_ID");

const envMixesFallbackProject =
  envConfig.projectId !== fallbackConfig.projectId &&
  (envConfig.authDomain === fallbackConfig.authDomain ||
    envConfig.storageBucket === fallbackConfig.storageBucket);

const envLooksConsistent =
  hasCompleteEnvConfig &&
  !envMixesFallbackProject &&
  envConfig.appId.includes(`:${envConfig.messagingSenderId}:`);

const useEnvConfig = envLooksConsistent;
const firebaseConfig = useEnvConfig
  ? envConfig
  : {
      apiKey: fallbackConfig.apiKey,
      authDomain: fallbackConfig.authDomain,
      projectId: fallbackConfig.projectId,
      storageBucket: fallbackConfig.storageBucket,
      messagingSenderId: fallbackConfig.messagingSenderId,
      appId: fallbackConfig.appId,
    };

const databaseId = useEnvConfig
  ? isValidDatabaseId(rawEnvDatabaseId)
    ? rawEnvDatabaseId
    : "(default)"
  : fallbackConfig.firestoreDatabaseId || "(default)";

export const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalAutoDetectLongPolling: true },
  databaseId
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("the client is offline")
    ) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

testConnection();
