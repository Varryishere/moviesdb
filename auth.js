// auth.js
// Handles frontend-only mock authentication via localStorage

const AUTH_KEY = 'cineverse_users';
const SESSION_KEY = 'cineverse_active_user';

let users = JSON.parse(localStorage.getItem(AUTH_KEY)) || {};
let activeUser = localStorage.getItem(SESSION_KEY);

function initAuth() {
    // If we're not on the login page and there is no active user, redirect to login
    const isLoginPage = window.location.pathname.includes('login.html');
    
    if (!activeUser && !isLoginPage) {
        window.location.href = 'login.html';
    }

    if (activeUser && isLoginPage) {
        window.location.href = 'index.html';
    }

    // Inject logout button if we are logged in and nav exists
    if (activeUser && !isLoginPage) {
        document.addEventListener('DOMContentLoaded', () => {
            const navContainer = document.querySelector('#navbar .flex.items-center.gap-4');
            if (navContainer) {
                const userHtml = `
                    <div class="hidden sm:flex items-center gap-3 ml-4 border-l border-white/10 pl-4">
                        <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-brand to-orange-400 flex items-center justify-center text-white font-bold text-sm shadow-lg">
                            ${activeUser.charAt(0).toUpperCase()}
                        </div>
                        <span class="text-sm font-semibold text-slate-300">${activeUser}</span>
                        <button onclick="logoutUser()" class="text-xs font-semibold text-brand hover:text-white bg-brand/10 hover:bg-brand px-3 py-1.5 rounded-full transition-colors border border-brand/20 ml-2">
                            Logout
                        </button>
                    </div>
                `;
                navContainer.insertAdjacentHTML('beforeend', userHtml);
            }
        });
    }
}

function registerUser(username, password) {
    if (users[username]) {
        return { success: false, message: "Username already exists." };
    }
    
    // Create new user profile
    users[username] = {
        password: password, // In a real app this is hashed, but for mock auth we store plaintext
        library: [],
        country: 'IN',
        sort: 'popularity.desc'
    };
    
    localStorage.setItem(AUTH_KEY, JSON.stringify(users));
    return { success: true };
}

function loginUser(username, password) {
    if (!users[username]) {
        return { success: false, message: "User not found." };
    }
    if (users[username].password !== password) {
        return { success: false, message: "Incorrect password." };
    }
    
    localStorage.setItem(SESSION_KEY, username);
    activeUser = username;
    return { success: true };
}

function logoutUser() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = 'login.html';
}

function getUserProfile() {
    if (!activeUser) return null;
    return users[activeUser];
}

function updateUserProfile(updates) {
    if (!activeUser) return;
    users[activeUser] = { ...users[activeUser], ...updates };
    localStorage.setItem(AUTH_KEY, JSON.stringify(users));
}

// Run auth check immediately
initAuth();
