import moment from 'moment';

/**
 * Format a date for display in the UI
 * @param {string} dateString - ISO date string
 * @param {boolean} includeTime - Whether to include time in the format
 * @returns {string} Formatted date string
 */
export function formatDate(dateString, includeTime = false) {
    if (!dateString) return '';

    const format = includeTime ? 'MMM D, YYYY h:mm A' : 'MMM D, YYYY';
    return moment(dateString).format(format);
}

/**
 * Format time for display in the UI
 * @param {string} dateString - ISO date string
 * @returns {string} Formatted time string
 */
export function formatTime(dateString) {
    if (!dateString) return '';

    return moment(dateString).format('h:mm A');
}

/**
 * Get the current date in ISO format
 * @returns {string} Current date in ISO format
 */
export function getCurrentDate() {
    return moment().toISOString();
}

/**
 * Get a date a specified number of days from now
 * @param {number} days - Number of days from now (can be negative)
 * @returns {string} Date in ISO format
 */
export function getRelativeDate(days) {
    return moment().add(days, 'days').toISOString();
}

/**
 * Check if a date is in the past
 * @param {string} dateString - ISO date string
 * @returns {boolean} True if date is in the past
 */
export function isPastDate(dateString) {
    return moment(dateString).isBefore(moment());
}

/**
 * Format duration between two dates
 * @param {string} startDateString - ISO start date string
 * @param {string} endDateString - ISO end date string
 * @returns {string} Formatted duration
 */
export function formatDuration(startDateString, endDateString) {
    if (!startDateString || !endDateString) return '';

    const start = moment(startDateString);
    const end = moment(endDateString);
    const duration = moment.duration(end.diff(start));

    const hours = Math.floor(duration.asHours());
    const minutes = duration.minutes();

    if (hours === 0) {
        return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
    } else if (minutes === 0) {
        return `${hours} hour${hours !== 1 ? 's' : ''}`;
    } else {
        return `${hours} hour${hours !== 1 ? 's' : ''} ${minutes} minute${minutes !== 1 ? 's' : ''}`;
    }
}

/**
 * Create a date object with specific date and time
 * @param {Date} date - Date object for the date part
 * @param {Date} time - Date object for the time part
 * @returns {Date} Combined date and time
 */
export function combineDateAndTime(date, time) {
    const combined = new Date(date);
    combined.setHours(
        time.getHours(),
        time.getMinutes(),
        time.getSeconds(),
        time.getMilliseconds()
    );
    return combined;
}

/**
 * Get dates for calendar view (for a week or month)
 * @param {Date} date - Center date
 * @param {string} view - 'week' or 'month'
 * @returns {Array} Array of date objects
 */
export function getCalendarDates(date, view = 'week') {
    const result = [];
    let start;
    let end;

    if (view === 'week') {
        // Get the first day of the week (Sunday)
        start = moment(date).startOf('week');
        end = moment(date).endOf('week');
    } else {
        // Get the first day of the month
        start = moment(date).startOf('month').startOf('week');
        end = moment(date).endOf('month').endOf('week');
    }

    let current = start.clone();
    while (current.isSameOrBefore(end)) {
        result.push(current.toDate());
        current.add(1, 'day');
    }

    return result;
}

/**
 * Date utility functions for the calendar application
 */

/**
 * Formats a date object into a readable date string (e.g., "Jan 15, 2023")
 * @param {Date} date - The date to format
 * @returns {string} Formatted date string
 */
export const formatDate = (date) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
};

/**
 * Formats a date object into a readable time string (e.g., "2:30 PM")
 * @param {Date} date - The date to format
 * @returns {string} Formatted time string
 */
export const formatTime = (date) => {
    if (!date) return '';
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
};

/**
 * Formats a date object into a readable date and time string
 * @param {Date} date - The date to format
 * @returns {string} Formatted date and time string
 */
export const formatDateTime = (date) => {
    if (!date) return '';
    return `${formatDate(date)} at ${formatTime(date)}`;
};

/**
 * Returns a date string in YYYY-MM-DD format
 * @param {Date} date - The date to format
 * @returns {string} Date in YYYY-MM-DD format
 */
export const getDateString = (date) => {
    if (!date) return '';
    const year = date.getFullYear();
    // Months are 0-indexed, so we add 1 and pad with a leading 0 if needed
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Combines a date and time from separate date objects
 * @param {Date} dateObj - The date object providing the date (year, month, day)
 * @param {Date} timeObj - The date object providing the time (hours, minutes, seconds)
 * @returns {Date} New date with combined date and time
 */
export const combineDateTime = (dateObj, timeObj) => {
    const result = new Date(dateObj);
    result.setHours(
        timeObj.getHours(),
        timeObj.getMinutes(),
        timeObj.getSeconds(),
        timeObj.getMilliseconds()
    );
    return result;
};

/**
 * Gets a Date object from a string in YYYY-MM-DD format
 * @param {string} dateString - Date in YYYY-MM-DD format
 * @returns {Date} Date object
 */
export const getDateObject = (dateString) => {
    if (!dateString) return new Date();

    // Split the string and create a new Date
    const [year, month, day] = dateString.split('-');
    // Month is 0-indexed in JavaScript Date, so we subtract 1
    return new Date(year, month - 1, day);
};

/**
 * Calculate the duration between two dates in hours and minutes
 * @param {Date} startDate - The start date and time
 * @param {Date} endDate - The end date and time
 * @returns {string} Formatted duration (e.g., "1 hour 30 minutes")
 */
export const calculateDuration = (startDate, endDate) => {
    if (!startDate || !endDate) return '';

    // Get the difference in milliseconds
    const diff = endDate.getTime() - startDate.getTime();

    // Convert to hours and minutes
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    // Format the string
    let durationString = '';
    if (hours > 0) {
        durationString += `${hours} hour${hours > 1 ? 's' : ''}`;
    }
    if (minutes > 0) {
        if (durationString) durationString += ' ';
        durationString += `${minutes} minute${minutes > 1 ? 's' : ''}`;
    }

    return durationString || 'Less than a minute';
};

/**
 * Checks if a date is in the past
 * @param {Date} date - The date to check
 * @returns {boolean} True if the date is in the past
 */
export const isDateInPast = (date) => {
    if (!date) return false;
    return date < new Date();
};

/**
 * Adds days to a date
 * @param {Date} date - The base date
 * @param {number} days - Number of days to add (can be negative)
 * @returns {Date} New date with added days
 */
export const addDays = (date, days) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

/**
 * Returns start of day for a given date
 * @param {Date} date - The date
 * @returns {Date} Date set to start of day (00:00:00)
 */
export const startOfDay = (date) => {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
};

/**
 * Returns end of day for a given date
 * @param {Date} date - The date
 * @returns {Date} Date set to end of day (23:59:59.999)
 */
export const endOfDay = (date) => {
    const result = new Date(date);
    result.setHours(23, 59, 59, 999);
    return result;
}; 