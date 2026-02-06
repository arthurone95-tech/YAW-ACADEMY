// ============================================
// FIREBASE CONFIGURATION - UPDATED
// ============================================
// PASTE YOUR FIREBASE CONFIG HERE
// Replace all values with your actual Firebase config
// ============================================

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
// FIREBASE AUTH SETTINGS
// ============================================

// Configure password reset settings (optional)
// Firebase handles this automatically with default settings

// ============================================
// FIREBASE FIRESTORE SETTINGS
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
// HELPER FUNCTIONS (will use later)
// ============================================

// Note: Moved showMessage function to auth.js to avoid duplication
// This file now only contains Firebase configuration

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

// ============================================
// RESULTS MANAGEMENT SYSTEM - DATABASE STRUCTURE
// ============================================
// Add these Firestore collections for results

// RESULTS COLLECTION STRUCTURE:
// collection: results
// document ID: auto-generated
// fields:
// - studentId: string (student's UID)
// - studentName: string (full name)
// - studentClass: string (current class: creche, nursery1, nursery2, kg1, kg2, etc.)
// - academicYear: string (e.g., "2024-2025")
// - term: string ("Term 1", "Term 2", "Term 3")
// - subjects: array of objects (subject data)
// - attendance: number
// - totalDays: number
// - conduct: string
// - attitude: string 
// - interest: string
// - teacherRemarks: string
// - headTeacherRemarks: string
// - promotedTo: string
// - bills: object (school fees, arrears, etc.)
// - createdBy: string (teacher UID)
// - createdAt: timestamp
// - updatedAt: timestamp

// SUBJECT STRUCTURE (for Primary/JHS):
// {
//   name: "English Language",
//   classScore: 45,
//   examScore: 48,
//   totalScore: 93,
//   position: 5,
//   remarks: "High Proficiency"
// }

// SUBJECT STRUCTURE (for Early Years - Nursery 1/2, KG 1/2):
// {
//   name: "Language Arts",
//   grade: "VG" // VG, G, NH
// }

// SUBJECT STRUCTURE (for Creche):
// {
//   name: "Fine Motor Skills",
//   grade: "VG" // VG, G, NH
// }

// BILLS STRUCTURE:
// {
//   schoolFees: 500,
//   arrears: 0,
//   motivationalFees: 50,
//   maintenanceFees: 30,
//   firstAid: 20,
//   total: 600
// }

// ============================================
// HELPER FUNCTIONS FOR RESULTS
// ============================================

// Get subjects based on class level - UPDATED with new class structure
function getSubjectsForClass(studentClass) {
    const subjects = {
        // Creche subjects (developmental criteria) - WITH HEADINGS AND DOTS
        creche: [
            // PRACTICAL
            "PRACTICAL", // HEADING - not a selectable item
            "Fine Motor Skills", "Care of Others", "Care of Environment", 
            "Grace Courtesy and Component",
            
            // HEALTH
            "HEALTH", // HEADING - not a selectable item
            "Wears Clean Clothes", "Good Control of Bladder", 
            "Attends Toilet at Acceptable Places and Times",
            "Eats Tidily and Independently", "Washes and Cleans Hands",
            
            // EMOTION AND SOCIAL DEVELOPMENT
            "EMOTION AND SOCIAL DEVELOPMENT", // HEADING - not a selectable item
            "Remains Cheerful", "Mixes With Others and Show Co-Operation",
            "Shows Confidence During Different Situations", "Shows Aggression",
            "Takes Responsibility and Indicates Self-Discipline",
            
            // COGNITIVE AND LANGUAGE DEVELOPMENT
            "COGNITIVE AND LANGUAGE DEVELOPMENT", // HEADING - not a selectable item
            "Concentration-Follows Activity to Conclusion",
            "Can Recite Rhymes and Recall Stories", "Tell Name, Sex, Age and Common Objects",
            "Solves Simple Puzzles", "Can compare Lengths and Heights",
            "Can Identify and Pair Objects That Are The Same",
            "Scribbles and Write the Numerals from .............To ............",
            "Scribble / Write Letters of The Alphabets", "Describe Pictures",
            "Can Count from ...........To.....", 
            "Sorts and Group Objects According to Colour, Size, Texture, Shapes, Kinds, Etc.",
            
            // MUSIC, ART AND CREATIVITY
            "MUSIC, ART AND CREATIVITY", // HEADING - not a selectable item
            "Enjoys Music, Dancing Dramatization, Modeling and Moulding",
            "Can Draw Man With Three Parts and Enjoys Colouring",
            
            // ENVIRONMENTAL STUDIES (ORAL)
            "ENVIRONMENTAL STUDIES (ORAL)", // HEADING - not a selectable item
            "Can Mention Sources of Water", "Can Mention Uses of Water",
            "Can Mention Items Used for Keeping the Environment Clean",
            "Can Identify Parts of The Body", "Can State Some Functions of The Parts of The Body"
        ],
        
        // Nursery 1 subjects - UPDATED
        nursery1: [
            "Language Arts",
            "Numeracy", 
            "Creative Arts",
            "Physical Development",
            "Environmental Studies",
            "Social Skills",
            "Music & Movement"
        ],
        
        // Nursery 2 subjects - UPDATED
        nursery2: [
            "Language Arts",
            "Numeracy",
            "Creative Arts",
            "Physical Development",
            "Environmental Studies",
            "Social Skills",
            "Music & Movement"
        ],
        
        // Kindergarten 1 subjects - UPDATED
        kg1: [
            "English Language",
            "Mathematics",
            "Science",
            "Creative Arts",
            "Our World Our People",
            "Physical Education",
            "Ghanaian Language"
        ],
        
        // Kindergarten 2 subjects - UPDATED
        kg2: [
            "English Language",
            "Mathematics",
            "Science",
            "Creative Arts",
            "Our World Our People",
            "Physical Education",
            "Ghanaian Language",
            "Religious & Moral Education"
        ],
        
        // Primary School subjects (Basic 1-6)
        basic1: primarySubjects(),
        basic2: primarySubjects(),
        basic3: primarySubjects(),
        basic4: primarySubjects(),
        basic5: primarySubjects(),
        basic6: primarySubjects(),
        
        // JHS subjects (Basic 7-9)
        jhs1: jhsSubjects(),
        jhs2: jhsSubjects(),
        jhs3: jhsSubjects()
    };
    
    return subjects[studentClass] || primarySubjects();
}

// Function to map display names to database names (for backward compatibility)
function getDisplayNameToDbNameMapping() {
    return {
        // Map new display names to old database names
        "Scribbles and Write the Numerals from .............To ............": "Scribbles and Write the Numerals",
        "Can Count from ...........To.....": "Can Count",
        "Sorts and Group Objects According to Colour, Size, Texture, Shapes, Kinds, Etc.": "Sorts and Group Objects"
    };
}

// Function to map database names to display names
function getDbNameToDisplayNameMapping() {
    return {
        // Map old database names to new display names
        "Scribbles and Write the Numerals": "Scribbles and Write the Numerals from .............To ............",
        "Can Count": "Can Count from ...........To.....",
        "Sorts and Group Objects": "Sorts and Group Objects According to Colour, Size, Texture, Shapes, Kinds, Etc."
    };
}

// Convert display name to database name (for saving data)
function displayNameToDbName(displayName) {
    const mapping = getDisplayNameToDbNameMapping();
    return mapping[displayName] || displayName;
}

// Convert database name to display name (for showing data)
function dbNameToDisplayName(dbName) {
    const mapping = getDbNameToDisplayNameMapping();
    return mapping[dbName] || dbName;
}

function primarySubjects() {
    return [
        "ENGLISH LANGUAGE", "MATHEMATICS", "UCMAS", "INTEGRATED SCIENCE",
        "OUR WORLD OUR PEOPLE", "HISTORY", "CREATIVE ARTS", 
        "RELIGIOUS & MORAL EDU.", "COMPUTING", "GHANAIAN LANGUAGE",
        "FRENCH", "PHYSICAL EDUCATION (P.E)"
    ];
}

function jhsSubjects() {
    return [
        "ENGLISH LANGUAGE", "MATHEMATICS", "UCMAS", "INTEGRATED SCIENCE",
        "CAREER TECHNOLOGY", "SOCIAL STUDIES", "CREATIVE ARTS",
        "RELIGIOUS & MORAL EDU.", "COMPUTING", "GHANAIAN LANGUAGE",
        "FRENCH", "PHYSICAL EDUCATION (P.E)"
    ];
}

// Check if an item is a heading (for creche subjects)
function isHeading(item) {
    const headings = [
        "PRACTICAL",
        "HEALTH", 
        "EMOTION AND SOCIAL DEVELOPMENT",
        "COGNITIVE AND LANGUAGE DEVELOPMENT",
        "MUSIC, ART AND CREATIVITY",
        "ENVIRONMENTAL STUDIES (ORAL)"
    ];
    return headings.includes(item);
}

// NEW: Check if class is early years (Nursery 1/2, KG 1/2)
function isEarlyYearsClass(className) {
    return ['nursery1', 'nursery2', 'kg1', 'kg2'].includes(className);
}

// NEW: Check if class is Creche
function isCrecheClass(className) {
    return className === 'creche';
}

// NEW: Check if class is Primary (Basic 1-6)
function isPrimaryClass(className) {
    return className.startsWith('basic');
}

// NEW: Check if class is JHS
function isJHSClass(className) {
    return className.startsWith('jhs');
}

// Calculate remarks based on score - UPDATED WITH NEW GRADING SYSTEM
function getRemarksForScore(score) {
    if (score >= 80) return "High Proficiency";
    if (score >= 70) return "Proficient";
    if (score >= 50) return "Approaching Proficient"; // Changed from "Approaching Proficiency"
    if (score >= 41) return "Emerging";
    return "Emerging"; // For scores 0-40%
}

// Calculate grade for Creche and Early Years
function getGradeForScore(value) {
    if (value >= 2) return "VG";
    if (value >= 1) return "G";
    return "NH";
}

// Calculate total score
function calculateTotalScore(classScore, examScore) {
    return Math.round(classScore + examScore);
}

// Export functions
window.getSubjectsForClass = getSubjectsForClass;
window.getRemarksForScore = getRemarksForScore;
window.getGradeForScore = getGradeForScore;
window.calculateTotalScore = calculateTotalScore;
window.isHeading = isHeading;
window.displayNameToDbName = displayNameToDbName;
window.dbNameToDisplayName = dbNameToDisplayName;

// NEW: Export helper functions for class type checking
window.isEarlyYearsClass = isEarlyYearsClass;
window.isCrecheClass = isCrecheClass;
window.isPrimaryClass = isPrimaryClass;
window.isJHSClass = isJHSClass;