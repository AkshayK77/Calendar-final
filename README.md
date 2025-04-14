# Google Calendar Manager

A simple application that allows you to view, add, update, and delete events in your Google Calendar.

## Features

- OAuth 2.0 authentication with Google
- View your upcoming Google Calendar events
- Create new events that will appear in your actual calendar
- Edit existing calendar events
- Delete events from your calendar
- Real-time synchronization with Google Calendar

## Setup Instructions

### Prerequisites

- Node.js (version 14 or higher)
- npm (version 6 or higher)
- A Google Cloud Platform account
- Google Calendar API enabled in your GCP project
- OAuth 2.0 credentials (Client ID and Client Secret)

### Step 1: Google Cloud Platform Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to "APIs & Services" > "Library"
4. Search for and enable the "Google Calendar API"
5. Go to "APIs & Services" > "Credentials"
6. Create an OAuth 2.0 Client ID (Web application type)
7. Add the following authorized redirect URI:
   ```
   http://localhost:3001/oauth2callback
   ```
8. Note down your Client ID and Client Secret

### Step 2: Configure the Application

1. Clone this repository:
   ```bash
   git clone <repository-url>
   cd google-calendar-manager
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory with the following content:
   ```
   CLIENT_ID=your_client_id_here
   CLIENT_SECRET=your_client_secret_here
   REDIRECT_URI=http://localhost:3001/oauth2callback
   ```
   Replace `your_client_id_here` and `your_client_secret_here` with the credentials from your Google Cloud Console.

### Step 3: Run the Application

Start the application:
```bash
npm start
```

The application will be running at http://localhost:3001

## Usage

1. Open your browser and navigate to http://localhost:3001
2. Click "Connect with Google Calendar" to authenticate
3. Once authenticated, you'll see your upcoming events
4. Use the form at the top to add new events
5. Use the Edit and Delete buttons on each event card to modify or remove events

## Notes

- This application requires internet access to communicate with Google's servers
- All changes made through this application will be immediately reflected in your actual Google Calendar
- The first time you log in, you'll need to grant permission for the app to access your Google Calendar

## License

ISC 