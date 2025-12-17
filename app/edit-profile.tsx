import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

export default function EditProfile() {
    const { profile, updateProfile } = useAuth();
    const { colors } = useTheme();
    const router = useRouter();

    const [businessName, setBusinessName] = useState(profile?.business_name || '');
    const [phone, setPhone] = useState(profile?.phone || '');
    const [address, setAddress] = useState(profile?.address || '');
    const [taxId, setTaxId] = useState(profile?.tax_id || '');
    const [logoUri, setLogoUri] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled) {
            setLogoUri(result.assets[0].uri);
        }
    };

    const uploadLogo = async (uri: string): Promise<string | null> => {
        try {
            const fileExt = uri.split('.').pop();
            const fileName = `${profile?.id}.${fileExt}`;
            const filePath = `logos/${fileName}`;

            // Read file as base64
            const base64 = await FileSystem.readAsStringAsync(uri, {
                encoding: 'base64',
            });

            // Convert to blob
            const { data, error } = await supabase.storage
                .from('logos')
                .upload(filePath, decode(base64), {
                    contentType: `image/${fileExt}`,
                    upsert: true,
                });

            if (error) throw error;

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('logos')
                .getPublicUrl(filePath);

            return publicUrl;
        } catch (error) {
            console.error('Error uploading logo:', error);
            return null;
        }
    };

    const decode = (base64: string) => {
        const binaryString = atob(base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    };

    const handleSave = async () => {
        if (!businessName.trim()) {
            Alert.alert('Error', 'Business name is required');
            return;
        }

        setLoading(true);
        try {
            let logoUrl = profile?.logo_url;

            if (logoUri) {
                const uploadedUrl = await uploadLogo(logoUri);
                if (uploadedUrl) logoUrl = uploadedUrl;
            }

            await updateProfile({
                business_name: businessName,
                phone: phone || null,
                address: address || null,
                tax_id: taxId || null,
                logo_url: logoUrl,
            });

            Alert.alert('Success', 'Profile updated successfully', [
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
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Profile</Text>
                <TouchableOpacity
                    onPress={handleSave}
                    disabled={loading}
                    style={styles.saveButton}
                >
                    <Text style={[styles.saveButtonText, loading && styles.saveButtonTextDisabled]}>
                        {loading ? 'Saving...' : 'Save'}
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <TouchableOpacity style={styles.logoContainer} onPress={pickImage}>
                    {logoUri ? (
                        <Image source={{ uri: logoUri }} style={styles.logo} />
                    ) : profile?.logo_url ? (
                        <Image source={{ uri: profile.logo_url }} style={styles.logo} />
                    ) : (
                        <View style={styles.logoPlaceholder}>
                            <Ionicons name="camera" size={32} color={colors.textSecondary} />
                            <Text style={styles.logoText}>Edit Logo</Text>
                        </View>
                    )}
                </TouchableOpacity>

                <View style={styles.inputContainer}>
                    <Ionicons name="business-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Business Name *"
                        placeholderTextColor={colors.textSecondary}
                        value={businessName}
                        onChangeText={setBusinessName}
                    />
                </View>

                <View style={styles.inputContainer}>
                    <Ionicons name="call-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Phone Number"
                        placeholderTextColor={colors.textSecondary}
                        value={phone}
                        onChangeText={setPhone}
                        keyboardType="phone-pad"
                    />
                </View>

                <View style={styles.inputContainer}>
                    <Ionicons name="location-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Business Address"
                        placeholderTextColor={colors.textSecondary}
                        value={address}
                        onChangeText={setAddress}
                        multiline
                    />
                </View>

                <View style={styles.inputContainer}>
                    <Ionicons name="document-text-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                        style={styles.input}
                        placeholder="Tax ID (Optional)"
                        placeholderTextColor={colors.textSecondary}
                        value={taxId}
                        onChangeText={setTaxId}
                    />
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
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
            padding: 8,
        },
        headerTitle: {
            fontSize: 18,
            fontWeight: '600',
            color: colors.text,
            flex: 1,
            textAlign: 'center',
        },
        saveButton: {
            padding: 8,
        },
        saveButtonText: {
            color: colors.primary,
            fontSize: 16,
            fontWeight: '600',
        },
        saveButtonTextDisabled: {
            opacity: 0.5,
        },
        scrollContent: {
            padding: 24,
        },
        logoContainer: {
            alignSelf: 'center',
            marginBottom: 32,
        },
        logo: {
            width: 120,
            height: 120,
            borderRadius: 60,
        },
        logoPlaceholder: {
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: colors.card,
            borderWidth: 2,
            borderStyle: 'dashed',
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
        },
        logoText: {
            marginTop: 8,
            fontSize: 12,
            color: colors.textSecondary,
        },
        inputContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.card,
            borderRadius: 12,
            marginBottom: 16,
            paddingHorizontal: 16,
            borderWidth: 1,
            borderColor: colors.border,
            minHeight: 56,
        },
        inputIcon: {
            marginRight: 12,
        },
        input: {
            flex: 1,
            fontSize: 16,
            color: colors.text,
            paddingVertical: 16,
        },
    });
