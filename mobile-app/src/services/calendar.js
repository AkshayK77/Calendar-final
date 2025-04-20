import axios from 'axios';
import { getAuthToken, refreshAccessToken } from './auth';

// API constants
const CALENDAR_API_URL = 'https://www.googleapis.com/calendar/v3';
const API_URL = 'http://your-backend-api.com'; // Change to your deployed API endpoint

/**
 * Helper to get authentication headers with token
 */
async function getAuthHeaders() {
    let token = await getAuthToken();

    // If no token, attempt to refresh
    if (!token) {
        token = await refreshAccessToken();
        if (!token) {
            throw new Error('Not authenticated');
        }
    }

    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
}

/**
 * Create a new axios instance with interceptors
 * to handle token refresh on 401 errors
 */
const api = axios.create();

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // If error is 401 and we haven't already tried to refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            // Try to refresh the token
            const newToken = await refreshAccessToken();

            if (newToken) {
                // Update the authorization header
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                return axios(originalRequest);
            }
        }

        return Promise.reject(error);
    }
);

/**
 * Fetch events from Google Calendar
 * @param {string} timeMin - ISO string for start time
 * @param {string} timeMax - ISO string for end time
 */
export async function fetchEvents(timeMin, timeMax) {
    try {
        const headers = await getAuthHeaders();
        const url = `${CALENDAR_API_URL}/calendars/primary/events`;

        const params = {
            timeMin: timeMin || new Date().toISOString(),
            singleEvents: true,
            orderBy: 'startTime'
        };

        if (timeMax) {
            params.timeMax = timeMax;
        }

        const response = await api.get(url, { headers, params });
        return response.data.items || [];
    } catch (error) {
        console.error('Error fetching events', error);
        throw error;
    }
}

/**
 * Create a new event in Google Calendar
 * @param {Object} eventData - Event data to create
 */
export async function createEvent(eventData) {
    try {
        const headers = await getAuthHeaders();
        const url = `${CALENDAR_API_URL}/calendars/primary/events`;

        const response = await api.post(url, eventData, { headers });
        return response.data;
    } catch (error) {
        console.error('Error creating event', error);
        throw error;
    }
}

/**
 * Update an existing event in Google Calendar
 * @param {string} eventId - ID of the event to update
 * @param {Object} eventData - Updated event data
 */
export async function updateEvent(eventId, eventData) {
    try {
        const headers = await getAuthHeaders();
        const url = `${CALENDAR_API_URL}/calendars/primary/events/${eventId}`;

        const response = await api.put(url, eventData, { headers });
        return response.data;
    } catch (error) {
        console.error('Error updating event', error);
        throw error;
    }
}

/**
 * Delete an event from Google Calendar
 * @param {string} eventId - ID of the event to delete
 */
export async function deleteEvent(eventId) {
    try {
        const headers = await getAuthHeaders();
        const url = `${CALENDAR_API_URL}/calendars/primary/events/${eventId}`;

        await api.delete(url, { headers });
        return true;
    } catch (error) {
        console.error('Error deleting event', error);
        throw error;
    }
}

/**
 * Check for conflicting events
 * @param {Object} newEvent - New event to check for conflicts
 */
export async function checkConflicts(newEvent) {
    try {
        const startTime = new Date(newEvent.start.dateTime || newEvent.start.date).toISOString();
        const endTime = new Date(newEvent.end.dateTime || newEvent.end.date).toISOString();

        const events = await fetchEvents(startTime, endTime);

        return events.filter(event => {
            // Skip if it's the same event (for updates)
            if (event.id === newEvent.id) return false;

            const eventStart = new Date(event.start.dateTime || event.start.date);
            const eventEnd = new Date(event.end.dateTime || event.end.date);
            const newStart = new Date(newEvent.start.dateTime || newEvent.start.date);
            const newEnd = new Date(newEvent.end.dateTime || newEvent.end.date);

            return (
                (newStart >= eventStart && newStart < eventEnd) || // New event starts during existing event
                (newEnd > eventStart && newEnd <= eventEnd) || // New event ends during existing event
                (newStart <= eventStart && newEnd >= eventEnd) // New event contains existing event
            );
        });
    } catch (error) {
        console.error('Error checking conflicts', error);
        throw error;
    }
} 