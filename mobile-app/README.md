# Google Calendar Mobile App

A React Native mobile application that provides a seamless integration with Google Calendar, allowing users to manage their calendar events directly on their mobile devices.

## Features

- Connect with Google Calendar using OAuth 2.0
- View existing calendar events with filtering options
- Add new events to your calendar
- View and edit event details
- Delete events
- Detect and resolve scheduling conflicts
- Real-time synchronization with Google Calendar

## Prerequisites

- Node.js and npm
- React Native development environment set up
- Android Studio or Xcode (for emulators)
- A Google Cloud Platform account with Google Calendar API enabled
- OAuth 2.0 credentials for mobile applications

## Getting Started

1. Clone the repository:
```
git clone https://github.com/AkshayK77/calendar_api.git
cd calendar_api/mobile-app
```

2. Install dependencies:
```
npm install
```

3. Configure your Google OAuth credentials:
- Open `src/services/auth.js`
- Update the `CLIENT_ID` variable with your Google OAuth client ID
- Update the `API_URL` with your backend server URL
- Update the `REDIRECT_URI` if needed (default: `com.calendarapp:/oauth2callback`)

4. Start Metro bundler:
```
npm start
```

5. Run on Android or iOS:
```
npm run android
# or
npm run ios
```

## Project Structure

- `assets/` - Images and other static assets
- `src/` - Source code
  - `components/` - Reusable React components
  - `screens/` - App screens
  - `services/` - API service functions
  - `utils/` - Helper functions

## Setting Up Google OAuth for Mobile

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Calendar API
4. Create OAuth 2.0 credentials for Android/iOS:
   - For Android: Add your package name and SHA-1 certificate fingerprint
   - For iOS: Add your bundle identifier
5. Configure the OAuth consent screen
6. Add the OAuth client ID to the application

## Conflict Resolution

This app includes a built-in conflict detection and resolution feature that:
1. Checks for scheduling conflicts when creating or editing events
2. Displays a modal showing details of the conflicting events
3. Provides options to manage conflicts:
   - Keep the new event and cancel the existing one
   - Keep the existing event and cancel the new one
   - Reschedule one of the events

## Deployment

To build the app for production:

1. For Android:
```
cd android
./gradlew assembleRelease
```

2. For iOS:
   - Open the project in Xcode
   - Select Product > Archive
   - Follow Xcode's distribution process

## License

MIT 