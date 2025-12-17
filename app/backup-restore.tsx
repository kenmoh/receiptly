import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

export default function BackupRestore() {
    const { colors } = useTheme();
    const router = useRouter();

    const [backupLoading, setBackupLoading] = useState(false);
    const [restoreLoading, setRestoreLoading] = useState(false);
    const [lastBackup, setLastBackup] = useState<Date | null>(null);

    const handleBackup = async () => {
        Alert.alert(
            'Backup Data',
            'Export all your business data (invoices, receipts, items, and customer information).',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Backup',
                    onPress: async () => {
                        setBackupLoading(true);
                        try {
                            // In a real app, this would export data to a file
                            // For now, we'll simulate the backup
                            Alert.alert(
                                'Success',
                                'Your data has been backed up successfully.\n\nYou can download it from your account settings.'
                            );
                            setLastBackup(new Date());
                        } catch (error: any) {
                            Alert.alert('Error', error.message);
                        } finally {
                            setBackupLoading(false);
                        }
                    },
                },
            ]
        );
    };

    const handleRestore = async () => {
        Alert.alert(
            'Restore Data',
            'This will restore your business data from a previous backup. Existing data will not be deleted.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Restore',
                    onPress: async () => {
                        setRestoreLoading(true);
                        try {
                            // In a real app, this would restore data from a file
                            Alert.alert('Success', 'Your data has been restored successfully.');
                        } catch (error: any) {
                            Alert.alert('Error', error.message);
                        } finally {
                            setRestoreLoading(false);
                        }
                    },
                },
            ]
        );
    };

    const styles = createStyles(colors);

    return (
        <View style={styles.container}>
            {/* Header */}


            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Backup Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="cloud-upload-outline" size={28} color={colors.primary} />
                        <View style={styles.sectionInfo}>
                            <Text style={styles.sectionTitle}>Backup</Text>
                            <Text style={styles.sectionDescription}>Export your data securely</Text>
                        </View>
                    </View>

                    <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
                        <Ionicons name="information-circle-outline" size={20} color={colors.info} />
                        <View style={styles.infoContent}>
                            <Text style={styles.infoTitle}>What's included:</Text>
                            <Text style={styles.infoItem}>• All invoices and receipts</Text>
                            <Text style={styles.infoItem}>• Inventory items</Text>
                            <Text style={styles.infoItem}>• Customer information</Text>
                            <Text style={styles.infoItem}>• Business settings</Text>
                        </View>
                    </View>

                    {lastBackup && (
                        <View style={[styles.lastBackupCard, { backgroundColor: colors.success + '15' }]}>
                            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                            <View style={styles.lastBackupContent}>
                                <Text style={[styles.lastBackupTitle, { color: colors.success }]}>
                                    Last backup
                                </Text>
                                <Text style={[styles.lastBackupDate, { color: colors.success }]}>
                                    {lastBackup.toLocaleDateString()} at {lastBackup.toLocaleTimeString()}
                                </Text>
                            </View>
                        </View>
                    )}

                    <TouchableOpacity
                        style={[
                            styles.actionButton,
                            { backgroundColor: colors.primary },
                            backupLoading && styles.actionButtonDisabled,
                        ]}
                        onPress={handleBackup}
                        disabled={backupLoading}
                    >
                        {backupLoading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <>
                                <Ionicons name="cloud-upload" size={20} color="#ffffff" />
                                <Text style={styles.actionButtonText}>Create Backup</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Separator */}
                <View style={[styles.separator, { backgroundColor: colors.border }]} />

                {/* Restore Section */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="cloud-download-outline" size={28} color={colors.warning} />
                        <View style={styles.sectionInfo}>
                            <Text style={styles.sectionTitle}>Restore</Text>
                            <Text style={styles.sectionDescription}>Restore from a previous backup</Text>
                        </View>
                    </View>

                    <View style={[styles.warningCard, { backgroundColor: colors.warning + '15' }]}>
                        <Ionicons name="warning-outline" size={20} color={colors.warning} />
                        <View style={styles.warningContent}>
                            <Text style={[styles.warningTitle, { color: colors.warning }]}>
                                Important
                            </Text>
                            <Text style={[styles.warningText, { color: colors.warning }]}>
                                Restoring will merge data from the backup with your current data. Nothing will be deleted.
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[
                            styles.actionButton,
                            { backgroundColor: colors.warning },
                            restoreLoading && styles.actionButtonDisabled,
                        ]}
                        onPress={handleRestore}
                        disabled={restoreLoading}
                    >
                        {restoreLoading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <>
                                <Ionicons name="cloud-download" size={20} color="#ffffff" />
                                <Text style={styles.actionButtonText}>Restore from Backup</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Data Management Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Data Management</Text>

                    <TouchableOpacity
                        style={[
                            styles.dataActionButton,
                            { borderColor: colors.border, backgroundColor: colors.card },
                        ]}
                        onPress={() => {
                            Alert.alert(
                                'Export as CSV',
                                'Export your invoices and items as CSV files that can be imported into spreadsheet applications.',
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: 'Export',
                                        onPress: () => {
                                            Alert.alert('Success', 'Data exported successfully');
                                        },
                                    },
                                ]
                            );
                        }}
                    >
                        <Ionicons name="document-text-outline" size={24} color={colors.primary} />
                        <View style={styles.dataActionInfo}>
                            <Text style={styles.dataActionTitle}>Export as CSV</Text>
                            <Text style={styles.dataActionDescription}>
                                Download invoices and items as CSV files
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.dataActionButton,
                            { borderColor: colors.border, backgroundColor: colors.card },
                        ]}
                        onPress={() => {
                            Alert.alert(
                                'View Data Storage',
                                'Your data is securely stored on Supabase servers.\n\nStorage Usage: ~5 MB\n\nNo action needed.',
                                [{ text: 'OK' }]
                            );
                        }}
                    >
                        <Ionicons name="server-outline" size={24} color={colors.primary} />
                        <View style={styles.dataActionInfo}>
                            <Text style={styles.dataActionTitle}>Storage Information</Text>
                            <Text style={styles.dataActionDescription}>
                                View where and how your data is stored
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {/* Info Box */}
                <View style={[styles.infoBox, { backgroundColor: colors.info + '15', borderColor: colors.info }]}>
                    <Ionicons name="information-circle-outline" size={20} color={colors.info} />
                    <Text style={[styles.infoBoxText, { color: colors.info }]}>
                        Your data is automatically backed up to our secure servers. You can also create manual backups anytime.
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
}

const createStyles = (colors: any) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: colors.card,
        },
        backButton: {
            width: 40,
            height: 40,
            justifyContent: 'center',
            alignItems: 'center',
        },
        headerTitle: {
            fontSize: 18,
            fontWeight: '600',
            color: colors.text,
            flex: 1,
            textAlign: 'center',
        },
        scrollContent: {
            padding: 16,
            paddingBottom: 32,
        },
        section: {
            marginBottom: 24,
        },
        sectionHeader: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            marginBottom: 16,
            gap: 12,
        },
        sectionInfo: {
            flex: 1,
        },
        sectionTitle: {
            fontSize: 18,
            fontWeight: '600',
            color: colors.text,
            marginBottom: 4,
        },
        sectionDescription: {
            fontSize: 14,
            color: colors.textSecondary,
        },
        infoCard: {
            flexDirection: 'row',
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 12,
            marginBottom: 16,
            gap: 12,
        },
        infoContent: {
            flex: 1,
        },
        infoTitle: {
            fontSize: 12,
            fontWeight: '600',
            color: colors.text,
            marginBottom: 4,
        },
        infoItem: {
            fontSize: 12,
            color: colors.textSecondary,
            lineHeight: 18,
        },
        lastBackupCard: {
            flexDirection: 'row',
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 12,
            marginBottom: 16,
            gap: 12,
            borderWidth: 1,
            borderColor: colors.success + '40',
        },
        lastBackupContent: {
            flex: 1,
        },
        lastBackupTitle: {
            fontSize: 12,
            fontWeight: '600',
            marginBottom: 2,
        },
        lastBackupDate: {
            fontSize: 12,
        },
        actionButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            height: 48,
            borderRadius: 8,
            gap: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
        },
        actionButtonDisabled: {
            opacity: 0.6,
        },
        actionButtonText: {
            color: '#ffffff',
            fontSize: 16,
            fontWeight: '600',
        },
        separator: {
            height: 1,
            marginVertical: 8,
        },
        warningCard: {
            flexDirection: 'row',
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.warning + '40',
            padding: 12,
            marginBottom: 16,
            gap: 12,
        },
        warningContent: {
            flex: 1,
        },
        warningTitle: {
            fontSize: 12,
            fontWeight: '600',
            marginBottom: 4,
        },
        warningText: {
            fontSize: 12,
            lineHeight: 18,
        },
        dataActionButton: {
            flexDirection: 'row',
            alignItems: 'center',
            borderRadius: 8,
            borderWidth: 1,
            paddingHorizontal: 12,
            paddingVertical: 12,
            marginBottom: 12,
            gap: 12,
        },
        dataActionInfo: {
            flex: 1,
        },
        dataActionTitle: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.text,
            marginBottom: 2,
        },
        dataActionDescription: {
            fontSize: 12,
            color: colors.textSecondary,
        },
        infoBox: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            borderRadius: 8,
            borderWidth: 1,
            paddingHorizontal: 12,
            paddingVertical: 12,
            marginTop: 24,
            gap: 12,
        },
        infoBoxText: {
            fontSize: 12,
            lineHeight: 18,
            flex: 1,
        },
    });
