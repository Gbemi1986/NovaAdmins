// firebase/firebaseConfig.js
import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBGtZC2D1hBEdD53Tg2DEtNMV_P0SCToLA",
  authDomain: "novaapp-5ed02.firebaseapp.com",
  projectId: "novaapp-5ed02",
  storageBucket: "novaapp-5ed02.firebasestorage.app",
  messagingSenderId: "686116568202",
  appId: "1:686116568202:web:4e9814155b78dde24d0173"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Auth with AsyncStorage persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

// Initialize Firestore
export const db = getFirestore(app);

export default app;
