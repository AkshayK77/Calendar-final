# Google Calendar Integration Application

This application provides a seamless integration with Google Calendar, allowing users to manage their calendar events directly through the app.

## Features

- Connect with Google Calendar using OAuth 2.0
- View existing calendar events
- Add new events to your calendar
- Edit event details
- Delete events
- Detect and resolve scheduling conflicts
- Query events within specific time ranges

## Prerequisites

- Node.js and npm installed
- A Google Cloud Platform account with Google Calendar API enabled
- OAuth 2.0 credentials from Google Cloud Console

## Setup

1. Clone the repository:
```
git clone https://github.com/AkshayK77/Capstone.git
cd Capstone
```

2. Install dependencies:
```
npm install
```

3. Create a `.env` file in the root directory with the following variables:
```
CLIENT_ID=your_google_client_id
CLIENT_SECRET=your_google_client_secret
REDIRECT_URI=http://localhost:3001/oauth2callback
```

4. Start the application:
```
npm start
```

5. Open your browser and navigate to `http://localhost:3001`

## OAuth 2.0 Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Calendar API
4. Create OAuth 2.0 credentials
   - Set the authorized JavaScript origins to `http://localhost:3001`
   - Set the authorized redirect URI to `http://localhost:3001/oauth2callback`
5. Copy the Client ID and Client Secret to your `.env` file

## Usage

1. Click "Connect with Google Calendar" to log in
2. Grant permission to access your Google Calendar
3. Once authenticated, you can view, add, edit, and delete events
4. When adding events, the app will detect scheduling conflicts and offer resolution options

## Conflict Resolution

When scheduling a new event that conflicts with an existing event, the application will:
1. Display details of both events
2. Allow you to choose which event to keep at the original time
3. Provide options to reschedule the other event

## License

MIT 