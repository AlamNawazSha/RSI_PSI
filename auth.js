/* =========================================================
   AUTH.JS — Firebase Authentication & Firestore User Module
   =========================================================
   Handles: Login, Signup, Logout, Auth State, Password Reset,
   User Profile Management (name, email, phone), Firestore CRUD
   ========================================================= */

// ─── Firebase Configuration ─────────────────────────────────
// ⚠️ REPLACE these with your Firebase project credentials
// Get them from: https://console.firebase.google.com → Project Settings
// const firebaseConfig = {
//   apiKey: "YOUR_API_KEY_HERE",
//   authDomain: "YOUR_PROJECT.firebaseapp.com",
//   projectId: "YOUR_PROJECT_ID",
//   storageBucket: "YOUR_PROJECT.appspot.com",
//   messagingSenderId: "YOUR_SENDER_ID",
//   appId: "YOUR_APP_ID"
// };

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD_fGXjelVr30vVE5gypDngyhQZDIjpsKA",
  authDomain: "rsi-psi.firebaseapp.com",
  projectId: "rsi-psi",
  storageBucket: "rsi-psi.firebasestorage.app",
  messagingSenderId: "513782517246",
  appId: "1:513782517246:web:8f2b026c546da5d8ce84af",
  measurementId: "G-18FCTDQL4R"
};

// ─── Initialize Firebase ────────────────────────────────────
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();




// ─── Auth State ─────────────────────────────────────────────
let currentUser = null;

// ─── Toast System ───────────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  // Auto-dismiss after 4s
  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ─── Loading Overlay ────────────────────────────────────────
function showLoading(text = 'Loading...') {
  const overlay = document.getElementById('loading-overlay');
  const loadingText = overlay.querySelector('.loading-text');
  if (loadingText) loadingText.textContent = text;
  overlay.classList.add('visible');
}

function hideLoading() {
  document.getElementById('loading-overlay').classList.remove('visible');
}

// ─── Auth State Observer ────────────────────────────────────
auth.onAuthStateChanged(async (user) => {
  hideLoading();

  if (user) {
    // User is logged in
    currentUser = user;

    // Fetch profile from Firestore
    try {
      const userDoc = await db.collection('users').doc(user.uid).get();
      let profile = {};
      if (userDoc.exists) {
        profile = userDoc.data();
      } else {
        // Create user profile in Firestore for new users (e.g. Google login)
        profile = {
          name: user.displayName || user.email.split('@')[0],
          email: user.email,
          phone: user.phoneNumber || '',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          assessmentsCompleted: 0
        };
        await db.collection('users').doc(user.uid).set(profile);
      }

      // Update header user badge
      const badge = document.getElementById('user-badge');
      const nameEl = document.getElementById('user-display-name');
      const avatarEl = document.getElementById('user-avatar-letter');

      const displayName = profile.name || user.displayName || user.email.split('@')[0];
      nameEl.textContent = displayName;
      avatarEl.textContent = displayName.charAt(0).toUpperCase();
      badge.classList.add('visible');
    } catch (e) {
      console.error('Error fetching or creating user profile:', e);
    }

    // Show dashboard, hide auth
    document.getElementById('auth-view').classList.remove('active');
    document.getElementById('home-view').classList.add('active');
    document.querySelector('header').style.display = '';
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('nav-home').classList.add('active');

  } else {
    // User is logged out
    currentUser = null;

    // Hide user badge
    const badge = document.getElementById('user-badge');
    if (badge) badge.classList.remove('visible');

    // Hide all views, show auth
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById('auth-view').classList.add('active');
    document.querySelector('header').style.display = 'none';
  }
});

// ─── Auth Tab Switching ─────────────────────────────────────
function initAuthUI() {
  const loginTab = document.getElementById('tab-login');
  const signupTab = document.getElementById('tab-signup');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');

  loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginForm.style.display = 'flex';
    signupForm.style.display = 'none';
    clearAuthErrors();
  });

  signupTab.addEventListener('click', () => {
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    signupForm.style.display = 'flex';
    loginForm.style.display = 'none';
    clearAuthErrors();
  });

  // Login form submit
  loginForm.addEventListener('submit', handleLogin);

  // Signup form submit
  signupForm.addEventListener('submit', handleSignup);

  // Forgot password
  document.getElementById('forgot-password-btn').addEventListener('click', handleForgotPassword);

  // Logout button
  document.getElementById('logout-btn').addEventListener('click', handleLogout);

  // User badge toggle behavior
  const badgeToggle = document.getElementById('user-badge');
  if (badgeToggle) {
    badgeToggle.addEventListener('click', (event) => {
      if (event.target.closest('#logout-btn')) return;
      badgeToggle.classList.toggle('expanded');
    });

    document.addEventListener('click', (event) => {
      if (!badgeToggle.contains(event.target)) {
        badgeToggle.classList.remove('expanded');
      }
    });
  }

  // Google Sign-in button
  const googleBtn = document.getElementById('google-signin-btn');
  if (googleBtn) {
    googleBtn.addEventListener('click', handleGoogleSignIn);
  }

  // Password strength indicator
  const signupPasswordInput = document.getElementById('signup-password');
  if (signupPasswordInput) {
    signupPasswordInput.addEventListener('input', updatePasswordStrength);
  }
}

// ─── Login Handler ──────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  clearAuthErrors();

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  // Validate
  if (!email) return showFieldError('login-email', 'Email is required');
  if (!isValidEmail(email)) return showFieldError('login-email', 'Enter a valid email');
  if (!password) return showFieldError('login-password', 'Password is required');

  // Submit
  const btn = document.getElementById('login-submit-btn');
  btn.classList.add('loading');
  btn.disabled = true;

  try {
    await auth.signInWithEmailAndPassword(email, password);
    showToast('Welcome back! 👋', 'success');
  } catch (error) {
    const msg = getAuthErrorMessage(error.code);
    showAuthBanner(msg);
    showToast(msg, 'error');
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ─── Google Login Handler ───────────────────────────────────
async function handleGoogleSignIn() {
  clearAuthErrors();
  showLoading('Connecting to Google...');

  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    await auth.signInWithPopup(provider);
    showToast('Welcome! 👋', 'success');
  } catch (error) {
    console.error('Google Sign-In Error:', error);
    const msg = getAuthErrorMessage(error.code);
    showAuthBanner(msg);
    showToast(msg, 'error');
  } finally {
    hideLoading();
  }
}

// ─── Signup Handler ─────────────────────────────────────────
async function handleSignup(e) {
  e.preventDefault();
  clearAuthErrors();

  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const phone = document.getElementById('signup-phone').value.trim();
  const password = document.getElementById('signup-password').value;
  const confirmPassword = document.getElementById('signup-confirm-password').value;

  // Validate
  if (!name) return showFieldError('signup-name', 'Full name is required');
  if (name.length < 2) return showFieldError('signup-name', 'Name must be at least 2 characters');
  if (!email) return showFieldError('signup-email', 'Email is required');
  if (!isValidEmail(email)) return showFieldError('signup-email', 'Enter a valid email');
  if (!phone) return showFieldError('signup-phone', 'Phone number is required');
  if (!isValidPhone(phone)) return showFieldError('signup-phone', 'Enter a valid phone number (10+ digits)');
  if (!password) return showFieldError('signup-password', 'Password is required');
  if (password.length < 6) return showFieldError('signup-password', 'Password must be at least 6 characters');
  if (password !== confirmPassword) return showFieldError('signup-confirm-password', 'Passwords do not match');

  // Submit
  const btn = document.getElementById('signup-submit-btn');
  btn.classList.add('loading');
  btn.disabled = true;

  try {
    // Create auth user
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;

    // Update display name
    await user.updateProfile({ displayName: name });

    // Save user profile to Firestore (including phone number)
    await db.collection('users').doc(user.uid).set({
      name: name,
      email: email,
      phone: phone,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      assessmentsCompleted: 0
    });

    showToast('Account created successfully! 🎉', 'success');
  } catch (error) {
    const msg = getAuthErrorMessage(error.code);
    showAuthBanner(msg);
    showToast(msg, 'error');
  } finally {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ─── Logout Handler ─────────────────────────────────────────
async function handleLogout() {
  try {
    await auth.signOut();
    showToast('Logged out successfully', 'info');
    // Reset quiz state
    if (typeof appState !== 'undefined') {
      appState.quizType = null;
      appState.currentIndex = 0;
      appState.answers = {};
      appState.isAnswered = false;
    }
  } catch (error) {
    showToast('Error logging out', 'error');
  }
}

// ─── Forgot Password ────────────────────────────────────────
async function handleForgotPassword(e) {
  if (e) e.preventDefault();
  clearAuthErrors();

  const emailInput = document.getElementById('login-email');
  if (!emailInput) {
    console.error('Forgot Password: email input field not found');
    return;
  }

  const email = emailInput.value.trim();

  if (!email) {
    showFieldError('login-email', 'Enter your email first, then click Forgot Password');
    showToast('Please enter your email address first', 'error');
    return;
  }

  if (!isValidEmail(email)) {
    showFieldError('login-email', 'Enter a valid email address');
    showToast('Invalid email address format', 'error');
    return;
  }

  showLoading('Sending password reset email...');

  try {
    console.log('Sending password reset email to:', email);
    await auth.sendPasswordResetEmail(email);
    showToast('Password reset email sent! Check your inbox 📧', 'success');
  } catch (error) {
    console.error('Password reset error:', error);
    const msg = getAuthErrorMessage(error.code);
    showFieldError('login-email', msg);
    showToast(msg, 'error');
  } finally {
    hideLoading();
  }
}

// ─── Save Assessment Results to Firestore ───────────────────
async function saveResultsToFirestore(type, scores, resultSummary) {
  if (!currentUser) return;

  try {
    // Save individual result
    await db.collection('users').doc(currentUser.uid)
      .collection('results').add({
        type: type,
        scores: scores,
        resultSummary: resultSummary,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });

    // Update assessment count
    await db.collection('users').doc(currentUser.uid).update({
      assessmentsCompleted: firebase.firestore.FieldValue.increment(1),
      [`lastResult_${type}`]: resultSummary,
      lastAssessmentDate: firebase.firestore.FieldValue.serverTimestamp()
    });

    showToast(`${type.toUpperCase()} results saved to your profile! 💾`, 'success');
  } catch (error) {
    console.error('Error saving results:', error);
    showToast('Could not save results to cloud. Results are still visible.', 'error');
  }
}

// ─── Validation Utilities ───────────────────────────────────
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  // Accept 10+ digits, optional + prefix, spaces/dashes allowed
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  return /^\+?\d{10,15}$/.test(cleaned);
}

// ─── Password Strength ─────────────────────────────────────
function updatePasswordStrength() {
  const password = document.getElementById('signup-password').value;
  const bars = document.querySelectorAll('.strength-bar');

  // Reset
  bars.forEach(b => b.className = 'strength-bar');

  if (password.length === 0) return;

  let strength = 0;
  if (password.length >= 6) strength++;
  if (password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)) strength++;
  if (password.length >= 10 && /[^A-Za-z0-9]/.test(password)) strength++;

  const levels = ['weak', 'medium', 'strong'];
  for (let i = 0; i < strength; i++) {
    if (bars[i]) bars[i].classList.add(levels[Math.min(i, 2)]);
  }
}

// ─── Error Display Utilities ────────────────────────────────
function showFieldError(inputId, message) {
  const input = document.getElementById(inputId);
  const errorEl = input.parentElement.querySelector('.form-error');

  input.classList.add('error');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.add('visible');
  }
}

function showAuthBanner(message) {
  const banner = document.getElementById('auth-error-banner');
  if (banner) {
    banner.querySelector('.error-text').textContent = message;
    banner.classList.add('visible');
  }
}

function clearAuthErrors() {
  // Clear all field errors
  document.querySelectorAll('.auth-card .form-group input').forEach(input => {
    input.classList.remove('error');
  });
  document.querySelectorAll('.auth-card .form-error').forEach(el => {
    el.classList.remove('visible');
    el.textContent = '';
  });
  // Clear banner
  const banner = document.getElementById('auth-error-banner');
  if (banner) banner.classList.remove('visible');
}

// ─── Auth Error Code → User-Friendly Messages ──────────────
function getAuthErrorMessage(code) {
  const messages = {
    'auth/user-not-found': 'No account found with this email. Please sign up.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/email-already-in-use': 'This email is already registered. Try logging in.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password must be at least 6 characters long.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Check your internet connection.',
    'auth/user-disabled': 'This account has been disabled. Contact support.',
    'auth/operation-not-allowed': 'Email/password sign-in is not enabled.',
    'auth/invalid-credential': 'Invalid credentials. Please check your email and password.',
  };
  return messages[code] || 'An unexpected error occurred. Please try again.';
}

// ─── Initialize on DOM Ready ────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initAuthUI();
});
