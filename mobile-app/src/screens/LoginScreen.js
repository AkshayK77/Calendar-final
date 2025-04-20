import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { initAuth, isAuthenticated } from '../services/authService';

const LoginScreen = () => {
    const navigation = useNavigation();
    const [loading, setLoading] = useState(true);
    const [authenticating, setAuthenticating] = useState(false);

    useEffect(() => {
        checkAuthStatus();
    }, []);

    const checkAuthStatus = async () => {
        try {
            setLoading(true);
            const authenticated = await isAuthenticated();

            if (authenticated) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'Main' }],
                });
            }

            setLoading(false);
        } catch (error) {
            console.error('Error checking auth status:', error);
            setLoading(false);
            Alert.alert('Error', 'Failed to check authentication status');
        }
    };

    const handleLogin = async () => {
        try {
            setAuthenticating(true);
            await initAuth();

            // Navigate to main app if authentication succeeded
            navigation.reset({
                index: 0,
                routes: [{ name: 'Main' }],
            });
        } catch (error) {
            console.error('Login error:', error);
            Alert.alert(
                'Authentication Failed',
                'Could not sign in with Google. Please try again.'
            );
        } finally {
            setAuthenticating(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0066cc" />
                <Text style={styles.loadingText}>Checking login status...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.logoContainer}>
                <Image
                    source={require('../../assets/calendar-icon.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />
                <Text style={styles.title}>Calendar App</Text>
                <Text style={styles.subtitle}>
                    Manage your schedule with ease
                </Text>
            </View>

            <View style={styles.infoContainer}>
                <Text style={styles.infoText}>
                    • View your Google Calendar events
                </Text>
                <Text style={styles.infoText}>
                    • Add, edit, and delete events
                </Text>
                <Text style={styles.infoText}>
                    • Get notified about scheduling conflicts
                </Text>
                <Text style={styles.infoText}>
                    • Smart conflict resolution
                </Text>
            </View>

            <TouchableOpacity
                style={styles.loginButton}
                onPress={handleLogin}
                disabled={authenticating}
            >
                {authenticating ? (
                    <ActivityIndicator size="small" color="#fff" />
                ) : (
                    <>
                        <Image
                            source={require('../../assets/google-icon.png')}
                            style={styles.googleIcon}
                        />
                        <Text style={styles.loginButtonText}>
                            Sign in with Google
                        </Text>
                    </>
                )}
            </TouchableOpacity>

            <Text style={styles.privacyText}>
                By signing in, you agree to our Privacy Policy and Terms of Service
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f7f7f7',
        padding: 20,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f7f7f7',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#333',
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 40,
    },
    logo: {
        width: 100,
        height: 100,
        marginBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#0066cc',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 18,
        color: '#666',
        textAlign: 'center',
    },
    infoContainer: {
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 10,
        width: '100%',
        marginBottom: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    infoText: {
        fontSize: 16,
        color: '#333',
        marginBottom: 12,
    },
    loginButton: {
        flexDirection: 'row',
        backgroundColor: '#0066cc',
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 5,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        marginBottom: 20,
    },
    googleIcon: {
        width: 24,
        height: 24,
        marginRight: 10,
    },
    loginButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    privacyText: {
        fontSize: 12,
        color: '#999',
        textAlign: 'center',
    },
});

export default LoginScreen; 