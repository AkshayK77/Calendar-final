import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { updateEvent, deleteEvent } from '../services/calendar';
import { formatDate, formatTime, isPastDate } from '../utils/dateUtils';

const EventDetailsScreen = ({ route, navigation }) => {
    const { event } = route.params;
    const [loading, setLoading] = useState(false);

    const startDateTime = event?.start?.dateTime || event?.start?.date;
    const endDateTime = event?.end?.dateTime || event?.end?.date;
    const isEventPast = isPastDate(endDateTime);

    const handleEdit = () => {
        navigation.navigate('EditEvent', { event });
    };

    const handleDelete = async () => {
        Alert.alert(
            'Confirm Delete',
            'Are you sure you want to delete this event?',
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: confirmDelete,
                },
            ]
        );
    };

    const confirmDelete = async () => {
        try {
            setLoading(true);
            await deleteEvent(event.id);
            Alert.alert('Success', 'Event deleted successfully');
            navigation.goBack();
        } catch (error) {
            console.error('Error deleting event', error);
            Alert.alert('Error', 'Failed to delete event. Please try again.');
        } finally {
            setLoading(false);
        }
    };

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

    if (!event) {
        return (
            <View style={styles.loadingContainer}>
                <Text>Event details not available</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#4285F4" />
                </View>
            ) : (
                <>
                    <ScrollView style={styles.detailsContainer}>
                        <View
                            style={[
                                styles.eventHeader,
                                event.colorId && { borderLeftColor: getColorForId(event.colorId) }
                            ]}
                        >
                            <Text style={styles.eventTitle}>{event.summary}</Text>
                            {isEventPast && (
                                <View style={styles.pastEventBadge}>
                                    <Text style={styles.pastEventText}>Past</Text>
                                </View>
                            )}
                        </View>

                        <View style={styles.detailSection}>
                            <Text style={styles.sectionTitle}>Date & Time</Text>
                            <Text style={styles.detailText}>
                                {formatDate(startDateTime, false)}
                            </Text>
                            <Text style={styles.detailText}>
                                {formatTime(startDateTime)} - {formatTime(endDateTime)}
                            </Text>
                        </View>

                        {event.location && (
                            <View style={styles.detailSection}>
                                <Text style={styles.sectionTitle}>Location</Text>
                                <Text style={styles.detailText}>{event.location}</Text>
                            </View>
                        )}

                        {event.description && (
                            <View style={styles.detailSection}>
                                <Text style={styles.sectionTitle}>Description</Text>
                                <Text style={styles.detailText}>{event.description}</Text>
                            </View>
                        )}

                        {event.attendees && event.attendees.length > 0 && (
                            <View style={styles.detailSection}>
                                <Text style={styles.sectionTitle}>Attendees</Text>
                                {event.attendees.map((attendee, index) => (
                                    <Text key={index} style={styles.detailText}>
                                        {attendee.email} {attendee.responseStatus === 'accepted' ? '✓' : ''}
                                    </Text>
                                ))}
                            </View>
                        )}

                        {event.reminders && event.reminders.overrides && event.reminders.overrides.length > 0 && (
                            <View style={styles.detailSection}>
                                <Text style={styles.sectionTitle}>Reminders</Text>
                                {event.reminders.overrides.map((reminder, index) => (
                                    <Text key={index} style={styles.detailText}>
                                        {reminder.minutes} minutes before
                                    </Text>
                                ))}
                            </View>
                        )}

                        <View style={styles.actionButtonContainer}>
                            <TouchableOpacity
                                style={[styles.actionButton, styles.editButton]}
                                onPress={handleEdit}
                                disabled={loading}
                            >
                                <Text style={styles.actionButtonText}>Edit</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.actionButton, styles.deleteButton]}
                                onPress={handleDelete}
                                disabled={loading}
                            >
                                <Text style={styles.deleteButtonText}>Delete</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailsContainer: {
        flex: 1,
        padding: 16,
    },
    eventHeader: {
        borderLeftWidth: 5,
        borderLeftColor: '#4285F4',
        paddingLeft: 12,
        marginBottom: 24,
        backgroundColor: '#F8F9FA',
        padding: 16,
        borderRadius: 4,
    },
    eventTitle: {
        fontSize: 22,
        fontWeight: '600',
        color: '#202124',
        marginBottom: 8,
    },
    pastEventBadge: {
        backgroundColor: '#DADCE0',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 16,
        alignSelf: 'flex-start',
        marginTop: 8,
    },
    pastEventText: {
        fontSize: 12,
        color: '#5F6368',
        fontWeight: '500',
    },
    detailSection: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#202124',
        marginBottom: 8,
    },
    detailText: {
        fontSize: 16,
        color: '#5F6368',
        marginBottom: 4,
    },
    actionButtonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 24,
        marginBottom: 40,
    },
    actionButton: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 4,
        flex: 1,
        alignItems: 'center',
        marginHorizontal: 8,
    },
    editButton: {
        backgroundColor: '#4285F4',
    },
    deleteButton: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#EA4335',
    },
    actionButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '500',
    },
    deleteButtonText: {
        color: '#EA4335',
        fontSize: 16,
        fontWeight: '500',
    },
});

export default EventDetailsScreen; 