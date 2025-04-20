require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { google } = require('googleapis');
const path = require('path');
const fs = require('fs').promises;
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3001;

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

// Connect to MongoDB - make this optional
let isMongoConnected = false;
try {
    mongoose.connect('mongodb://localhost:27017/calendar-app', {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
        .then(() => {
            console.log('Connected to MongoDB');
            isMongoConnected = true;
        })
        .catch(error => {
            console.log('MongoDB connection failed, continuing with limited functionality:', error.message);
            isMongoConnected = false;
        });
} catch (error) {
    console.log('MongoDB connection failed, continuing with limited functionality:', error.message);
    isMongoConnected = false;
}

// User model - only if MongoDB is connected
let User;
if (isMongoConnected) {
    const userSchema = new mongoose.Schema({
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true },
        googleTokens: Object
    });
    User = mongoose.model('User', userSchema);
}

// Store tokens in session as well as file
const storeToken = async (tokens) => {
    // Store in file
    await fs.writeFile(TOKEN_PATH, JSON.stringify(tokens));
    return tokens;
}

// Replace existing isAuthenticatedApi middleware with a version that works without MongoDB
const isAuthenticatedApi = async (req, res, next) => {
    try {
        if (isMongoConnected && req.session.userId) {
            // Multi-user mode with MongoDB
            // Get user from database
            const user = await User.findById(req.session.userId);
            if (!user) {
                return res.status(401).json({ error: 'Authentication required' });
            }

            // Check if user has Google tokens
            if (!user.googleTokens) {
                return res.status(401).json({ error: 'Google Calendar authorization required' });
            }

            // Set credentials for the request
            oauth2Client.setCredentials(user.googleTokens);
            req.oauth2Client = oauth2Client;
        } else {
            // Single-user fallback mode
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
                req.oauth2Client = oauth2Client;
            } catch (error) {
                console.log('Token file access error:', error.message);
                return res.status(401).json({ error: 'Authentication required' });
            }
        }

        next();
    } catch (error) {
        console.log('API Authentication error:', error.message);
        return res.status(401).json({ error: 'Authentication required' });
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

        if (isMongoConnected && req.session.userId) {
            // Multi-user mode with MongoDB
            // Find user and update tokens
            const user = await User.findById(req.session.userId);
            if (!user) {
                return res.redirect('/login?error=User+not+found');
            }

            // Save tokens to user
            user.googleTokens = tokens;
            await user.save();
        } else {
            // Single-user fallback mode
            // Store tokens in file
            await storeToken(tokens);
        }

        res.redirect('/dashboard');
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

app.get('/dashboard', async (req, res) => {
    if (isMongoConnected && !req.session.userId) {
        return res.redirect('/login');
    }

    try {
        if (isMongoConnected) {
            // Multi-user mode with MongoDB
            const user = await User.findById(req.session.userId);

            if (!user.googleTokens) {
                // User hasn't connected Google Calendar yet
                return res.sendFile(path.join(__dirname, 'public', 'connect_google.html'));
            }
        } else {
            // Single-user fallback mode
            try {
                // Check if token exists
                await fs.access(TOKEN_PATH);
            } catch (error) {
                // Token doesn't exist, need to connect Google Calendar
                return res.sendFile(path.join(__dirname, 'public', 'connect_google.html'));
            }
        }

        // User is authenticated with Google Calendar
        res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
    } catch (error) {
        console.error('Dashboard error:', error);
        res.redirect('/login');
    }
});

// API Endpoints
app.get('/api/events', isAuthenticatedApi, async (req, res) => {
    try {
        const calendar = google.calendar({ version: 'v3', auth: req.oauth2Client });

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
        const calendar = google.calendar({ version: 'v3', auth: req.oauth2Client });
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
        const calendar = google.calendar({ version: 'v3', auth: req.oauth2Client });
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
        const calendar = google.calendar({ version: 'v3', auth: req.oauth2Client });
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

app.get('/api/auth/url', async (req, res) => {
    try {
        // Make sure user is logged in
        if (!req.session.userId) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        // Generate auth URL
        const scopes = [
            'https://www.googleapis.com/auth/calendar',
            'https://www.googleapis.com/auth/userinfo.profile',
            'https://www.googleapis.com/auth/userinfo.email'
        ];

        const url = oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: scopes,
            prompt: 'consent',
            state: req.session.userId.toString() // Include user ID in state for security
        });

        res.json({ url });
    } catch (error) {
        console.error('Error generating auth URL:', error);
        res.status(500).json({ error: 'Failed to generate authentication URL' });
    }
});

app.post('/api/auth/token', async (req, res) => {
    try {
        const { code, redirect_uri } = req.body;

        // Use provided redirect URI from mobile app if available, otherwise use the one from .env
        const redirectUri = redirect_uri || process.env.REDIRECT_URI;

        const oauth2Client = new google.auth.OAuth2(
            process.env.CLIENT_ID,
            process.env.CLIENT_SECRET,
            redirectUri
        );

        const { tokens } = await oauth2Client.getToken(code);

        // Store tokens in session
        req.session.tokens = tokens;

        res.json(tokens);
    } catch (error) {
        console.error('Error getting tokens:', error);
        res.status(500).json({ error: 'Failed to get tokens' });
    }
});

// Add routes for user registration and login
app.post('/api/register', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        const user = new User({
            email,
            password: hashedPassword
        });

        await user.save();

        // Set user in session
        req.session.userId = user._id;

        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        // Set user in session
        req.session.userId = user._id;

        res.json({ message: 'Login successful' });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on ${process.env.NODE_ENV === 'production' ? '' : 'http://localhost:'}${PORT}`);
}); 