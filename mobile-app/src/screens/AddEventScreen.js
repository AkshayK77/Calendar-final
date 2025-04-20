import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { createEvent, checkConflicts } from '../services/calendar';
import { formatDate, formatTime, combineDateAndTime } from '../utils/dateUtils';
import ConflictResolutionModal from '../components/ConflictResolutionModal';

const AddEventScreen = ({ navigation }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [startDate, setStartDate] = useState(new Date());
    const [endDate, setEndDate] = useState(new Date(new Date().getTime() + 60 * 60 * 1000)); // 1 hour later
    const [showStartDatePicker, setShowStartDatePicker] = useState(false);
    const [showStartTimePicker, setShowStartTimePicker] = useState(false);
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);
    const [showEndTimePicker, setShowEndTimePicker] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showConflictModal, setShowConflictModal] = useState(false);
    const [conflictingEvent, setConflictingEvent] = useState(null);
    const [newEvent, setNewEvent] = useState(null);

    const handleStartDateConfirm = (date) => {
        setStartDate(date);
        setShowStartDatePicker(false);
        setShowStartTimePicker(true);
    };

    const handleStartTimeConfirm = (time) => {
        const combinedDateTime = combineDateAndTime(startDate, time);
        setStartDate(combinedDateTime);
        setShowStartTimePicker(false);
    };

    const handleEndDateConfirm = (date) => {
        setEndDate(date);
        setShowEndDatePicker(false);
        setShowEndTimePicker(true);
    };

    const handleEndTimeConfirm = (time) => {
        const combinedDateTime = combineDateAndTime(endDate, time);
        setEndDate(combinedDateTime);
        setShowEndTimePicker(false);
    };

    const validateForm = () => {
        if (!title.trim()) {
            Alert.alert('Error', 'Event title is required');
            return false;
        }

        if (startDate >= endDate) {
            Alert.alert('Error', 'End time must be after start time');
            return false;
        }

        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        try {
            setLoading(true);

            // Prepare event data for Google Calendar API
            const eventData = {
                summary: title,
                description,
                location,
                start: {
                    dateTime: startDate.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
                end: {
                    dateTime: endDate.toISOString(),
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                },
            };

            // Check for conflicts before creating
            const conflicts = await checkConflicts(eventData);

            if (conflicts && conflicts.length > 0) {
                // If conflicts found, show resolution modal
                setConflictingEvent(conflicts[0]);
                setNewEvent(eventData);
                setShowConflictModal(true);
            } else {
                // No conflicts, create the event
                await createEvent(eventData);
                Alert.alert('Success', 'Event created successfully');
                navigation.goBack();
            }
        } catch (error) {
            console.error('Error creating event', error);
            Alert.alert('Error', 'Failed to create event. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleConflictResolution = async (resolution) => {
        setShowConflictModal(false);

        try {
            setLoading(true);

            if (resolution.resolution === 'keep-new') {
                // Create new event and delete existing event
                await createEvent(newEvent);
                Alert.alert('Success', 'Event created and conflict resolved');
                navigation.goBack();
            } else if (resolution.resolution === 'keep-existing') {
                // Do nothing, just close modal
                Alert.alert('Canceled', 'Event creation canceled due to conflict');
            } else if (resolution.resolution === 'reschedule') {
                // Update the event that needs to be rescheduled
                if (resolution.eventToUpdate === 'new') {
                    // Create new event with updated time
                    await createEvent(resolution.updatedEvent);
                    Alert.alert('Success', 'Event rescheduled and created');
                    navigation.goBack();
                } else {
                    // Update existing event and create new one
                    await createEvent(newEvent);
                    Alert.alert('Success', 'Event created and conflict resolved');
                    navigation.goBack();
                }
            }
        } catch (error) {
            console.error('Error resolving conflict', error);
            Alert.alert('Error', 'Failed to resolve conflict. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
        >
            <ScrollView style={styles.container}>
                <View style={styles.formGroup}>
                    <Text style={styles.label}>Event Title*</Text>
                    <TextInput
                        style={styles.input}
                        value={title}
                        onChangeText={setTitle}
                        placeholder="Enter event title"
                        placeholderTextColor="#9AA0A6"
                    />
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Description</Text>
                    <TextInput
                        style={[styles.input, styles.textArea]}
                        value={description}
                        onChangeText={setDescription}
                        placeholder="Enter event description"
                        placeholderTextColor="#9AA0A6"
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                    />
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Location</Text>
                    <TextInput
                        style={styles.input}
                        value={location}
                        onChangeText={setLocation}
                        placeholder="Enter event location"
                        placeholderTextColor="#9AA0A6"
                    />
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Start Date and Time*</Text>
                    <TouchableOpacity
                        style={styles.datePickerButton}
                        onPress={() => setShowStartDatePicker(true)}
                    >
                        <Text style={styles.datePickerText}>
                            {formatDate(startDate, true)}
                        </Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>End Date and Time*</Text>
                    <TouchableOpacity
                        style={styles.datePickerButton}
                        onPress={() => setShowEndDatePicker(true)}
                    >
                        <Text style={styles.datePickerText}>
                            {formatDate(endDate, true)}
                        </Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    style={styles.createButton}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.createButtonText}>Create Event</Text>
                    )}
                </TouchableOpacity>
            </ScrollView>

            <DateTimePickerModal
                isVisible={showStartDatePicker}
                mode="date"
                onConfirm={handleStartDateConfirm}
                onCancel={() => setShowStartDatePicker(false)}
                date={startDate}
            />

            <DateTimePickerModal
                isVisible={showStartTimePicker}
                mode="time"
                onConfirm={handleStartTimeConfirm}
                onCancel={() => setShowStartTimePicker(false)}
                date={startDate}
            />

            <DateTimePickerModal
                isVisible={showEndDatePicker}
                mode="date"
                onConfirm={handleEndDateConfirm}
                onCancel={() => setShowEndDatePicker(false)}
                date={endDate}
            />

            <DateTimePickerModal
                isVisible={showEndTimePicker}
                mode="time"
                onConfirm={handleEndTimeConfirm}
                onCancel={() => setShowEndTimePicker(false)}
                date={endDate}
            />

            <ConflictResolutionModal
                visible={showConflictModal}
                newEvent={newEvent}
                conflictingEvent={conflictingEvent}
                onResolve={handleConflictResolution}
                onCancel={() => setShowConflictModal(false)}
            />
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
        backgroundColor: '#FFFFFF',
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: '500',
        color: '#202124',
        marginBottom: 8,
    },
    input: {
        borderWidth: 1,
        borderColor: '#DADCE0',
        borderRadius: 4,
        padding: 12,
        fontSize: 16,
        color: '#202124',
        backgroundColor: '#F8F9FA',
    },
    textArea: {
        height: 100,
    },
    datePickerButton: {
        borderWidth: 1,
        borderColor: '#DADCE0',
        borderRadius: 4,
        padding: 12,
        backgroundColor: '#F8F9FA',
    },
    datePickerText: {
        fontSize: 16,
        color: '#202124',
    },
    createButton: {
        backgroundColor: '#4285F4',
        borderRadius: 4,
        padding: 16,
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 40,
    },
    createButtonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '500',
    },
});

export default AddEventScreen; 