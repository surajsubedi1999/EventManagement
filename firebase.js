import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBfDROJcFNxLmA86qM3tMNPbAHsSSGjYvM",
  authDomain: "event-management-babb9.firebaseapp.com",
  projectId: "event-management-babb9",
  storageBucket: "event-management-babb9.firebasestorage.app",
  messagingSenderId: "1093487757958",
  appId: "1:1093487757958:web:302db859e45bcc15cadf07"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Test connection
console.log("Firebase initialized with project:", firebaseConfig.projectId);

export { auth, db, storage };