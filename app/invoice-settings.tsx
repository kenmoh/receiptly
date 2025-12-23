import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
// import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {useProfile} from '@/hooks/useProfile'

export default function InvoiceSettings() {
    const { colors } = useTheme();
    const { profile } = useProfile();
    const router = useRouter();

    const [invoicePrefix, setInvoicePrefix] = useState('INV');
    const [receiptPrefix, setReceiptPrefix] = useState('RCP');
    const [autoNumber, setAutoNumber] = useState(true);
    const [defaultPaymentTerms, setDefaultPaymentTerms] = useState('30');
    const [includeSignature, setIncludeSignature] = useState(true);
    const [includeWatermark, setIncludeWatermark] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        setLoading(true);
        try {
            // Settings would be saved to the database
            Alert.alert('Success', 'Invoice settings updated successfully', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const styles = createStyles(colors);

    return (
        <View style={styles.container}>
            <Stack.Screen options={{
                headerStyle: { backgroundColor: colors.card },
                headerTintColor: colors.text
            }} />


            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Document Numbering */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Document Numbering</Text>

                    <View style={styles.switchRow}>
                        <View style={styles.switchInfo}>
                            <Text style={styles.switchLabel}>Auto-numbering</Text>
                            <Text style={styles.switchDescription}>Automatically increment document numbers</Text>
                        </View>
                        <Switch
                            value={autoNumber}
                            onValueChange={setAutoNumber}
                            trackColor={{ false: colors.border, true: colors.primary + '40' }}
                            thumbColor={autoNumber ? colors.primary : colors.border}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Invoice Prefix</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g., INV"
                            placeholderTextColor={colors.textSecondary}
                            value={invoicePrefix}
                            onChangeText={setInvoicePrefix}
                            maxLength={10}
                            editable={!loading}
                        />
                        <Text style={styles.inputHelp}>e.g., INV-001, INV-002</Text>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Receipt Prefix</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g., RCP"
                            placeholderTextColor={colors.textSecondary}
                            value={receiptPrefix}
                            onChangeText={setReceiptPrefix}
                            maxLength={10}
                            editable={!loading}
                        />
                        <Text style={styles.inputHelp}>e.g., RCP-001, RCP-002</Text>
                    </View>
                </View>

                {/* Default Terms */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Default Payment Terms</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Payment Due (Days)</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="30"
                            placeholderTextColor={colors.textSecondary}
                            value={defaultPaymentTerms}
                            onChangeText={setDefaultPaymentTerms}
                            keyboardType="numeric"
                            editable={!loading}
                        />
                        <Text style={styles.inputHelp}>Number of days before payment is due</Text>
                    </View>

                    <View style={styles.previewBox}>
                        <Text style={styles.previewLabel}>Preview:</Text>
                        <Text style={styles.previewText}>
                            Payment due {defaultPaymentTerms} days from invoice date
                        </Text>
                    </View>
                </View>

                {/* PDF Options */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>PDF Options</Text>

                    <View style={styles.switchRow}>
                        <View style={styles.switchInfo}>
                            <Text style={styles.switchLabel}>Include Signature Area</Text>
                            <Text style={styles.switchDescription}>Add space for customer signature</Text>
                        </View>
                        <Switch
                            value={includeSignature}
                            onValueChange={setIncludeSignature}
                            trackColor={{ false: colors.border, true: colors.primary + '40' }}
                            thumbColor={includeSignature ? colors.primary : colors.border}
                        />
                    </View>

                    <View style={styles.switchRow}>
                        <View style={styles.switchInfo}>
                            <Text style={styles.switchLabel}>Include Watermark</Text>
                            <Text style={styles.switchDescription}>Add "DRAFT" watermark to unsent invoices</Text>
                        </View>
                        <Switch
                            value={includeWatermark}
                            onValueChange={setIncludeWatermark}
                            trackColor={{ false: colors.border, true: colors.primary + '40' }}
                            thumbColor={includeWatermark ? colors.primary : colors.border}
                        />
                    </View>
                </View>

                {/* Templates Info */}
                <View style={[styles.infoBox, { backgroundColor: colors.info + '15', borderColor: colors.info }]}>
                    <Ionicons name="information-circle-outline" size={20} color={colors.info} />
                    <Text style={[styles.infoBoxText, { color: colors.info }]}>
                        These settings apply when generating PDFs. You can customize individual documents when creating them.
                    </Text>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                    style={[styles.saveButton, loading && styles.saveButtonDisabled, { marginBottom: 32 }]}
                    onPress={handleSave}
                    disabled={loading}
                >
                    <Text style={styles.saveButtonText}>
                        {loading ? 'Saving...' : 'Save Settings'}
                    </Text>
                </TouchableOpacity>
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
        sectionTitle: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.textSecondary,
            textTransform: 'uppercase',
            marginBottom: 16,
        },
        switchRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 12,
            paddingVertical: 12,
            marginBottom: 12,
        },
        switchInfo: {
            flex: 1,
            marginRight: 12,
        },
        switchLabel: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.text,
            marginBottom: 4,
        },
        switchDescription: {
            fontSize: 12,
            color: colors.textSecondary,
        },
        inputGroup: {
            marginBottom: 16,
        },
        label: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.text,
            marginBottom: 8,
        },
        input: {
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontSize: 14,
            color: colors.text,
            marginBottom: 6,
        },
        inputHelp: {
            fontSize: 12,
            color: colors.textSecondary,
        },
        previewBox: {
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 12,
            paddingVertical: 12,
            marginTop: 12,
        },
        previewLabel: {
            fontSize: 12,
            color: colors.textSecondary,
            marginBottom: 6,
            textTransform: 'uppercase',
        },
        previewText: {
            fontSize: 14,
            color: colors.text,
            fontStyle: 'italic',
        },
        infoBox: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            borderRadius: 8,
            borderWidth: 1,
            paddingHorizontal: 12,
            paddingVertical: 12,
            marginVertical: 24,
            gap: 12,
        },
        infoBoxText: {
            fontSize: 12,
            lineHeight: 18,
            flex: 1,
        },
        saveButton: {
            backgroundColor: colors.primary,
            height: 48,
            borderRadius: 8,
            justifyContent: 'center',
            alignItems: 'center',
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 4,
        },
        saveButtonDisabled: {
            opacity: 0.6,
        },
        saveButtonText: {
            color: '#ffffff',
            fontSize: 16,
            fontWeight: '600',
        },
    });
