// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD8yRHELJt9DLMOIavgCO5wYsY3e3wKWKw",
  authDomain: "trackify-c0500.firebaseapp.com",
  projectId: "trackify-c0500",
  storageBucket: "trackify-c0500.firebasestorage.app",
  messagingSenderId: "262716259196",
  appId: "1:262716259196:web:9d9d54ab5e6d578734c2f9",
  measurementId: "G-V3DD7GHB2J"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize services
const auth = firebase.auth();
const db = firebase.firestore();