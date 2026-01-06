import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAkqamW8nlR9W4tkAWoFwzEJM1VL0_TbtU",
    appId: "1:697164584370:web:abb253b35021af4a3080ab",
    messagingSenderId: "697164584370",
    projectId: "ridemate-usm",
    authDomain: "ridemate-usm.firebaseapp.com",
    storageBucket: "ridemate-usm.firebasestorage.app",
    measurementId: "G-5X3D4BWCGG",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
