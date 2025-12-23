import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useProfile } from '../hooks/useProfile';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';

const CURRENCIES = ['NGN', 'GHS', , 'ZAR', 'KES', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CNY', 'INR'];

export default function BusinessSettings() {
  const { colors } = useTheme();
  const { profile, updateProfile } = useProfile();
  

  const [currency, setCurrency] = useState('USD');
  const [taxRate, setTaxRate] = useState('0');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (profile) {
      setCurrency(profile.currency);
      setTaxRate(profile.tax_rate.toString());
    }
  }, [profile]);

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
        tax_rate: taxRateNum,
      });

      Alert.alert('Success', 'Settings updated successfully', [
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen
        options={{
          headerRight: ()=>(
              <TouchableOpacity
          onPress={handleSave}
          disabled={loading}
          style={styles.saveButton}
        >
          <Text style={[styles.saveButtonText, loading && styles.saveButtonTextDisabled]}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
            )
        }}
      />
    
      <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
        {/* Currency */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Currency</Text>
          <Text style={styles.sectionDescription}>
            Select the default currency for invoices and receipts
          </Text>
          <View style={styles.currencyGrid}>
            {CURRENCIES.map((curr) => (
              <TouchableOpacity
                key={curr}
                style={[
                  styles.currencyButton,
                  currency === curr && styles.currencyButtonActive,
                ]}
                onPress={() => setCurrency(curr)}
              >
                <Text
                  style={[
                    styles.currencyText,
                    currency === curr && styles.currencyTextActive,
                  ]}
                >
                  {curr}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Tax Rate */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Default Tax Rate</Text>
          <Text style={styles.sectionDescription}>
            This will be applied to all new invoices and receipts
          </Text>
          <View style={styles.taxInputContainer}>
            <TextInput
              style={styles.taxInput}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              value={taxRate}
              onChangeText={setTaxRate}
              keyboardType="decimal-pad"
            />
            <Text style={styles.percentSign}>%</Text>
          </View>
        </View>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={24} color={colors.info} />
          <Text style={styles.infoText}>
            You can override these settings for individual invoices when creating them.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  saveButton: {
    padding: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  saveButtonTextDisabled: {
    opacity: 0.5,
  },
  form: {
    flex: 1,
  },
  formContent: {
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  currencyButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    minWidth: 90,
    alignItems: 'center',
  },
  currencyButtonActive: {
    backgroundColor: colors.primary + '20',
    borderColor: colors.primary,
  },
  currencyText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  currencyTextActive: {
    color: colors.primary,
  },
  taxInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  taxInput: {
    flex: 1,
    height: 56,
    fontSize: 24,
    fontWeight: '600',
    color: colors.text,
  },
  percentSign: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.textSecondary,
    marginLeft: 8,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.info + '10',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.info + '30',
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
});

