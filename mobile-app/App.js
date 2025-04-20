import React from 'react';
import { SafeAreaView, StatusBar, LogBox } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Import screens
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import AddEventScreen from './src/screens/AddEventScreen';
import EventDetailsScreen from './src/screens/EventDetailsScreen';

// Ignore specific warnings (optional)
LogBox.ignoreLogs([
    'Reanimated 2',
    'AsyncStorage has been extracted',
]);

const Stack = createStackNavigator();

const App = () => {
    return (
        <NavigationContainer>
            <SafeAreaView style={{ flex: 1 }}>
                <StatusBar barStyle="dark-content" />
                <Stack.Navigator initialRouteName="Login">
                    <Stack.Screen
                        name="Login"
                        component={LoginScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="Home"
                        component={HomeScreen}
                        options={{ headerShown: false }}
                    />
                    <Stack.Screen
                        name="AddEvent"
                        component={AddEventScreen}
                        options={{
                            title: 'Add Event',
                            headerStyle: {
                                backgroundColor: '#4285F4',
                            },
                            headerTintColor: '#fff',
                        }}
                    />
                    <Stack.Screen
                        name="EventDetails"
                        component={EventDetailsScreen}
                        options={{
                            title: 'Event Details',
                            headerStyle: {
                                backgroundColor: '#4285F4',
                            },
                            headerTintColor: '#fff',
                        }}
                    />
                </Stack.Navigator>
            </SafeAreaView>
        </NavigationContainer>
    );
};

export default App; 