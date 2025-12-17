import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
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
import { useTheme } from '../../contexts/ThemeContext';
import { useItems } from '../../hooks/useItems';
import { supabase } from '../../lib/supabase';
import { Item } from '../../types';

export default function EditItem() {
    const { colors } = useTheme();
    const { updateItem } = useItems();
    const router = useRouter();
    const { id } = useLocalSearchParams();

    const [item, setItem] = useState<Item | null>(null);
    const [name, setName] = useState('');
    const [sku, setSku] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [costPrice, setCostPrice] = useState('');
    const [category, setCategory] = useState('');
    const [stock, setStock] = useState('');
    const [lowStockThreshold, setLowStockThreshold] = useState('5');
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadItem();
    }, [id]);

    const loadItem = async () => {
        try {
            const { data, error } = await supabase
                .from('items')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;

            setItem(data);
            setName(data.name);
            setSku(data.sku || '');
            setDescription(data.description || '');
            setPrice(data.price.toString());
            setCostPrice(data.cost_price?.toString() || '');
            setCategory(data.category || '');
            setStock(data.stock.toString());
            setLowStockThreshold(data.low_stock_threshold.toString());
        } catch (error) {
            console.error('Error loading item:', error);
            Alert.alert('Error', 'Failed to load item');
            router.back();
        } finally {
            setLoading(false);
        }
    };

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
        }
    };

    const uploadImage = async (uri: string): Promise<string | null> => {
        try {
            const fileExt = uri.split('.').pop();
            const fileName = `${Date.now()}.${fileExt}`;
            const filePath = `items/${fileName}`;

            const base64 = await FileSystem.readAsStringAsync(uri, {
                encoding: 'base64',
            });

            const { data, error } = await supabase.storage
                .from('items')
                .upload(filePath, decode(base64), {
                    contentType: `image/${fileExt}`,
                });

            if (error) throw error;

            // Get signed URL with 1 year expiration (more reliable than public URLs)
            const { data: signedData, error: signedError } = await supabase.storage
                .from('items')
                .createSignedUrl(filePath, 365 * 24 * 60 * 60); // 1 year in seconds

            if (signedError) throw signedError;

            return signedData.signedUrl;
        } catch (error) {
            console.error('Error uploading image:', error);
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
        if (!name.trim() || !price || !stock) {
            Alert.alert('Error', 'Please fill in all required fields');
            return;
        }

        const priceNum = parseFloat(price);
        const stockNum = parseInt(stock);
        const costPriceNum = costPrice ? parseFloat(costPrice) : null;
        const thresholdNum = parseInt(lowStockThreshold);

        if (isNaN(priceNum) || priceNum < 0) {
            Alert.alert('Error', 'Invalid price');
            return;
        }

        if (isNaN(stockNum) || stockNum < 0) {
            Alert.alert('Error', 'Invalid stock quantity');
            return;
        }

        setSaving(true);
        try {
            let imageUrl = item?.image_url;
            if (imageUri) {
                const uploadedUrl = await uploadImage(imageUri);
                if (uploadedUrl) imageUrl = uploadedUrl;
            }

            await updateItem(item!.id, {
                name: name.trim(),
                sku: sku.trim() || null,
                description: description.trim() || null,
                price: priceNum,
                cost_price: costPriceNum,
                category: category.trim() || null,
                image_url: imageUrl,
                stock: stockNum,
                low_stock_threshold: thresholdNum,
            });

            Alert.alert('Success', 'Item updated successfully', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setSaving(false);
        }
    };

    const styles = createStyles(colors);

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <>
            <Stack.Screen options={{
                title: 'Edit Item',
                headerStyle: {
                    backgroundColor: colors.card,

                },
                headerTintColor: colors.text,
                headerRight: () => (<TouchableOpacity
                    onPress={handleSave}
                    disabled={saving}
                    style={styles.saveButton}
                >
                    <Text style={[styles.saveButtonText, saving && styles.saveButtonTextDisabled]}>
                        {saving ? 'Saving...' : 'Save'}
                    </Text>
                </TouchableOpacity>)
            }}

            />
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >


                <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
                    {/* Image Picker */}
                    <TouchableOpacity style={styles.imageContainer} onPress={pickImage}>
                        {imageUri ? (
                            <Image source={{ uri: imageUri }} style={styles.image} />
                        ) : item?.image_url ? (
                            <Image source={{ uri: item.image_url }} style={styles.image} />
                        ) : (
                            <View style={styles.imagePlaceholder}>
                                <Ionicons name="camera" size={32} color={colors.textSecondary} />
                                <Text style={styles.imageText}>Change Photo</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Name */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Name *</Text>
                        <TextInput
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                            placeholder="Item name"
                            placeholderTextColor={colors.textSecondary}
                        />
                    </View>

                    {/* SKU */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>SKU</Text>
                        <TextInput
                            style={styles.input}
                            value={sku}
                            onChangeText={setSku}
                            placeholder="Stock keeping unit"
                            placeholderTextColor={colors.textSecondary}
                        />
                    </View>

                    {/* Category */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Category</Text>
                        <TextInput
                            style={styles.input}
                            value={category}
                            onChangeText={setCategory}
                            placeholder="e.g., Electronics, Clothing"
                            placeholderTextColor={colors.textSecondary}
                        />
                    </View>

                    {/* Description */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Description</Text>
                        <TextInput
                            style={[styles.input, styles.textarea]}
                            value={description}
                            onChangeText={setDescription}
                            placeholder="Item description"
                            placeholderTextColor={colors.textSecondary}
                            multiline
                            numberOfLines={4}
                            textAlignVertical="top"
                        />
                    </View>

                    {/* Pricing Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>Pricing</Text>
                        <View style={styles.twoColumnRow}>
                            <View style={[styles.inputGroup, styles.flex]}>
                                <Text style={styles.label}>Price * ({item?.price?.toString() || '$'})</Text>
                                <TextInput
                                    style={styles.input}
                                    value={price}
                                    onChangeText={setPrice}
                                    placeholder="0.00"
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="decimal-pad"
                                />
                            </View>
                            <View style={[styles.inputGroup, styles.flex]}>
                                <Text style={styles.label}>Cost Price</Text>
                                <TextInput
                                    style={styles.input}
                                    value={costPrice}
                                    onChangeText={setCostPrice}
                                    placeholder="0.00"
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="decimal-pad"
                                />
                            </View>
                        </View>
                    </View>

                    {/* Inventory Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionLabel}>Inventory</Text>
                        <View style={styles.twoColumnRow}>
                            <View style={[styles.inputGroup, styles.flex]}>
                                <Text style={styles.label}>Stock * ({item?.stock || 0})</Text>
                                <TextInput
                                    style={styles.input}
                                    value={stock}
                                    onChangeText={setStock}
                                    placeholder="0"
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="number-pad"
                                />
                            </View>
                            <View style={[styles.inputGroup, styles.flex]}>
                                <Text style={styles.label}>Low Stock Alert</Text>
                                <TextInput
                                    style={styles.input}
                                    value={lowStockThreshold}
                                    onChangeText={setLowStockThreshold}
                                    placeholder="5"
                                    placeholderTextColor={colors.textSecondary}
                                    keyboardType="number-pad"
                                />
                            </View>
                        </View>
                    </View>

                    <View style={styles.spacer} />
                </ScrollView>
            </KeyboardAvoidingView>
        </>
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
        form: {
            flex: 1,
        },
        formContent: {
            padding: 16,
            paddingBottom: 32,
        },
        imageContainer: {
            alignSelf: 'center',
            marginBottom: 32,
        },
        image: {
            width: 120,
            height: 120,
            borderRadius: 8,
        },
        imagePlaceholder: {
            width: 120,
            height: 120,
            borderRadius: 8,
            backgroundColor: colors.card,
            borderWidth: 2,
            borderStyle: 'dashed',
            borderColor: colors.border,
            justifyContent: 'center',
            alignItems: 'center',
        },
        imageText: {
            marginTop: 8,
            fontSize: 12,
            color: colors.textSecondary,
            textAlign: 'center',
        },
        section: {
            marginBottom: 20,
        },
        sectionLabel: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.textSecondary,
            textTransform: 'uppercase',
            marginBottom: 12,
        },
        inputGroup: {
            marginBottom: 12,
        },
        label: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.text,
            marginBottom: 8,
        },
        input: {
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontSize: 14,
            color: colors.text,
        },
        textarea: {
            minHeight: 100,
            textAlignVertical: 'top',
        },
        twoColumnRow: {
            flexDirection: 'row',
            gap: 12,
        },
        flex: {
            flex: 1,
        },
        spacer: {
            height: 20,
        },
    });
