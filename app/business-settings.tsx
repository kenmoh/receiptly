import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const CURRENCIES = ['NGN', 'ZAR', 'KES', 'GHS', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR', 'JPY'];
const TIMEZONES = [
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Paris',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Australia/Sydney',
];

export default function BusinessSettings() {
    const { colors } = useTheme();
    const { profile, updateProfile } = useAuth();
    const router = useRouter();

    const [currency, setCurrency] = useState(profile?.currency || 'USD');
    const [timezone, setTimezone] = useState(profile?.timezone || 'UTC');
    const [taxRate, setTaxRate] = useState((profile?.tax_rate || 0).toString());
    const [loading, setLoading] = useState(false);
    const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
    const [showTimezonePicker, setShowTimezonePicker] = useState(false);

    const handleSave = async () => {
        const taxRateNum = parseFloat(taxRate);

        if (isNaN(taxRateNum) || taxRateNum < 0 || taxRateNum > 100) {
            Alert.alert('Error', 'Tax rate must be between 0 and 100');
            return;
        }

        setLoading(true);
        try {
            await updateProfile({
                currency,
                timezone,
                tax_rate: taxRateNum,
            });

            Alert.alert('Success', 'Business settings updated successfully', [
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
            {/* Header */}
            <Stack.Screen options={{
                headerStyle: { backgroundColor: colors.card },
                headerTintColor: colors.text
            }} />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Currency */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Currency</Text>
                    <TouchableOpacity
                        style={styles.settingCard}
                        onPress={() => setShowCurrencyPicker(!showCurrencyPicker)}
                    >
                        <View style={styles.settingContent}>
                            <Ionicons name="cash-outline" size={24} color={colors.primary} />
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingLabel}>Primary Currency</Text>
                                <Text style={styles.settingValue}>{currency}</Text>
                            </View>
                        </View>
                        <Ionicons
                            name={showCurrencyPicker ? 'chevron-up' : 'chevron-down'}
                            size={24}
                            color={colors.textSecondary}
                        />
                    </TouchableOpacity>

                    {showCurrencyPicker && (
                        <View style={styles.picker}>
                            {CURRENCIES.map((curr) => (
                                <TouchableOpacity
                                    key={curr}
                                    style={styles.pickerOption}
                                    onPress={() => {
                                        setCurrency(curr);
                                        setShowCurrencyPicker(false);
                                    }}
                                >
                                    <Text
                                        style={[
                                            styles.pickerOptionText,
                                            currency === curr && styles.pickerOptionTextActive,
                                        ]}
                                    >
                                        {curr}
                                    </Text>
                                    {currency === curr && (
                                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                {/* Timezone */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Timezone</Text>
                    <TouchableOpacity
                        style={styles.settingCard}
                        onPress={() => setShowTimezonePicker(!showTimezonePicker)}
                    >
                        <View style={styles.settingContent}>
                            <Ionicons name="globe-outline" size={24} color={colors.primary} />
                            <View style={styles.settingInfo}>
                                <Text style={styles.settingLabel}>Timezone</Text>
                                <Text style={styles.settingValue}>{timezone}</Text>
                            </View>
                        </View>
                        <Ionicons
                            name={showTimezonePicker ? 'chevron-up' : 'chevron-down'}
                            size={24}
                            color={colors.textSecondary}
                        />
                    </TouchableOpacity>

                    {showTimezonePicker && (
                        <View style={styles.picker}>
                            {TIMEZONES.map((tz) => (
                                <TouchableOpacity
                                    key={tz}
                                    style={styles.pickerOption}
                                    onPress={() => {
                                        setTimezone(tz);
                                        setShowTimezonePicker(false);
                                    }}
                                >
                                    <Text
                                        style={[
                                            styles.pickerOptionText,
                                            timezone === tz && styles.pickerOptionTextActive,
                                        ]}
                                    >
                                        {tz}
                                    </Text>
                                    {timezone === tz && (
                                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>

                {/* Tax Rate */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Tax Settings</Text>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Default Tax Rate (%)</Text>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                placeholder="0"
                                placeholderTextColor={colors.textSecondary}
                                value={taxRate}
                                onChangeText={setTaxRate}
                                keyboardType="decimal-pad"
                            />
                            <Text style={styles.inputSuffix}>%</Text>
                        </View>
                        <Text style={styles.inputHelp}>Applied to all new invoices and receipts</Text>
                    </View>
                </View>

                {/* Info Box */}
                <View style={[styles.infoBox, { backgroundColor: colors.info + '15', borderColor: colors.info }]}>
                    <Ionicons name="information-circle-outline" size={20} color={colors.info} />
                    <Text style={[styles.infoBoxText, { color: colors.info }]}>
                        These settings will apply to all new documents. You can override them individually when creating invoices or receipts.
                    </Text>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                    style={[styles.saveButton, loading && styles.saveButtonDisabled]}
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
            marginBottom: 12,
        },
        settingCard: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.card,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 16,
            paddingVertical: 12,
        },
        settingContent: {
            flexDirection: 'row',
            alignItems: 'center',
            flex: 1,
        },
        settingInfo: {
            marginLeft: 12,
            flex: 1,
        },
        settingLabel: {
            fontSize: 14,
            color: colors.textSecondary,
            marginBottom: 4,
        },
        settingValue: {
            fontSize: 16,
            fontWeight: '600',
            color: colors.text,
        },
        picker: {
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            marginTop: 8,
            overflow: 'hidden',
        },
        pickerOption: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        pickerOptionText: {
            fontSize: 14,
            color: colors.text,
        },
        pickerOptionTextActive: {
            fontWeight: '600',
            color: colors.primary,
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
        inputContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 12,
            overflow: 'hidden',
        },
        input: {
            flex: 1,
            fontSize: 14,
            color: colors.text,
            paddingVertical: 12,
        },
        inputSuffix: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.textSecondary,
            marginLeft: 8,
        },
        inputHelp: {
            fontSize: 12,
            color: colors.textSecondary,
            marginTop: 6,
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
