import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    StyleSheet,
    FlatList,
    Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Calendar } from 'react-native-calendars';
import { fetchEvents } from '../services/calendarService';
import { formatTime, getDateString } from '../utils/dateUtils';

const CalendarViewScreen = () => {
    const navigation = useNavigation();
    const [isLoading, setIsLoading] = useState(true);
    const [events, setEvents] = useState([]);
    const [selectedDate, setSelectedDate] = useState(getDateString(new Date()));
    const [markedDates, setMarkedDates] = useState({});

    // Refetch events when screen comes into focus
    useFocusEffect(
        React.useCallback(() => {
            loadEvents();
            return () => { };
        }, [])
    );

    // Initial load of events
    useEffect(() => {
        loadEvents();
    }, []);

    // Update marked dates when events change
    useEffect(() => {
        updateMarkedDates();
    }, [events]);

    const loadEvents = async () => {
        try {
            setIsLoading(true);
            // Get 30 days before and 60 days after today
            const today = new Date();
            const timeMin = new Date(today);
            timeMin.setDate(today.getDate() - 30);
            const timeMax = new Date(today);
            timeMax.setDate(today.getDate() + 60);

            const eventsData = await fetchEvents(timeMin, timeMax);
            setEvents(eventsData);
            setIsLoading(false);
        } catch (error) {
            console.error('Error loading events:', error);
            Alert.alert('Error', 'Failed to load calendar events');
            setIsLoading(false);
        }
    };

    const updateMarkedDates = () => {
        const marked = {};

        // First mark the selected date
        marked[selectedDate] = { selected: true, selectedColor: '#0066cc' };

        // Then mark dates with events
        events.forEach(event => {
            if (event.start && event.start.dateTime) {
                const eventDate = getDateString(new Date(event.start.dateTime));

                // If it's the selected date, merge with selected properties
                if (eventDate === selectedDate) {
                    marked[eventDate] = {
                        ...marked[eventDate],
                        selected: true,
                        selectedColor: '#0066cc',
                        marked: true,
                        dotColor: '#ff6b6b'
                    };
                } else {
                    // Otherwise just mark it with a dot
                    marked[eventDate] = {
                        ...marked[eventDate],
                        marked: true,
                        dotColor: '#ff6b6b'
                    };
                }
            }
        });

        setMarkedDates(marked);
    };

    const handleDateSelect = (day) => {
        setSelectedDate(day.dateString);
    };

    const getEventsForSelectedDate = () => {
        return events.filter(event => {
            if (event.start && event.start.dateTime) {
                const eventDate = getDateString(new Date(event.start.dateTime));
                return eventDate === selectedDate;
            }
            return false;
        });
    };

    const navigateToEventDetails = (eventId) => {
        navigation.navigate('EventDetails', { eventId });
    };

    const navigateToAddEvent = () => {
        // Pre-set the selected date for the new event
        const selectedDateObj = new Date(selectedDate);
        navigation.navigate('AddEvent', { preSelectedDate: selectedDateObj });
    };

    const getEventColorStyle = (colorId) => {
        // Map colorId to actual colors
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

        return {
            backgroundColor: colorId && colorMap[colorId] ? colorMap[colorId] : '#4285f4', // Default blue
        };
    };

    const renderEventItem = ({ item }) => {
        const startDateTime = new Date(item.start.dateTime);
        const endDateTime = new Date(item.end.dateTime);

        return (
            <TouchableOpacity
                style={[styles.eventItem, getEventColorStyle(item.colorId)]}
                onPress={() => navigateToEventDetails(item.id)}
            >
                <View style={styles.eventTimeContainer}>
                    <Text style={styles.eventTime}>{formatTime(startDateTime)}</Text>
                    <Text style={styles.eventTime}>-</Text>
                    <Text style={styles.eventTime}>{formatTime(endDateTime)}</Text>
                </View>
                <View style={styles.eventDetailsContainer}>
                    <Text style={styles.eventTitle} numberOfLines={1}>{item.summary}</Text>
                    {item.location && <Text style={styles.eventLocation} numberOfLines={1}>{item.location}</Text>}
                </View>
            </TouchableOpacity>
        );
    };

    const renderEmptyDate = () => (
        <View style={styles.emptyDate}>
            <Text style={styles.emptyDateText}>No events scheduled for this date</Text>
            <TouchableOpacity style={styles.addButton} onPress={navigateToAddEvent}>
                <Text style={styles.addButtonText}>Add Event</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            <Calendar
                current={selectedDate}
                onDayPress={handleDateSelect}
                markedDates={markedDates}
                theme={{
                    calendarBackground: '#ffffff',
                    textSectionTitleColor: '#333',
                    selectedDayBackgroundColor: '#0066cc',
                    selectedDayTextColor: '#ffffff',
                    todayTextColor: '#0066cc',
                    dayTextColor: '#333',
                    textDisabledColor: '#d9e1e8',
                    dotColor: '#ff6b6b',
                    selectedDotColor: '#ffffff',
                    arrowColor: '#0066cc',
                    monthTextColor: '#333',
                    indicatorColor: '#0066cc',
                    textDayFontWeight: '300',
                    textMonthFontWeight: 'bold',
                    textDayHeaderFontWeight: '300',
                    textDayFontSize: 16,
                    textMonthFontSize: 16,
                    textDayHeaderFontSize: 14
                }}
            />

            <View style={styles.selectedDateHeader}>
                <Text style={styles.selectedDateText}>
                    {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </Text>
                <TouchableOpacity
                    style={styles.addEventButton}
                    onPress={navigateToAddEvent}
                >
                    <Text style={styles.addEventButtonText}>+</Text>
                </TouchableOpacity>
            </View>

            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#0066cc" />
                    <Text style={styles.loadingText}>Loading events...</Text>
                </View>
            ) : (
                <FlatList
                    data={getEventsForSelectedDate()}
                    keyExtractor={item => item.id}
                    renderItem={renderEventItem}
                    ListEmptyComponent={renderEmptyDate}
                    contentContainerStyle={styles.eventsList}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f7f7f7',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#333',
    },
    selectedDateHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        backgroundColor: '#e6f7ff',
        borderBottomWidth: 1,
        borderBottomColor: '#d1e8ff',
    },
    selectedDateText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    addEventButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#0066cc',
        justifyContent: 'center',
        alignItems: 'center',
    },
    addEventButtonText: {
        fontSize: 20,
        color: '#fff',
        fontWeight: 'bold',
    },
    eventsList: {
        flexGrow: 1,
        padding: 10,
    },
    eventItem: {
        flexDirection: 'row',
        padding: 15,
        marginVertical: 5,
        borderRadius: 5,
        backgroundColor: '#4285f4',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 1.5,
    },
    eventTimeContainer: {
        width: 70,
        justifyContent: 'center',
        alignItems: 'center',
        borderRightWidth: 1,
        borderRightColor: 'rgba(255, 255, 255, 0.3)',
        marginRight: 15,
    },
    eventTime: {
        fontSize: 12,
        color: 'white',
    },
    eventDetailsContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    eventTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 4,
    },
    eventLocation: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    emptyDate: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 30,
    },
    emptyDateText: {
        fontSize: 16,
        color: '#999',
        marginBottom: 20,
    },
    addButton: {
        backgroundColor: '#0066cc',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 5,
    },
    addButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default CalendarViewScreen; 