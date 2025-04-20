import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { updateEvent, getEventById, checkConflicts } from '../services/calendarService';
import { formatDate, formatTime, getDateObject, combineDateTime } from '../utils/dateUtils';
import Modal from 'react-native-modal';

const EditEventScreen = () => {
    const navigation = useNavigation();
    const route = useRoute();
    const { eventId } = route.params;

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [startDate, setStartDate] = useState(new Date());
    const [endDate, setEndDate] = useState(new Date(new Date().getTime() + 60 * 60 * 1000));
    const [isStartDatePickerVisible, setStartDatePickerVisible] = useState(false);
    const [isStartTimePickerVisible, setStartTimePickerVisible] = useState(false);
    const [isEndDatePickerVisible, setEndDatePickerVisible] = useState(false);
    const [isEndTimePickerVisible, setEndTimePickerVisible] = useState(false);
    const [showConflictModal, setShowConflictModal] = useState(false);
    const [conflictingEvent, setConflictingEvent] = useState(null);
    const [resolveChoice, setResolveChoice] = useState('keep-new');
    const [alternateTime, setAlternateTime] = useState(null);
    const [isAlternateTimePickerVisible, setAlternateTimePickerVisible] = useState(false);

    useEffect(() => {
        fetchEventDetails();
    }, [eventId]);

    const fetchEventDetails = async () => {
        try {
            setIsLoading(true);
            const eventData = await getEventById(eventId);

            setTitle(eventData.summary || '');
            setDescription(eventData.description || '');
            setLocation(eventData.location || '');

            if (eventData.start && eventData.start.dateTime) {
                setStartDate(new Date(eventData.start.dateTime));
            }

            if (eventData.end && eventData.end.dateTime) {
                setEndDate(new Date(eventData.end.dateTime));
            }

            setIsLoading(false);
        } catch (error) {
            console.error('Error fetching event details:', error);
            Alert.alert('Error', 'Failed to load event details');
            setIsLoading(false);
            navigation.goBack();
        }
    };

    const showStartDatePicker = () => setStartDatePickerVisible(true);
    const hideStartDatePicker = () => setStartDatePickerVisible(false);
    const showStartTimePicker = () => setStartTimePickerVisible(true);
    const hideStartTimePicker = () => setStartTimePickerVisible(false);
    const showEndDatePicker = () => setEndDatePickerVisible(true);
    const hideEndDatePicker = () => setEndDatePickerVisible(false);
    const showEndTimePicker = () => setEndTimePickerVisible(true);
    const hideEndTimePicker = () => setEndTimePickerVisible(false);
    const showAlternateTimePicker = () => setAlternateTimePickerVisible(true);
    const hideAlternateTimePicker = () => setAlternateTimePickerVisible(false);

    const handleStartDateConfirm = (date) => {
        setStartDate(combineDateTime(date, startDate));
        hideStartDatePicker();
    };

    const handleStartTimeConfirm = (time) => {
        setStartDate(combineDateTime(startDate, time));
        hideStartTimePicker();

        // If end time is before start time, adjust end time
        if (endDate < new Date(time.getTime() + 60 * 60 * 1000)) {
            setEndDate(new Date(time.getTime() + 60 * 60 * 1000));
        }
    };

    const handleEndDateConfirm = (date) => {
        setEndDate(combineDateTime(date, endDate));
        hideEndDatePicker();
    };

    const handleEndTimeConfirm = (time) => {
        setEndDate(combineDateTime(endDate, time));
        hideEndTimePicker();
    };

    const handleAlternateTimeConfirm = (time) => {
        setAlternateTime(time);
        hideAlternateTimePicker();
    };

    const validateForm = () => {
        if (!title.trim()) {
            Alert.alert('Error', 'Title is required');
            return false;
        }

        if (endDate <= startDate) {
            Alert.alert('Error', 'End time must be after start time');
            return false;
        }

        return true;
    };

    const handleUpdate = async () => {
        if (!validateForm()) return;

        try {
            setIsSaving(true);

            // Check for conflicts
            const conflicts = await checkConflicts(startDate, endDate, eventId);

            if (conflicts && conflicts.length > 0) {
                setConflictingEvent(conflicts[0]);
                setShowConflictModal(true);
                setIsSaving(false);
                return;
            }

            await saveEvent();

        } catch (error) {
            console.error('Error checking conflicts:', error);
            setIsSaving(false);
            Alert.alert('Error', 'Failed to update event. Please try again.');
        }
    };

    const saveEvent = async (resolvedData = null) => {
        try {
            setIsSaving(true);

            const eventData = resolvedData || {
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

            await updateEvent(eventId, eventData);

            setIsSaving(false);
            Alert.alert('Success', 'Event updated successfully');
            navigation.goBack();

        } catch (error) {
            console.error('Error updating event:', error);
            setIsSaving(false);
            Alert.alert('Error', 'Failed to update event. Please try again.');
        }
    };

    const handleResolveConflict = async () => {
        try {
            let resolvedData = {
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

            if (resolveChoice === 'keep-existing') {
                setShowConflictModal(false);
                navigation.goBack();
                return;
            } else if (resolveChoice === 'reschedule-existing' && alternateTime) {
                // Logic to reschedule the existing event would go here
                // This would require calling the updateEvent API for the conflicting event
                Alert.alert('Info', 'The conflicting event would be rescheduled (not implemented in this demo)');
            }

            await saveEvent(resolvedData);
            setShowConflictModal(false);

        } catch (error) {
            console.error('Error resolving conflict:', error);
            Alert.alert('Error', 'Failed to resolve conflict. Please try again.');
        }
    };

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0066cc" />
                <Text style={styles.loadingText}>Loading event details...</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container}>
            <View style={styles.formContainer}>
                <Text style={styles.label}>Title</Text>
                <TextInput
                    style={styles.input}
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Event title"
                    placeholderTextColor="#999"
                />

                <Text style={styles.label}>Location</Text>
                <TextInput
                    style={styles.input}
                    value={location}
                    onChangeText={setLocation}
                    placeholder="Location (optional)"
                    placeholderTextColor="#999"
                />

                <Text style={styles.label}>Description</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Description (optional)"
                    placeholderTextColor="#999"
                    multiline
                    numberOfLines={4}
                />

                <Text style={styles.label}>Start</Text>
                <View style={styles.dateTimeContainer}>
                    <TouchableOpacity style={styles.dateTimeButton} onPress={showStartDatePicker}>
                        <Text style={styles.dateTimeButtonText}>{formatDate(startDate)}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.dateTimeButton} onPress={showStartTimePicker}>
                        <Text style={styles.dateTimeButtonText}>{formatTime(startDate)}</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.label}>End</Text>
                <View style={styles.dateTimeContainer}>
                    <TouchableOpacity style={styles.dateTimeButton} onPress={showEndDatePicker}>
                        <Text style={styles.dateTimeButtonText}>{formatDate(endDate)}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.dateTimeButton} onPress={showEndTimePicker}>
                        <Text style={styles.dateTimeButtonText}>{formatTime(endDate)}</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.buttonContainer}>
                    <TouchableOpacity
                        style={[styles.button, styles.cancelButton]}
                        onPress={() => navigation.goBack()}
                        disabled={isSaving}
                    >
                        <Text style={styles.buttonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.button, styles.saveButton, isSaving && styles.disabledButton]}
                        onPress={handleUpdate}
                        disabled={isSaving}
                    >
                        {isSaving ? (
                            <ActivityIndicator size="small" color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Update Event</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            {/* Date & Time Pickers */}
            <DateTimePickerModal
                isVisible={isStartDatePickerVisible}
                mode="date"
                onConfirm={handleStartDateConfirm}
                onCancel={hideStartDatePicker}
                date={startDate}
            />
            <DateTimePickerModal
                isVisible={isStartTimePickerVisible}
                mode="time"
                onConfirm={handleStartTimeConfirm}
                onCancel={hideStartTimePicker}
                date={startDate}
            />
            <DateTimePickerModal
                isVisible={isEndDatePickerVisible}
                mode="date"
                onConfirm={handleEndDateConfirm}
                onCancel={hideEndDatePicker}
                date={endDate}
                minimumDate={startDate}
            />
            <DateTimePickerModal
                isVisible={isEndTimePickerVisible}
                mode="time"
                onConfirm={handleEndTimeConfirm}
                onCancel={hideEndTimePicker}
                date={endDate}
            />
            <DateTimePickerModal
                isVisible={isAlternateTimePickerVisible}
                mode="datetime"
                onConfirm={handleAlternateTimeConfirm}
                onCancel={hideAlternateTimePicker}
                date={alternateTime || new Date(endDate.getTime() + 60 * 60 * 1000)}
            />

            {/* Conflict Resolution Modal */}
            <Modal isVisible={showConflictModal} onBackdropPress={() => setShowConflictModal(false)}>
                <View style={styles.modalContainer}>
                    <Text style={styles.modalTitle}>Scheduling Conflict Detected</Text>

                    <View style={styles.conflictInfo}>
                        <Text style={styles.conflictLabel}>New Event:</Text>
                        <Text style={styles.conflictText}>{title}</Text>
                        <Text style={styles.conflictText}>
                            {formatDate(startDate)} {formatTime(startDate)} - {formatTime(endDate)}
                        </Text>

                        {conflictingEvent && (
                            <>
                                <Text style={[styles.conflictLabel, { marginTop: 15 }]}>Conflicts with:</Text>
                                <Text style={styles.conflictText}>{conflictingEvent.summary}</Text>
                                <Text style={styles.conflictText}>
                                    {formatDate(new Date(conflictingEvent.start.dateTime))} {formatTime(new Date(conflictingEvent.start.dateTime))} - {formatTime(new Date(conflictingEvent.end.dateTime))}
                                </Text>
                            </>
                        )}
                    </View>

                    <Text style={styles.modalSubtitle}>How would you like to resolve this?</Text>

                    <TouchableOpacity
                        style={[styles.resolveOption, resolveChoice === 'keep-new' && styles.selectedOption]}
                        onPress={() => setResolveChoice('keep-new')}
                    >
                        <Text style={styles.resolveOptionText}>Keep my update (may overlap)</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.resolveOption, resolveChoice === 'keep-existing' && styles.selectedOption]}
                        onPress={() => setResolveChoice('keep-existing')}
                    >
                        <Text style={styles.resolveOptionText}>Cancel my update</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.resolveOption, resolveChoice === 'reschedule-existing' && styles.selectedOption]}
                        onPress={() => setResolveChoice('reschedule-existing')}
                    >
                        <Text style={styles.resolveOptionText}>Reschedule conflicting event</Text>
                    </TouchableOpacity>

                    {resolveChoice === 'reschedule-existing' && (
                        <TouchableOpacity
                            style={styles.alternateTimeButton}
                            onPress={showAlternateTimePicker}
                        >
                            <Text style={styles.alternateTimeText}>
                                {alternateTime ? `${formatDate(alternateTime)} ${formatTime(alternateTime)}` : 'Pick alternate time'}
                            </Text>
                        </TouchableOpacity>
                    )}

                    <View style={styles.modalButtonContainer}>
                        <TouchableOpacity
                            style={[styles.modalButton, styles.modalCancelButton]}
                            onPress={() => setShowConflictModal(false)}
                        >
                            <Text style={styles.modalButtonText}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.modalButton, styles.modalConfirmButton]}
                            onPress={handleResolveConflict}
                            disabled={resolveChoice === 'reschedule-existing' && !alternateTime}
                        >
                            <Text style={styles.modalButtonText}>Confirm</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </ScrollView>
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
        backgroundColor: '#f7f7f7',
    },
    loadingText: {
        marginTop: 10,
        fontSize: 16,
        color: '#333',
    },
    formContainer: {
        padding: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 5,
        marginTop: 15,
        color: '#333',
    },
    input: {
        backgroundColor: '#fff',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        fontSize: 16,
        color: '#333',
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    dateTimeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    dateTimeButton: {
        backgroundColor: '#fff',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        flex: 0.48,
        alignItems: 'center',
    },
    dateTimeButtonText: {
        fontSize: 16,
        color: '#333',
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 30,
        marginBottom: 20,
    },
    button: {
        borderRadius: 5,
        padding: 14,
        flex: 0.48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cancelButton: {
        backgroundColor: '#f0f0f0',
        borderWidth: 1,
        borderColor: '#ddd',
    },
    saveButton: {
        backgroundColor: '#0066cc',
    },
    disabledButton: {
        backgroundColor: '#7fb0e0',
    },
    buttonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    saveButtonText: {
        color: '#fff',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderRadius: 10,
        padding: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
        color: '#333',
        textAlign: 'center',
    },
    modalSubtitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginVertical: 10,
        color: '#333',
    },
    conflictInfo: {
        backgroundColor: '#f5f5f5',
        borderRadius: 5,
        padding: 15,
        marginBottom: 10,
    },
    conflictLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 5,
    },
    conflictText: {
        fontSize: 14,
        color: '#555',
        marginBottom: 3,
    },
    resolveOption: {
        backgroundColor: '#f0f0f0',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 12,
        marginVertical: 5,
    },
    selectedOption: {
        backgroundColor: '#e6f7ff',
        borderColor: '#0066cc',
    },
    resolveOptionText: {
        fontSize: 14,
        color: '#333',
    },
    alternateTimeButton: {
        backgroundColor: '#f8f8f8',
        borderRadius: 5,
        borderWidth: 1,
        borderColor: '#ddd',
        padding: 10,
        marginTop: 5,
        alignItems: 'center',
    },
    alternateTimeText: {
        fontSize: 14,
        color: '#0066cc',
    },
    modalButtonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 20,
    },
    modalButton: {
        borderRadius: 5,
        padding: 12,
        flex: 0.48,
        alignItems: 'center',
    },
    modalCancelButton: {
        backgroundColor: '#f0f0f0',
        borderWidth: 1,
        borderColor: '#ddd',
    },
    modalConfirmButton: {
        backgroundColor: '#0066cc',
    },
    modalButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
    },
    modalCancelButtonText: {
        color: '#333',
    },
});

export default EditEventScreen; 