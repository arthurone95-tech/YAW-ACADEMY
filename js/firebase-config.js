// ============================================
// FIREBASE CONFIGURATION - UPDATED
// ============================================
// This file initializes Firebase and exposes the `auth` and `db` services.
// Shared school-data definitions (class levels, promotion flow, subjects,
// grading) live in js/school-data.js.

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC2MCUR870ePm1pkm8FsfgwzuDPYPbLRus",
  authDomain: "nanayawacademy.firebaseapp.com",
  projectId: "nanayawacademy",
  storageBucket: "nanayawacademy.firebasestorage.app",
  messagingSenderId: "981064734872",
  appId: "1:981064734872:web:7b8d285e16676ee8f658ed"
};

// Initialize Firebase
const app = firebase.initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
const auth = firebase.auth();

// Initialize Cloud Firestore and get a reference to the service
const db = firebase.firestore();

// ============================================
// FIRESTORE SETTINGS
// ============================================

// Enable offline persistence (optional - for better UX)
db.enablePersistence()
  .catch((err) => {
    if (err.code == 'failed-precondition') {
      console.log('Multiple tabs open, persistence can only be enabled in one tab at a a time.');
    } else if (err.code == 'unimplemented') {
      console.log('The current browser doesn\'t support persistence');
    }
  });

// ============================================
// AUTH HELPERS
// ============================================

// Function to check if user is logged in and redirect
function checkAuth() {
  return new Promise((resolve) => {
    auth.onAuthStateChanged((user) => {
      resolve(user);
    });
  });
}

// Function to logout user (simplified version, main one is in auth.js)
async function logoutUserSimple() {
  try {
    await auth.signOut();
    window.location.href = "login.html";
  } catch (error) {
    console.error("Error logging out:", error);
  }
}