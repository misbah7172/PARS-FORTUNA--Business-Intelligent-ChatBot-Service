import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAFR3voJBKzoMy3M32edHUFdtPacmkIg_Y",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "pars-fortuna.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "pars-fortuna",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "pars-fortuna.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1009832468065",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1009832468065:web:22de510e536861665d5420",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-SM0Z22HR60",
};

// Initialize Firebase once
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export {
  app,
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type FirebaseUser,
};
