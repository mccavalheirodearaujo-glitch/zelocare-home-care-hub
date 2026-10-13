import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBwPoLGgvhRlSHm7TwfHuL9R6OGsb8XV5k",
  authDomain: "zelocare-4b2b7.firebaseapp.com",
  projectId: "zelocare-4b2b7",
  storageBucket: "zelocare-4b2b7.firebasestorage.app",
  messagingSenderId: "140048743541",
  appId: "1:140048743541:web:0935800c424f9ec1a00c3c",
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
