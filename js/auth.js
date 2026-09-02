// ============================================
// AUTHENTICATION LOGIC
// ============================================
// This file handles login, logout, and user authentication
// ============================================

// DOM Elements (for login page)
let loginForm, forgotPasswordForm, loginStatus, resetStatus;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Get form elements if they exist on this page
    loginForm = document.getElementById('loginForm');
    forgotPasswordForm = document.getElementById('forgotPasswordForm');
    loginStatus = document.getElementById('loginStatus');
    resetStatus = document.getElementById('resetStatus');
    
    // Setup event listeners if we're on login page
    if (loginForm) {
        setupLoginForm();
    }
    
    // Check if user is already logged in
    checkLoginStatus();
});

// ============================================
// LOGIN FORM HANDLING
// ============================================

function setupLoginForm() {
    console.log('Setting up login form...');
    
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        console.log('Login form submitted');
        
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value.trim();
        const selectedRole = document.querySelector('.role-tab.active')?.getAttribute('data-role') || 'student';
        
        // Validate inputs
        if (!email || !password) {
            showMessage('Please enter both email and password.', 'error');
            return;
        }
        
        // Show loading state
        const loginBtn = document.querySelector('.btn-login');
        const originalText = loginBtn.innerHTML;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';
        loginBtn.disabled = true;
        
        // Remember me: keep the session after the browser closes, otherwise
        // keep it only for the current browser session (default behavior is LOCAL)
        const rememberMe = document.getElementById('rememberMe') ? document.getElementById('rememberMe').checked : true;
        try {
            await auth.setPersistence(rememberMe
                ? firebase.auth.Auth.Persistence.LOCAL
                : firebase.auth.Auth.Persistence.SESSION);
        } catch (persistenceError) {
            console.warn('Could not set login persistence:', persistenceError.message);
        }
        
        try {
            // Sign in with Firebase
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Get user role from Firestore
            const userDoc = await db.collection('users').doc(user.uid).get();
            
            if (userDoc.exists) {
                const userData = userDoc.data();
                const userRole = userData.role || 'student';
                
                // Block sign-in for deactivated accounts
                if (userData.isActive === false) {
                    showMessage('This account has been deactivated. Please contact the school administration.', 'error');
                    await auth.signOut();
                    loginBtn.innerHTML = originalText;
                    loginBtn.disabled = false;
                    return;
                }
                
                // Check if selected role matches user's actual role
                if (userRole !== selectedRole) {
                    showMessage(`Please login as ${userRole}. You selected ${selectedRole}.`, 'error');
                    await auth.signOut();
                    loginBtn.innerHTML = originalText;
                    loginBtn.disabled = false;
                    return;
                }
                
                // Login successful - redirect to dashboard
                console.log('Login successful for user:', user.email, 'Role:', userRole);
                showMessage('Login successful! Redirecting...', 'success');
                
                // Store user info in localStorage for quick access
                localStorage.setItem('user', JSON.stringify({
                    uid: user.uid,
                    email: user.email,
                    role: userRole,
                    name: userData.name || user.email
                }));

                console.log('Redirecting to:', userRole + '-dashboard.html');
                
                // Redirect based on role
                setTimeout(() => {
                    switch(userRole) {
                        case 'admin':
                            window.location.href = 'admin-dashboard.html';
                            break;
                        case 'teacher':
                            window.location.href = 'teacher-dashboard.html';
                            break;
                        case 'student':
                            window.location.href = 'student-dashboard.html';
                            break;
                        default:
                            window.location.href = 'index.html';
                    }
                }, 1500);
                
            } else {
                // User document doesn't exist in Firestore
                showMessage('User account not properly set up. Please contact administrator.', 'error');
                await auth.signOut();
                loginBtn.innerHTML = originalText;
                loginBtn.disabled = false;
            }
            
        } catch (error) {
            // Handle login errors
            loginBtn.innerHTML = originalText;
            loginBtn.disabled = false;
            
            let errorMessage = 'Login failed. ';
            
            switch(error.code) {
                case 'auth/invalid-email':
                    errorMessage += 'Invalid email address.';
                    break;
                case 'auth/user-disabled':
                    errorMessage += 'This account has been disabled.';
                    break;
                case 'auth/user-not-found':
                    errorMessage += 'No account found with this email.';
                    break;
                case 'auth/wrong-password':
                    errorMessage += 'Incorrect password.';
                    break;
                case 'auth/too-many-requests':
                    errorMessage += 'Too many failed attempts. Try again later or reset password.';
                    break;
                default:
                    errorMessage += error.message;
            }
            
            showMessage(errorMessage, 'error');
        }
    });
    
    // FORGOT PASSWORD FORM - IMPROVED VERSION
    if (forgotPasswordForm) {
        forgotPasswordForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('resetEmail').value.trim();
            
            if (!email) {
                showMessage('Please enter your email address.', 'error', resetStatus);
                return;
            }
            
            if (!AppUtils.validateEmail(email)) {
                showMessage('Please enter a valid email address.', 'error', resetStatus);
                return;
            }
            
            // Show loading state
            const resetBtn = this.querySelector('.btn-primary');
            const originalText = resetBtn.innerHTML;
            resetBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
            resetBtn.disabled = true;
            
            try {
                // Send password reset email using Firebase
                await auth.sendPasswordResetEmail(email);
                
                // Success message
                showMessage(`
                    <strong>Password reset email sent!</strong><br>
                    Check your inbox (and spam folder) for the reset link.<br>
                    <small>The link will expire in 1 hour.</small>
                `, 'success', resetStatus);
                
                // Clear the email field
                document.getElementById('resetEmail').value = '';
                
                // Show additional instructions
                const statusDiv = document.getElementById('resetStatus');
                const instructions = document.createElement('div');
                instructions.className = 'message info';
                instructions.innerHTML = `
                    <i class="fas fa-info-circle"></i>
                    <span>
                        <strong>What to do next:</strong><br>
                        1. Check your email for the reset link<br>
                        2. Click the link in the email<br>
                        3. Create a new password<br>
                        4. Return here to login with your new password
                    </span>
                `;
                statusDiv.appendChild(instructions);
                
                // Auto switch back to login after 5 seconds
                setTimeout(() => {
                    document.getElementById('forgotPasswordForm').style.display = 'none';
                    document.getElementById('loginForm').style.display = 'block';
                    // Clear messages
                    resetStatus.innerHTML = '';
                }, 5000);
                
            } catch (error) {
                // Handle errors
                let errorMessage = 'Failed to send reset email. ';
                
                switch(error.code) {
                    case 'auth/user-not-found':
                        errorMessage = 'No account found with this email address.';
                        break;
                    case 'auth/invalid-email':
                        errorMessage = 'Invalid email address format.';
                        break;
                    case 'auth/too-many-requests':
                        errorMessage = 'Too many attempts. Please try again later.';
                        break;
                    case 'auth/operation-not-allowed':
                        errorMessage = 'Password reset is not enabled. Please contact administrator.';
                        break;
                    default:
                        errorMessage += error.message;
                }
                
                showMessage(errorMessage, 'error', resetStatus);
                
            } finally {
                // Reset button state
                resetBtn.innerHTML = originalText;
                resetBtn.disabled = false;
            }
        });
    }
}

// ============================================
// LOGIN STATUS CHECK - FIXED VERSION
// ============================================

async function checkLoginStatus() {
    console.log('checkLoginStatus called');
    
    auth.onAuthStateChanged(async (user) => {
        console.log('Auth state changed. User:', user ? user.email : 'No user');
        
        if (user) {
            // User is signed in
            console.log('User is logged in:', user.email);
            
            // Get current page
            const currentPage = window.location.pathname.split('/').pop();
            console.log('Current page:', currentPage);
            
            // Check if we're on login page
            if (currentPage === 'login.html' || currentPage === '') {
                console.log('On login page while logged in, checking role...');
                
                // Get user role and redirect to appropriate dashboard
                try {
                    const userDoc = await db.collection('users').doc(user.uid).get();
                    if (userDoc.exists) {
                        const userData = userDoc.data();
                        const userRole = userData.role || 'student';
                        
                        // Deactivated accounts must not auto-redirect into the portal
                        if (userData.isActive === false) {
                            console.log('Deactivated account attempted to enter portal, signing out');
                            await auth.signOut();
                            return;
                        }
                        
                        console.log('User role from Firestore:', userRole);
                        
                        // Store user info
                        localStorage.setItem('user', JSON.stringify({
                            uid: user.uid,
                            email: user.email,
                            role: userRole,
                            name: userData.name || user.email
                        }));
                        
                        // Redirect to appropriate dashboard
                        switch(userRole) {
                            case 'admin':
                                console.log('Redirecting admin to dashboard');
                                window.location.href = 'admin-dashboard.html';
                                break;
                            case 'teacher':
                                console.log('Redirecting teacher to dashboard');
                                window.location.href = 'teacher-dashboard.html';
                                break;
                            case 'student':
                                console.log('Redirecting student to dashboard');
                                window.location.href = 'student-dashboard.html';
                                break;
                            default:
                                console.log('Unknown role, staying on login');
                        }
                    }
                } catch (error) {
                    console.error('Error checking user role:', error);
                }
            }
            // If on a dashboard page, do nothing (let the dashboard handle it)
            else if (currentPage.includes('dashboard')) {
                console.log('On dashboard page, not redirecting');
            }
            // If on other pages (home, about, contact), do nothing
            else {
                console.log('On public page, staying put');
            }
        } else {
            // User is signed out
            console.log('User is logged out');
            
            // Get current page
            const currentPage = window.location.pathname.split('/').pop();
            console.log('Current page when logged out:', currentPage);
            
            // Check if we're on a protected dashboard page
            if (currentPage.includes('dashboard')) {
                console.log('On dashboard while logged out, redirecting to login');
                // Redirect to login if trying to access dashboard while logged out
                window.location.href = 'login.html';
            } else {
                console.log('On public page while logged out, staying');
            }
        }
    });
}

// ============================================
// LOGOUT FUNCTION
// ============================================

async function logoutUser() {
    try {
        await auth.signOut();
        localStorage.removeItem('user');
        showMessage('Logged out successfully.', 'success');
        
        // Redirect to home page after logout
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
        
    } catch (error) {
        showMessage('Error logging out: ' + error.message, 'error');
    }
}

// ============================================
// CREATE USER ACCOUNT (For Admin Use)
// ============================================
// This function will be used by admin to create new user accounts

async function createUserAccount(email, password, role, userData = {}) {
    try {
        // Create user in Firebase Authentication
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        // Add additional user data to Firestore
        await db.collection('users').doc(user.uid).set({
            email: email,
            role: role,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            ...userData
        });
        
        // Send password reset email so user can set their own password
        await auth.sendPasswordResetEmail(email);
        
        return { success: true, userId: user.uid };
        
    } catch (error) {
        console.error('Error creating user:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// GET CURRENT USER INFO
// ============================================

function getCurrentUser() {
    const user = auth.currentUser;
    if (user) {
        return {
            uid: user.uid,
            email: user.email,
            // Additional data will come from Firestore
        };
    }
    return null;
}

// ============================================
// GET USER ROLE
// ============================================

async function getUserRole(uid) {
    try {
        const userDoc = await db.collection('users').doc(uid).get();
        if (userDoc.exists) {
            return userDoc.data().role;
        }
        return null;
    } catch (error) {
        console.error('Error getting user role:', error);
        return null;
    }
}

// ============================================
// CHECK PERMISSION - FIXED VERSION
// ============================================
// Use this to protect pages based on user role

async function requireRole(requiredRole) {
    return new Promise(async (resolve) => {
        const user = auth.currentUser;
        
        if (!user) {
            console.log('No user found, redirecting to login');
            window.location.href = 'login.html';
            resolve(false);
            return;
        }
        
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            
            if (!userDoc.exists) {
                console.log('User document not found in Firestore');
                window.location.href = 'login.html';
                resolve(false);
                return;
            }
            
            const userRole = userDoc.data().role;
            console.log('User role:', userRole, 'Required role:', requiredRole);
            
            // Deactivated accounts are not allowed into the portal
            if (userDoc.data().isActive === false) {
                console.log('Deactivated account, signing out');
                await auth.signOut();
                window.location.href = 'login.html';
                resolve(false);
                return;
            }
            
            if (userRole !== requiredRole) {
                console.log('Role mismatch, redirecting to appropriate dashboard');
                // User doesn't have required role - redirect to their dashboard
                switch(userRole) {
                    case 'admin':
                        window.location.href = 'admin-dashboard.html';
                        break;
                    case 'teacher':
                        window.location.href = 'teacher-dashboard.html';
                        break;
                    case 'student':
                        window.location.href = 'student-dashboard.html';
                        break;
                    default:
                        window.location.href = 'index.html';
                }
                resolve(false);
                return;
            }
            
            console.log('Role check passed');
            resolve(true);
            
        } catch (error) {
            console.error('Error checking permission:', error);
            window.location.href = 'login.html';
            resolve(false);
        }
    });
}

// ============================================
// PASSWORD RESET FUNCTION (Direct call if needed)
// ============================================

async function sendPasswordReset(email) {
    try {
        await auth.sendPasswordResetEmail(email);
        return { success: true, message: 'Password reset email sent successfully' };
    } catch (error) {
        console.error('Password reset error:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function showMessage(message, type = 'error', container = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()" class="message-close"><i class="fas fa-times"></i></button>
    `;
    
    // Add to specific container or default location
    if (container) {
        container.innerHTML = '';
        container.appendChild(messageDiv);
    } else {
        const messagesContainer = document.getElementById('messages');
        if (messagesContainer) {
            messagesContainer.prepend(messageDiv);
        } else {
            // Create messages container if it doesn't exist
            const container = document.createElement('div');
            container.id = 'messages';
            document.body.prepend(container);
            container.appendChild(messageDiv);
        }
    }
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (messageDiv.parentElement) {
            messageDiv.remove();
        }
    }, 5000);
}

// ============================================
// EXPORT FUNCTIONS FOR USE IN OTHER FILES
// ============================================
// Make functions available globally
window.logoutUser = logoutUser;
window.getCurrentUser = getCurrentUser;
window.requireRole = requireRole;
window.showMessage = showMessage;
window.sendPasswordReset = sendPasswordReset;