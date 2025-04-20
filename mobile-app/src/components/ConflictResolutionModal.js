import React, { useState } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    TextInput,
} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { formatDate, formatTime } from '../utils/dateUtils';

/**
 * Modal for resolving scheduling conflicts between events
 */
const ConflictResolutionModal = ({
    visible,
    newEvent,
    conflictingEvent,
    onResolve,
    onCancel,
}) => {
    const [resolution, setResolution] = useState('keep-new'); // 'keep-new', 'keep-existing', 'reschedule'
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showTimePicker, setShowTimePicker] = useState(false);
    const [rescheduleType, setRescheduleType] = useState(''); // 'new-start', 'new-end', 'existing-start', 'existing-end'
    const [rescheduleDate, setRescheduleDate] = useState(new Date());
    const [rescheduledNewEvent, setRescheduledNewEvent] = useState(newEvent ? { ...newEvent } : null);
    const [rescheduledExistingEvent, setRescheduledExistingEvent] = useState(conflictingEvent ? { ...conflictingEvent } : null);

    // Format event dates for display
    const formatEventDate = (event) => {
        if (!event) return {};
        const start = event.start?.dateTime || event.start?.date;
        const end = event.end?.dateTime || event.end?.date;

        return {
            date: formatDate(start, false),
            time: `${formatTime(start)} - ${formatTime(end)}`,
        };
    };

    const newEventDates = formatEventDate(newEvent);
    const existingEventDates = formatEventDate(conflictingEvent);

    const handleDateConfirm = (date) => {
        setRescheduleDate(date);
        setShowDatePicker(false);
        setShowTimePicker(true);
    };

    const handleTimeConfirm = (datetime) => {
        setShowTimePicker(false);

        // Update the appropriate event and field
        if (rescheduleType === 'new-start') {
            const updatedEvent = { ...rescheduledNewEvent };
            updatedEvent.start = { ...updatedEvent.start, dateTime: datetime.toISOString() };
            setRescheduledNewEvent(updatedEvent);
        } else if (rescheduleType === 'new-end') {
            const updatedEvent = { ...rescheduledNewEvent };
            updatedEvent.end = { ...updatedEvent.end, dateTime: datetime.toISOString() };
            setRescheduledNewEvent(updatedEvent);
        } else if (rescheduleType === 'existing-start') {
            const updatedEvent = { ...rescheduledExistingEvent };
            updatedEvent.start = { ...updatedEvent.start, dateTime: datetime.toISOString() };
            setRescheduledExistingEvent(updatedEvent);
        } else if (rescheduleType === 'existing-end') {
            const updatedEvent = { ...rescheduledExistingEvent };
            updatedEvent.end = { ...updatedEvent.end, dateTime: datetime.toISOString() };
            setRescheduledExistingEvent(updatedEvent);
        }
    };

    const handleResolve = () => {
        if (resolution === 'reschedule') {
            // Determine which event to update
            if (rescheduleType.startsWith('new')) {
                onResolve({
                    resolution,
                    updatedEvent: rescheduledNewEvent,
                    eventToUpdate: 'new',
                });
            } else {
                onResolve({
                    resolution,
                    updatedEvent: rescheduledExistingEvent,
                    eventToUpdate: 'existing',
                });
            }
        } else {
            onResolve({
                resolution,
            });
        }
    };

    const showDateTimePicker = (type) => {
        setRescheduleType(type);
        setShowDatePicker(true);
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Scheduling Conflict Detected</Text>
                    </View>

                    <ScrollView style={styles.modalContent}>
                        <Text style={styles.sectionTitle}>New Event</Text>
                        <View style={styles.eventCard}>
                            <Text style={styles.eventTitle}>{newEvent?.summary}</Text>
                            <Text style={styles.eventDetail}>{newEventDates.date}</Text>
                            <Text style={styles.eventDetail}>{newEventDates.time}</Text>
                            {newEvent?.location && (
                                <Text style={styles.eventDetail}>Location: {newEvent.location}</Text>
                            )}
                        </View>

                        <Text style={styles.sectionTitle}>Conflicting Event</Text>
                        <View style={styles.eventCard}>
                            <Text style={styles.eventTitle}>{conflictingEvent?.summary}</Text>
                            <Text style={styles.eventDetail}>{existingEventDates.date}</Text>
                            <Text style={styles.eventDetail}>{existingEventDates.time}</Text>
                            {conflictingEvent?.location && (
                                <Text style={styles.eventDetail}>Location: {conflictingEvent.location}</Text>
                            )}
                        </View>

                        <Text style={styles.sectionTitle}>Resolution Options</Text>

                        <TouchableOpacity
                            style={[
                                styles.optionButton,
                                resolution === 'keep-new' && styles.selectedOption,
                            ]}
                            onPress={() => setResolution('keep-new')}
                        >
                            <Text style={styles.optionText}>Keep New Event</Text>
                            <Text style={styles.optionDescription}>
                                The new event will be scheduled as planned, and the existing event will be canceled.
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.optionButton,
                                resolution === 'keep-existing' && styles.selectedOption,
                            ]}
                            onPress={() => setResolution('keep-existing')}
                        >
                            <Text style={styles.optionText}>Keep Existing Event</Text>
                            <Text style={styles.optionDescription}>
                                The existing event will remain unchanged, and the new event will not be created.
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.optionButton,
                                resolution === 'reschedule' && styles.selectedOption,
                            ]}
                            onPress={() => setResolution('reschedule')}
                        >
                            <Text style={styles.optionText}>Reschedule an Event</Text>
                            <Text style={styles.optionDescription}>
                                Select which event and time to reschedule.
                            </Text>
                        </TouchableOpacity>

                        {resolution === 'reschedule' && (
                            <View style={styles.rescheduleContainer}>
                                <Text style={styles.rescheduleTitle}>Select which event to reschedule:</Text>

                                <View style={styles.rescheduleOptions}>
                                    <TouchableOpacity
                                        style={styles.rescheduleButton}
                                        onPress={() => showDateTimePicker('new-start')}
                                    >
                                        <Text style={styles.rescheduleButtonText}>Change New Event Start</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.rescheduleButton}
                                        onPress={() => showDateTimePicker('new-end')}
                                    >
                                        <Text style={styles.rescheduleButtonText}>Change New Event End</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.rescheduleButton}
                                        onPress={() => showDateTimePicker('existing-start')}
                                    >
                                        <Text style={styles.rescheduleButtonText}>Change Existing Event Start</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.rescheduleButton}
                                        onPress={() => showDateTimePicker('existing-end')}
                                    >
                                        <Text style={styles.rescheduleButtonText}>Change Existing Event End</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                    </ScrollView>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            onPress={onCancel}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.resolveButton}
                            onPress={handleResolve}
                        >
                            <Text style={styles.resolveButtonText}>Resolve Conflict</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            <DateTimePickerModal
                isVisible={showDatePicker}
                mode="date"
                onConfirm={handleDateConfirm}
                onCancel={() => setShowDatePicker(false)}
                date={rescheduleDate}
            />

            <DateTimePickerModal
                isVisible={showTimePicker}
                mode="time"
                onConfirm={handleTimeConfirm}
                onCancel={() => setShowTimePicker(false)}
                date={rescheduleDate}
            />
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
        width: '90%',
        backgroundColor: 'white',
        borderRadius: 12,
        overflow: 'hidden',
        maxHeight: '80%',
    },
    modalHeader: {
        padding: 16,
        backgroundColor: '#4285F4',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: 'white',
    },
    modalContent: {
        padding: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#202124',
        marginVertical: 8,
    },
    eventCard: {
        backgroundColor: '#F8F9FA',
        borderRadius: 8,
        padding: 12,
        marginBottom: 16,
    },
    eventTitle: {
        fontSize: 16,
        fontWeight: '500',
        color: '#202124',
        marginBottom: 4,
    },
    eventDetail: {
        fontSize: 14,
        color: '#5F6368',
        marginBottom: 2,
    },
    optionButton: {
        padding: 12,
        borderRadius: 8,
        backgroundColor: '#F1F3F4',
        marginBottom: 10,
    },
    selectedOption: {
        backgroundColor: '#E8F0FE',
        borderWidth: 1,
        borderColor: '#4285F4',
    },
    optionText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#202124',
        marginBottom: 4,
    },
    optionDescription: {
        fontSize: 14,
        color: '#5F6368',
    },
    rescheduleContainer: {
        marginTop: 8,
    },
    rescheduleTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#202124',
        marginBottom: 8,
    },
    rescheduleOptions: {
        flexDirection: 'column',
    },
    rescheduleButton: {
        padding: 10,
        backgroundColor: '#E8F0FE',
        borderRadius: 6,
        marginBottom: 8,
    },
    rescheduleButtonText: {
        fontSize: 14,
        color: '#1A73E8',
        textAlign: 'center',
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#E0E0E0',
    },
    cancelButton: {
        padding: 10,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#E0E0E0',
        minWidth: 100,
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#5F6368',
    },
    resolveButton: {
        padding: 10,
        borderRadius: 4,
        backgroundColor: '#4285F4',
        minWidth: 150,
        alignItems: 'center',
    },
    resolveButtonText: {
        fontSize: 14,
        fontWeight: '500',
        color: 'white',
    },
});

export default ConflictResolutionModal; 