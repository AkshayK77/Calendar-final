import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert,
} from 'react-native';
import { fetchEvents } from '../services/calendar';
import { formatDate, formatTime, isPastDate } from '../utils/dateUtils';
import { logout } from '../services/auth';

const HomeScreen = ({ navigation }) => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState('upcoming'); // 'upcoming', 'today', 'all'

    useEffect(() => {
        loadEvents();
    }, [filter]);

    const loadEvents = async () => {
        try {
            setLoading(true);

            // Get today's date at beginning of day
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Get parameters for filtering
            let timeMin = today.toISOString();
            if (filter === 'all') {
                timeMin = null;
            }

            let timeMax = null;
            if (filter === 'today') {
                const endOfDay = new Date(today);
                endOfDay.setHours(23, 59, 59, 999);
                timeMax = endOfDay.toISOString();
            }

            const fetchedEvents = await fetchEvents(timeMin, timeMax);
            setEvents(fetchedEvents);
        } catch (error) {
            console.error('Error loading events', error);
            Alert.alert(
                'Error',
                'Unable to load events. Please try again.'
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleRefresh = () => {
        setRefreshing(true);
        loadEvents();
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigation.replace('Login');
        } catch (error) {
            console.error('Logout error', error);
        }
    };

    const handleAddEvent = () => {
        navigation.navigate('AddEvent');
    };

    const handleEventPress = (event) => {
        navigation.navigate('EventDetails', { event });
    };

    const renderEvent = ({ item }) => {
        const startDateTime = item.start.dateTime || item.start.date;
        const endDateTime = item.end.dateTime || item.end.date;
        const isPast = isPastDate(endDateTime);

        return (
            <TouchableOpacity
                style={[styles.eventCard, isPast && styles.pastEvent]}
                onPress={() => handleEventPress(item)}
                activeOpacity={0.7}
            >
                <View style={styles.eventHeader}>
                    <Text style={styles.eventTitle} numberOfLines={1}>{item.summary}</Text>
                    {item.colorId && (
                        <View style={[styles.colorIndicator, { backgroundColor: getColorForId(item.colorId) }]} />
                    )}
                </View>

                <View style={styles.eventDetails}>
                    <Text style={styles.eventDate}>
                        {formatDate(startDateTime, false)}
                    </Text>
                    <Text style={styles.eventTime}>
                        {formatTime(startDateTime)} - {formatTime(endDateTime)}
                    </Text>
                    {item.location && (
                        <Text style={styles.eventLocation} numberOfLines={1}>
                            📍 {item.location}
                        </Text>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    // Helper function to get color based on colorId
    const getColorForId = (colorId) => {
        const colors = {
            '1': '#7986CB', // Lavender
            '2': '#33B679', // Sage
            '3': '#8E24AA', // Grape
            '4': '#E67C73', // Flamingo
            '5': '#F6BF26', // Banana
            '6': '#F4511E', // Tangerine
            '7': '#039BE5', // Peacock
            '8': '#616161', // Graphite
            '9': '#3F51B5', // Blueberry
            '10': '#0B8043', // Basil
            '11': '#D50000', // Tomato
        };
        return colors[colorId] || '#4285F4'; // Default blue
    };

    const renderFilterButton = (filterName, label) => (
        <TouchableOpacity
            style={[styles.filterButton, filter === filterName && styles.activeFilterButton]}
            onPress={() => setFilter(filterName)}
        >
            <Text
                style={[
                    styles.filterButtonText,
                    filter === filterName && styles.activeFilterButtonText,
                ]}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>My Calendar</Text>
                <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
                    <Text style={styles.logoutButtonText}>Logout</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.filterContainer}>
                {renderFilterButton('upcoming', 'Upcoming')}
                {renderFilterButton('today', 'Today')}
                {renderFilterButton('all', 'All Events')}
            </View>

            {loading && !refreshing ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#4285F4" />
                </View>
            ) : (
                <FlatList
                    data={events}
                    renderItem={renderEvent}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.eventsList}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No events found</Text>
                            <Text style={styles.emptySubtext}>
                                Tap the + button to add a new event
                            </Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity style={styles.addButton} onPress={handleAddEvent}>
                <Text style={styles.addButtonText}>+</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 20,
        backgroundColor: '#4285F4',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: 'white',
    },
    logoutButton: {
        padding: 8,
    },
    logoutButtonText: {
        color: 'white',
        fontWeight: '500',
    },
    filterContainer: {
        flexDirection: 'row',
        padding: 12,
        backgroundColor: 'white',
        borderBottomWidth: 1,
        borderBottomColor: '#E0E0E0',
    },
    filterButton: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        marginRight: 8,
        borderRadius: 16,
        backgroundColor: '#F1F3F4',
    },
    activeFilterButton: {
        backgroundColor: '#E8F0FE',
    },
    filterButtonText: {
        fontSize: 14,
        color: '#5F6368',
    },
    activeFilterButtonText: {
        color: '#1A73E8',
        fontWeight: '500',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    eventsList: {
        padding: 16,
    },
    eventCard: {
        backgroundColor: 'white',
        borderRadius: 8,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    pastEvent: {
        opacity: 0.7,
    },
    eventHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    eventTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#202124',
        flex: 1,
    },
    colorIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginLeft: 8,
    },
    eventDetails: {
        marginTop: 4,
    },
    eventDate: {
        fontSize: 14,
        color: '#5F6368',
        marginBottom: 2,
    },
    eventTime: {
        fontSize: 14,
        color: '#5F6368',
        marginBottom: 4,
    },
    eventLocation: {
        fontSize: 14,
        color: '#5F6368',
        marginTop: 4,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 60,
        padding: 20,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '500',
        color: '#5F6368',
        marginBottom: 8,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#80868B',
        textAlign: 'center',
    },
    addButton: {
        position: 'absolute',
        right: 20,
        bottom: 20,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#4285F4',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
    },
    addButtonText: {
        fontSize: 30,
        color: 'white',
        fontWeight: '300',
    },
});

export default HomeScreen; 