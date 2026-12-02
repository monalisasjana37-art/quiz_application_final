/*
  auth.js
  Shared helper for the account / login system and API communication.
  Include this on every page AFTER the page's own nav markup exists.

  - Uses a configured backend API (http://localhost:5000/api when running locally,
    or window.QUIZ_API_BASE_URL if set).
  - Automatically falls back to browser localStorage when deployed statically
    (e.g., GitHub Pages) or when the local backend is offline.
*/

const isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

const API_BASE_URL =
    window.QUIZ_API_BASE_URL ||
    (isLocalHost ? "http://localhost:5000/api" : null);

const LOCAL_USERS_KEY = "techquiz_local_users";
const LOCAL_SCORES_KEY = "techquiz_local_scores";

// Token / User Helpers

function getToken() {
    return localStorage.getItem("authToken");
}

function getUser() {
    const raw = localStorage.getItem("authUser");
    try {
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function saveSession(token, user) {
    localStorage.setItem("authToken", token);
    localStorage.setItem("authUser", JSON.stringify(user));

    if (user && user.name) {
        localStorage.setItem("playerName", user.name);
    }
}

function logout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    window.location.href = "index.html";
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Local Static Fallback Store (for GitHub Pages / offline mode)

function readStore(key) {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeStore(key, items) {
    localStorage.setItem(key, JSON.stringify(items));
}

async function hashPassword(password) {
    if (window.crypto && window.crypto.subtle) {
        const bytes = new TextEncoder().encode(String(password));
        const digest = await window.crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(digest))
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
    }
    return btoa(unescape(encodeURIComponent(String(password))));
}

function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: { "Content-Type": "application/json" }
    });
}

function normalizeApiPath(pathOrUrl) {
    if (API_BASE_URL && pathOrUrl.startsWith(API_BASE_URL)) {
        return pathOrUrl.slice(API_BASE_URL.length) || "/";
    }
    if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
        const idx = pathOrUrl.indexOf("/api");
        return idx !== -1 ? pathOrUrl.slice(idx + 4) : pathOrUrl;
    }
    return pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
}

async function handleLocalApi(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();
    let body = {};
    if (options.body) {
        try {
            body = JSON.parse(options.body);
        } catch {
            body = {};
        }
    }

    if (path === "/auth/register" && method === "POST") {
        const name = (body.name || "").trim();
        const email = (body.email || "").trim().toLowerCase();
        const password = body.password || "";

        if (!name || !email || password.length < 6) {
            return jsonResponse({ message: "Please provide valid registration details." }, 400);
        }

        const users = readStore(LOCAL_USERS_KEY);
        if (users.some((u) => u.email === email)) {
            return jsonResponse({ message: "User already exists" }, 400);
        }

        const id = `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const passwordHash = await hashPassword(password);
        const newUser = { id, name, email, passwordHash };
        users.push(newUser);
        writeStore(LOCAL_USERS_KEY, users);

        return jsonResponse(
            {
                message: "User Registered Successfully",
                user: { _id: id, id, name, email }
            },
            201
        );
    }

    if (path === "/auth/login" && method === "POST") {
        const email = (body.email || "").trim().toLowerCase();
        const password = body.password || "";
        const users = readStore(LOCAL_USERS_KEY);
        const user = users.find((u) => u.email === email);

        if (!user) {
            return jsonResponse({ message: "User not found" }, 404);
        }

        const passwordHash = await hashPassword(password);
        if (user.passwordHash !== passwordHash) {
            return jsonResponse({ message: "Invalid Password" }, 400);
        }

        const token = `local-token-${user.id}`;
        return jsonResponse(
            {
                message: "Login Successful",
                token,
                user: { _id: user.id, id: user.id, name: user.name, email: user.email }
            },
            200
        );
    }

    if (path === "/leaderboard/save" && method === "POST") {
        const user = getUser();
        const userId = user ? user._id || user.id : null;
        const name = body.name || "Anonymous";
        const category = body.category || "General";
        const score = Number(body.score) || 0;
        const totalQuestions = Number(body.totalQuestions) || 20;

        const scores = readStore(LOCAL_SCORES_KEY);
        const existing = scores.find(
            (s) =>
                s.name === name &&
                s.category === category &&
                s.score === score &&
                s.totalQuestions === totalQuestions &&
                s.userId === userId
        );

        if (existing) {
            return jsonResponse({
                success: true,
                message: "Score already exists",
                data: existing
            });
        }

        const newScore = {
            _id: `score_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            userId,
            name,
            category,
            score,
            totalQuestions,
            createdAt: new Date().toISOString()
        };

        scores.push(newScore);
        writeStore(LOCAL_SCORES_KEY, scores);

        return jsonResponse(
            {
                success: true,
                message: "Score Saved Successfully",
                data: newScore
            },
            201
        );
    }

    if (path === "/leaderboard/global" && method === "GET") {
        const scores = readStore(LOCAL_SCORES_KEY)
            .slice()
            .sort((a, b) => b.score - a.score || new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 10);

        return jsonResponse({ success: true, leaderboard: scores });
    }

    if (path === "/history/me" && method === "GET") {
        const user = getUser();
        if (!getToken() || !user) {
            return jsonResponse({ success: false, message: "Unauthorized" }, 401);
        }

        const userId = user._id || user.id;
        const attempts = readStore(LOCAL_SCORES_KEY)
            .filter((s) => s.userId === userId)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        const totalAttempts = attempts.length;
        const bestScore = totalAttempts ? Math.max(...attempts.map((a) => a.score)) : 0;
        const averageScore = totalAttempts
            ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / totalAttempts)
            : 0;
        const categoriesTried = [...new Set(attempts.map((a) => a.category))];

        return jsonResponse({
            success: true,
            stats: { totalAttempts, bestScore, averageScore, categoriesTried },
            attempts
        });
    }

    if (path.startsWith("/history/") && method === "DELETE") {
        const user = getUser();
        if (!getToken() || !user) {
            return jsonResponse({ success: false, message: "Unauthorized" }, 401);
        }

        const id = path.slice("/history/".length);
        const userId = user._id || user.id;
        const scores = readStore(LOCAL_SCORES_KEY);
        const index = scores.findIndex((s) => s._id === id && s.userId === userId);

        if (index === -1) {
            return jsonResponse({ success: false, message: "Attempt not found" }, 404);
        }

        scores.splice(index, 1);
        writeStore(LOCAL_SCORES_KEY, scores);

        return jsonResponse({ success: true, message: "Attempt deleted successfully" });
    }

    return jsonResponse({ success: false, message: "Route not found" }, 404);
}

async function apiFetch(pathOrUrl, options = {}) {
    const apiPath = normalizeApiPath(pathOrUrl);
    const token = getToken();

    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (!API_BASE_URL || (token && token.startsWith("local-token-"))) {
        return handleLocalApi(apiPath, { ...options, headers });
    }

    const fullUrl =
        pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")
            ? pathOrUrl
            : `${API_BASE_URL}${apiPath}`;

    try {
        return await fetch(fullUrl, { ...options, headers });
    } catch {
        return handleLocalApi(apiPath, { ...options, headers });
    }
}

async function authFetch(url, options = {}) {
    return apiFetch(url, options);
}

// Nav Rendering

function renderAuthNav() {
    const slot = document.getElementById("authArea");
    if (!slot) return;

    const user = getUser();

    if (user) {
        slot.innerHTML = `
            <span class="auth-welcome">Hi, ${escapeHtml(user.name)}</span>
            <a href="history.html">History</a>
            <a href="#" id="logoutLink">Logout</a>
        `;
        const logoutLink = document.getElementById("logoutLink");
        logoutLink.addEventListener("click", function (e) {
            e.preventDefault();
            logout();
        });
    } else {
        slot.innerHTML = `
            <a href="login.html">Login</a>
            <a href="register.html">Register</a>
        `;
    }
}

document.addEventListener("DOMContentLoaded", renderAuthNav);
