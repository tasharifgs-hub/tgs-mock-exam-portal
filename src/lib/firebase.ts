// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
// This was previously incorrect, causing all loading issues.
const firebaseConfig = {
  "projectId": "studio-1947367520-7f506",
  "appId": "1:388076886837:web:193696ea9e27883d2d8a7c",
  "apiKey": "AIzaSyDDTy-punuRvgVioKUPyzzl6w53cZJ8tnc",
  "authDomain": "studio-1947367520-7f506.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "388076886837"
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
