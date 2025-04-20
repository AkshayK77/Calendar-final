import axios from 'axios';
import { getDateString } from '../utils/dateUtils';

const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Fetch events from the calendar API
 * @param {Date} timeMin - Start date for fetching events
 * @param {Date} timeMax - End date for fetching events
 * @returns {Promise<Array>} Array of event objects
 */
export const fetchEvents = async (timeMin, timeMax) => {
    try {
        let url = `${API_BASE_URL}/events`;

        // Add query parameters if provided
        const params = {};
        if (timeMin) {
            params.timeMin = timeMin.toISOString();
        }
        if (timeMax) {
            params.timeMax = timeMax.toISOString();
        }

        const response = await axios.get(url, { params });
        return response.data.items || [];
    } catch (error) {
        console.error('Error fetching events:', error);
        throw error;
    }
};

/**
 * Get a single event by ID
 * @param {string} eventId - The event ID
 * @returns {Promise<Object>} Event object
 */
export const getEventById = async (eventId) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/events/${eventId}`);
        return response.data;
    } catch (error) {
        console.error(`Error fetching event ${eventId}:`, error);
        throw error;
    }
};

/**
 * Create a new calendar event
 * @param {Object} eventData - Event data
 * @returns {Promise<Object>} Created event
 */
export const createEvent = async (eventData) => {
    try {
        const response = await axios.post(`${API_BASE_URL}/events`, eventData);
        return response.data;
    } catch (error) {
        console.error('Error creating event:', error);
        throw error;
    }
};

/**
 * Update an existing calendar event
 * @param {string} eventId - The event ID to update
 * @param {Object} eventData - Updated event data
 * @returns {Promise<Object>} Updated event
 */
export const updateEvent = async (eventId, eventData) => {
    try {
        const response = await axios.put(`${API_BASE_URL}/events/${eventId}`, eventData);
        return response.data;
    } catch (error) {
        console.error(`Error updating event ${eventId}:`, error);
        throw error;
    }
};

/**
 * Delete a calendar event
 * @param {string} eventId - The event ID to delete
 * @returns {Promise<void>}
 */
export const deleteEvent = async (eventId) => {
    try {
        await axios.delete(`${API_BASE_URL}/events/${eventId}`);
    } catch (error) {
        console.error(`Error deleting event ${eventId}:`, error);
        throw error;
    }
};

/**
 * Check for conflicts with other events
 * @param {Date} startTime - Event start time
 * @param {Date} endTime - Event end time
 * @param {string} excludeEventId - Event ID to exclude from conflict check (for updates)
 * @returns {Promise<Array>} Array of conflicting events, empty if no conflicts
 */
export const checkConflicts = async (startTime, endTime, excludeEventId = null) => {
    try {
        // Buffer to check events around your time (1 hour before and after)
        const bufferTime = 60 * 60 * 1000; // 1 hour in milliseconds
        const bufferStart = new Date(startTime.getTime() - bufferTime);
        const bufferEnd = new Date(endTime.getTime() + bufferTime);

        // Fetch events within the buffer time range
        const events = await fetchEvents(bufferStart, bufferEnd);

        // Filter out the event being updated (if applicable)
        const otherEvents = excludeEventId
            ? events.filter(event => event.id !== excludeEventId)
            : events;

        // Check for overlapping events
        const conflictingEvents = otherEvents.filter(event => {
            const eventStart = new Date(event.start.dateTime);
            const eventEnd = new Date(event.end.dateTime);

            // Check if the events overlap
            return (
                (startTime <= eventEnd && endTime >= eventStart) ||
                (eventStart <= endTime && eventEnd >= startTime)
            );
        });

        return conflictingEvents;
    } catch (error) {
        console.error('Error checking for conflicts:', error);
        throw error;
    }
};

/**
 * Gets event color based on color ID
 * @param {string} colorId - Google Calendar color ID
 * @returns {string} Hex color code
 */
export const getEventColor = (colorId) => {
    const colorMap = {
        '1': '#7986cb', // Lavender
        '2': '#33b679', // Sage
        '3': '#8e24aa', // Grape
        '4': '#e67c73', // Flamingo
        '5': '#f6bf26', // Banana
        '6': '#f4511e', // Tangerine
        '7': '#039be5', // Peacock
        '8': '#616161', // Graphite
        '9': '#3f51b5', // Blueberry
        '10': '#0b8043', // Basil
        '11': '#d50000', // Tomato
    };

    return colorId && colorMap[colorId] ? colorMap[colorId] : '#4285f4'; // Default blue
}; 