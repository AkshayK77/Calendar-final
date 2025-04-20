import * as AuthSession from 'expo-auth-session';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// Constants for OAuth
const CLIENT_ID = ''; // Add your client ID
const REDIRECT_URI = 'com.calendarapp:/oauth2callback';
const SCOPE = 'https://www.googleapis.com/auth/calendar';
const API_URL = 'http://your-backend-api.com'; // Change to your deployed API endpoint

/**
 * Start Google OAuth authentication flow
 */
export async function authenticate() {
    try {
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&response_type=code&scope=${SCOPE}`;

        const result = await AuthSession.startAsync({
            authUrl,
        });

        if (result.type === 'success' && result.params.code) {
            // Exchange code for token using your backend API
            const tokenData = await exchangeCodeForToken(result.params.code);

            if (tokenData && tokenData.access_token) {
                await AsyncStorage.setItem('authToken', tokenData.access_token);

                if (tokenData.refresh_token) {
                    await AsyncStorage.setItem('refreshToken', tokenData.refresh_token);
                }

                return tokenData.access_token;
            }
        }
        return null;
    } catch (error) {
        console.error('Authentication error', error);
        return null;
    }
}

/**
 * Exchange authorization code for tokens
 * @param {string} code - Authorization code from Google
 */
async function exchangeCodeForToken(code) {
    try {
        const response = await axios.post(`${API_URL}/api/exchange-token`, {
            code,
            redirectUri: REDIRECT_URI
        });

        return response.data;
    } catch (error) {
        console.error('Error exchanging code for token', error);
        return null;
    }
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated() {
    try {
        const token = await AsyncStorage.getItem('authToken');
        return !!token;
    } catch (error) {
        console.error('Error checking authentication', error);
        return false;
    }
}

/**
 * Logout the user by clearing stored tokens
 */
export async function logout() {
    try {
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('refreshToken');
        return true;
    } catch (error) {
        console.error('Error during logout', error);
        return false;
    }
}

/**
 * Get the current authentication token
 */
export async function getAuthToken() {
    try {
        return await AsyncStorage.getItem('authToken');
    } catch (error) {
        console.error('Error getting auth token', error);
        return null;
    }
}

/**
 * Refresh the access token using refresh token
 */
export async function refreshAccessToken() {
    try {
        const refreshToken = await AsyncStorage.getItem('refreshToken');

        if (!refreshToken) {
            throw new Error('No refresh token available');
        }

        const response = await axios.post(`${API_URL}/api/refresh-token`, {
            refreshToken
        });

        if (response.data && response.data.access_token) {
            await AsyncStorage.setItem('authToken', response.data.access_token);
            return response.data.access_token;
        }

        return null;
    } catch (error) {
        console.error('Error refreshing access token', error);
        return null;
    }
} 