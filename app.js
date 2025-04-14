require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { google } = require('googleapis');
const path = require('path');
const fs = require('fs').promises;

const app = express();
const PORT = 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
    secret: 'google_calendar_secret',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// OAuth2 setup
const oauth2Client = new google.auth.OAuth2(
    process.env.CLIENT_ID,
    process.env.CLIENT_SECRET,
    process.env.REDIRECT_URI
);

// Token storage path
const TOKEN_PATH = path.join(__dirname, 'token.json');

// Store tokens in session as well as file
const storeToken = async (tokens) => {
    // Store in file
    await fs.writeFile(TOKEN_PATH, JSON.stringify(tokens));
    return tokens;
}

// Check if user is authenticated - API version
const isAuthenticatedApi = async (req, res, next) => {
    try {
        // First, check if token exists
        await fs.access(TOKEN_PATH);
        const tokenContent = await fs.readFile(TOKEN_PATH);
        const tokens = JSON.parse(tokenContent);

        // Check if token is expired
        if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
            console.log('Token expired, authentication required');
            return res.status(401).json({ error: 'Authentication required' });
        }

        oauth2Client.setCredentials(tokens);
        next();
    } catch (error) {
        console.log('API Authentication error:', error.message);
        return res.status(401).json({ error: 'Authentication required' });
    }
};

// Check if user is authenticated - Regular version (for page access)
const isAuthenticated = async (req, res, next) => {
    try {
        // First, check if token exists
        await fs.access(TOKEN_PATH);
        const tokenContent = await fs.readFile(TOKEN_PATH);
        const tokens = JSON.parse(tokenContent);

        // Check if token is expired
        if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
            console.log('Token expired, redirecting to login');
            return res.redirect('/login');
        }

        oauth2Client.setCredentials(tokens);
        next();
    } catch (error) {
        console.log('Page Authentication error:', error.message);
        return res.redirect('/login');
    }
};

// Routes
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/auth', (req, res) => {
    const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: ['https://www.googleapis.com/auth/calendar'],
        prompt: 'consent'
    });
    console.log('Auth URL:', authUrl);
    res.redirect(authUrl);
});

app.get('/oauth2callback', async (req, res) => {
    const { code } = req.query;
    if (!code) {
        return res.status(400).send('No authorization code provided');
    }

    try {
        const { tokens } = await oauth2Client.getToken(code);
        oauth2Client.setCredentials(tokens);

        // Store tokens
        await storeToken(tokens);

        res.redirect('/');
    } catch (error) {
        console.error('Error retrieving access token:', error);
        res.status(500).send(`
            <h1>Authentication Error</h1>
            <p>${error.message}</p>
            <a href="/login">Return to login</a>
        `);
    }
});

app.get('/logout', async (req, res) => {
    try {
        // Delete token file if it exists
        try {
            await fs.access(TOKEN_PATH);
            await fs.unlink(TOKEN_PATH);
            console.log('Token deleted');
        } catch (err) {
            // File doesn't exist, that's fine
        }

        res.redirect('/login');
    } catch (error) {
        console.error('Error during logout:', error);
        res.redirect('/login');
    }
});

app.get('/', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API Endpoints
app.get('/api/events', isAuthenticatedApi, async (req, res) => {
    try {
        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

        // Get query parameters for time range filtering
        const { timeMin, timeMax } = req.query;

        // Build request parameters
        const params = {
            calendarId: 'primary',
            singleEvents: true,
            orderBy: 'startTime',
            maxResults: 50
        };

        // Add time filtering if provided
        if (timeMin) {
            params.timeMin = timeMin;
        } else {
            params.timeMin = new Date().toISOString(); // Default to current time
        }

        if (timeMax) {
            params.timeMax = timeMax;
        }

        const response = await calendar.events.list(params);

        res.json(response.data.items || []);
    } catch (error) {
        console.error('Error fetching events:', error);

        // Check if it's an auth error
        if (error.message.includes('auth') || error.code === 401 || error.code === 403) {
            res.status(401).json({ error: 'Authentication required' });
        } else {
            res.status(500).json({ error: error.message || 'Error fetching events' });
        }
    }
});

app.post('/api/events', isAuthenticatedApi, async (req, res) => {
    try {
        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
        const { summary, description, start, end, location } = req.body;

        if (!summary || !start || !end) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const event = {
            summary,
            description,
            location,
            start: {
                dateTime: start,
                timeZone: 'America/New_York'
            },
            end: {
                dateTime: end,
                timeZone: 'America/New_York'
            }
        };

        const response = await calendar.events.insert({
            calendarId: 'primary',
            resource: event
        });

        res.status(201).json(response.data);
    } catch (error) {
        console.error('Error creating event:', error);

        // Check if it's an auth error
        if (error.message.includes('auth') || error.code === 401 || error.code === 403) {
            res.status(401).json({ error: 'Authentication required' });
        } else {
            res.status(500).json({ error: error.message || 'Error creating event' });
        }
    }
});

app.put('/api/events/:eventId', isAuthenticatedApi, async (req, res) => {
    try {
        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
        const { eventId } = req.params;
        const { summary, description, start, end, location } = req.body;

        if (!eventId || !summary || !start || !end) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const event = {
            summary,
            description,
            location,
            start: {
                dateTime: start,
                timeZone: 'America/New_York'
            },
            end: {
                dateTime: end,
                timeZone: 'America/New_York'
            }
        };

        const response = await calendar.events.update({
            calendarId: 'primary',
            eventId,
            resource: event
        });

        res.json(response.data);
    } catch (error) {
        console.error('Error updating event:', error);

        // Check if it's an auth error
        if (error.message.includes('auth') || error.code === 401 || error.code === 403) {
            res.status(401).json({ error: 'Authentication required' });
        } else {
            res.status(500).json({ error: error.message || 'Error updating event' });
        }
    }
});

app.delete('/api/events/:eventId', isAuthenticatedApi, async (req, res) => {
    try {
        const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
        const { eventId } = req.params;

        if (!eventId) {
            return res.status(400).json({ error: 'Missing event ID' });
        }

        await calendar.events.delete({
            calendarId: 'primary',
            eventId
        });

        res.status(204).send();
    } catch (error) {
        console.error('Error deleting event:', error);

        // Check if it's an auth error
        if (error.message.includes('auth') || error.code === 401 || error.code === 403) {
            res.status(401).json({ error: 'Authentication required' });
        } else {
            res.status(500).json({ error: error.message || 'Error deleting event' });
        }
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
}); 