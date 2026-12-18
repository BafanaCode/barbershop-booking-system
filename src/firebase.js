// src/firebase.js
// Firebase is configured exclusively from REACT_APP_FIREBASE_* environment variables.
// Authentication uses browserSessionPersistence so sessions persist across refreshes
// within an active tab/session but do not silently carry over across new browser sessions.
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  browserSessionPersistence,
  getAuth,
  initializeAuth,
  setPersistence,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID,
};

const hasRequiredConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app = null;
let auth = null;
let db = null;
let storage = null;
let isFirebaseAvailable = false;

if (hasRequiredConfig) {
  try {
    const alreadyInitialized = getApps().length > 0;
    app = alreadyInitialized ? getApp() : initializeApp(firebaseConfig);

    if (alreadyInitialized) {
      auth = getAuth(app);
      setPersistence(auth, browserSessionPersistence).catch((err) => {
        console.warn("Could not enforce session persistence:", err);
      });
    } else {
      auth = initializeAuth(app, {
        persistence: browserSessionPersistence,
      });
    }

    db = getFirestore(app);
    storage = getStorage(app);
    isFirebaseAvailable = true;
  } catch (error) {
    console.error("Firebase initialization error:", error);
  }
} else {
  console.warn(
    "Firebase environment variables are missing. Compare .env with .env.example."
  );
}

export { auth, db, storage, isFirebaseAvailable };
