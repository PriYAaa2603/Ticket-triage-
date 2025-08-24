// API Base URL - Update this to your backend URL
const API_BASE_URL = 'http://localhost:5000/api';

// DOM Elements
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const logoutBtn = document.getElementById('logoutBtn');
const errorMessageEl = document.getElementById('errorMessage');
const successMessageEl = document.getElementById('successMessage');

// Show error message
function showError(message) {
    if (errorMessageEl) {
        errorMessageEl.textContent = message;
        errorMessageEl.style.display = 'block';
        
        // Hide error after 5 seconds
        setTimeout(() => {
            errorMessageEl.style.display = 'none';
        }, 5000);
    }
}

// Show success message
function showSuccess(message) {
    if (successMessageEl) {
        successMessageEl.textContent = message;
        successMessageEl.style.display = 'block';
        
        // Hide success after 5 seconds
        setTimeout(() => {
            successMessageEl.style.display = 'none';
        }, 5000);
    }
}

// Save user data to localStorage
function saveAuthData(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
}

// Clear user data from localStorage
function clearAuthData() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
}

// Check if user is authenticated
function isAuthenticated() {
    return localStorage.getItem('token') !== null;
}

// Get current user
function getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

// Get auth token
function getAuthToken() {
    return localStorage.getItem('token');
}

// Redirect to dashboard based on user role
function redirectToDashboard(role) {
    // For now, redirect to a single dashboard page
    // In a real app, you might have different dashboards for different roles
    window.location.href = 'dashboard.html';
}

// Handle login form submission
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const role = document.getElementById('role').value;
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password, role })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Login failed');
            }
            
            // Save token and user data
            saveAuthData(data.token, data.user);
            
            // Redirect to dashboard
            redirectToDashboard(data.user.role);
            
        } catch (error) {
            console.error('Login error:', error);
            showError(error.message || 'Login failed. Please check your credentials.');
        }
    });
}

// Handle registration form submission
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const role = document.getElementById('role').value;
        
        // Validate passwords match
        if (password !== confirmPassword) {
            showError('Passwords do not match');
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, password, role })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Registration failed');
            }
            
            // Show success message
            showSuccess('Registration successful! Redirecting to login...');
            
            // Redirect to login after 2 seconds
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            
        } catch (error) {
            console.error('Registration error:', error);
            showError(error.message || 'Registration failed. Please try again.');
        }
    });
}

// Handle logout
if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        clearAuthData();
        window.location.href = 'index.html';
    });
}

// Check authentication status on page load
document.addEventListener('DOMContentLoaded', () => {
    const currentUser = getCurrentUser();
    
    // If user is logged in and on auth pages, redirect to dashboard
    if ((window.location.pathname.includes('login.html') || 
         window.location.pathname.includes('register.html')) && 
        isAuthenticated()) {
        redirectToDashboard(currentUser.role);
    }
    
    // If user is not logged in and on protected pages, redirect to login
    if (window.location.pathname.includes('dashboard.html') && !isAuthenticated()) {
        window.location.href = 'login.html';
    }
    
    // Update UI based on authentication status
    updateAuthUI();
});

// Update UI based on authentication status
function updateAuthUI() {
    const currentUser = getCurrentUser();
    const userNameEl = document.getElementById('userName');
    const userRoleEl = document.getElementById('userRole');
    const adminNav = document.getElementById('adminNav');
    
    if (userNameEl && currentUser) {
        userNameEl.textContent = currentUser.name;
    }
    
    if (userRoleEl && currentUser) {
        // Format role for display (e.g., 'it_support' -> 'IT Support')
        const formattedRole = currentUser.role
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
        userRoleEl.textContent = formattedRole;
    }
    
    // Show/hide admin nav based on role
    if (adminNav && currentUser && currentUser.role === 'admin') {
        adminNav.style.display = 'block';
    }
}
