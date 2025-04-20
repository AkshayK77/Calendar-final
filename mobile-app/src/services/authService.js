import axios from 'axios';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_BASE_URL = 'http://localhost:3001/api';
const AUTH_TOKEN_KEY = 'auth_token';
const AUTH_EXPIRY_KEY = 'auth_expiry';

// Register for handling redirects
WebBrowser.maybeCompleteAuthSession();

// Get your Expo username from app.json, or manually set it here
const EXPO_USERNAME = 'AkshayKannan'; // Replace with your Expo username

// For development, we can use either approach:
// 1. Using Expo's auth service (requires Expo account)
// 2. Using localhost redirect (requires manual code entry)
const USE_EXPO_AUTH = true; // Set to true when using Expo auth service

// Set the redirect URI based on the chosen method
const redirectUri = USE_EXPO_AUTH
    ? `https://auth.expo.io/@${EXPO_USERNAME}/calendar-app`
    : 'http://localhost:3001/oauth2callback';

/**
 * Initialize the authentication flow
 * @returns {Promise<boolean>} Authentication success status
 */
export const initAuth = async () => {
    try {
        console.log('Using redirect URI:', redirectUri);

        if (USE_EXPO_AUTH) {
            return await useExpoAuthFlow();
        } else {
            return await useWebBrowserFlow();
        }
    } catch (error) {
        console.error('Authentication error:', error);
        throw error;
    }
};

/**
 * Authentication flow using Expo's AuthSession
 * @returns {Promise<boolean>} Authentication success status
 */
const useExpoAuthFlow = async () => {
    try {
        // Get the auth URL from the server
        const response = await axios.get(`${API_BASE_URL}/auth/url`, {
            params: { redirect_uri: redirectUri }
        });
        const authUrl = response.data.url;

        // Start the auth request
        const result = await AuthSession.startAsync({
            authUrl,
            returnUrl: redirectUri
        });

        if (result.type === 'success' && result.params.code) {
            const { code } = result.params;

            // Exchange the code for tokens
            const tokenResponse = await axios.post(`${API_BASE_URL}/auth/token`, {
                code,
                redirect_uri: redirectUri
            });

            // Save tokens
            await AsyncStorage.setItem(AUTH_TOKEN_KEY, tokenResponse.data.access_token);
            const expiryTime = Date.now() + (tokenResponse.data.expires_in - 300) * 1000;
            await AsyncStorage.setItem(AUTH_EXPIRY_KEY, expiryTime.toString());

            // Set default Authorization header
            axios.defaults.headers.common['Authorization'] = `Bearer ${tokenResponse.data.access_token}`;

            return true;
        } else {
            console.log('Auth result not successful:', result);
            return false;
        }
    } catch (error) {
        console.error('Expo auth flow error:', error);
        throw error;
    }
};

/**
 * Authentication flow using WebBrowser and manual code entry
 * @returns {Promise<boolean>} Authentication success status
 */
const useWebBrowserFlow = async () => {
    try {
        // Get the auth URL from the server
        const response = await axios.get(`${API_BASE_URL}/auth/url`, {
            params: { redirect_uri: redirectUri }
        });
        const authUrl = response.data.url;

        // Open browser for authentication
        const result = await WebBrowser.openBrowserAsync(authUrl);

        // Since we're using web redirect flow, we need manual code entry
        if (result.type === 'dismiss') {
            // The user closed the browser after authentication
            const authCode = await promptForAuthCode();

            if (authCode) {
                // Exchange the code for tokens
                const tokenResponse = await axios.post(`${API_BASE_URL}/auth/token`, {
                    code: authCode,
                    redirect_uri: redirectUri
                });

                // Save tokens
                await AsyncStorage.setItem(AUTH_TOKEN_KEY, tokenResponse.data.access_token);
                const expiryTime = Date.now() + (tokenResponse.data.expires_in - 300) * 1000;
                await AsyncStorage.setItem(AUTH_EXPIRY_KEY, expiryTime.toString());

                // Set default Authorization header
                axios.defaults.headers.common['Authorization'] = `Bearer ${tokenResponse.data.access_token}`;

                return true;
            }
        }

        return false;
    } catch (error) {
        console.error('Web browser auth flow error:', error);
        throw error;
    }
};

/**
 * For development - prompt the user to enter the auth code
 * @returns {Promise<string>} The authorization code
 */
const promptForAuthCode = async () => {
    // This is a simple mock for development
    return prompt("Please enter the authorization code from the redirect URL (after 'code=' parameter):");
};

/**
 * Check if the user is authenticated
 * @returns {Promise<boolean>} True if authenticated with a valid token
 */
export const isAuthenticated = async () => {
    try {
        const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
        const expiryTime = await AsyncStorage.getItem(AUTH_EXPIRY_KEY);

        if (!token || !expiryTime) {
            return false;
        }

        // Check if token is expired
        if (Date.now() > parseInt(expiryTime)) {
            return false;
        }

        // Set default Authorization header
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

        return true;
    } catch (error) {
        console.error('Error checking authentication:', error);
        return false;
    }
};

/**
 * Logout the user
 * @returns {Promise<void>}
 */
export const logout = async () => {
    try {
        await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
        await AsyncStorage.removeItem(AUTH_EXPIRY_KEY);
        delete axios.defaults.headers.common['Authorization'];
    } catch (error) {
        console.error('Logout error:', error);
        throw error;
    }
};

/**
 * Get the current user profile
 * @returns {Promise<Object>} User profile data
 */
export const getUserProfile = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/auth/profile`);
        return response.data;
    } catch (error) {
        console.error('Error fetching user profile:', error);
        throw error;
    }
}; 