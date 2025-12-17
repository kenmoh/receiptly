import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../lib/supabase';
import { Item } from '../../types';

export default function ItemDetail() {
    const { colors } = useTheme();
    const { id } = useLocalSearchParams();
    const [item, setItem] = useState<Item | null>(null);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);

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
        } catch (error) {
            console.error('Error loading item:', error);
            Alert.alert('Error', 'Failed to load item');
            router.back();
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = () => {
        Alert.alert(
            'Delete Item',
            `Are you sure you want to delete "${item?.name}"? This action cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        setDeleting(true);
                        try {
                            const { error } = await supabase
                                .from('items')
                                .delete()
                                .eq('id', item?.id);

                            if (error) throw error;

                            Alert.alert('Success', 'Item deleted successfully', [
                                { text: 'OK', onPress: () => router.back() },
                            ]);
                        } catch (error: any) {
                            Alert.alert('Error', error.message);
                        } finally {
                            setDeleting(false);
                        }
                    },
                },
            ]
        );
    };

    const handleEdit = () => {
        // Navigate to edit screen
        router.push({ pathname: `/edit-item/[id]`, params: { id: item?.id! } });
    };

    const styles = createStyles(colors);

    if (loading) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    if (!item) {
        return (
            <View style={[styles.container, { backgroundColor: colors.background }]}>
                <Text style={{ color: colors.text }}>Item not found</Text>
            </View>
        );
    }

    const isLowStock = item.stock <= item.low_stock_threshold;

    return (
        <View style={styles.container}>
            <Stack.Screen options={{
                title: 'Item Details',
                headerShown: true,
                headerTintColor: colors.text,
                headerStyle: { backgroundColor: colors.card },
                headerRight: () => (
                    <TouchableOpacity
                        style={styles.headerButton}
                        onPress={handleEdit}
                    >
                        <Ionicons name="pencil" size={24} color={colors.primary} />
                    </TouchableOpacity>
                )
            }} />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {/* Image */}
                {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.image} />
                ) : (
                    <View style={[styles.imagePlaceholder, { backgroundColor: colors.primary + '20' }]}>
                        <Ionicons name="cube-outline" size={64} color={colors.primary} />
                    </View>
                )}

                {/* Basic Info */}
                <View style={styles.section}>
                    <Text style={styles.itemName}>{item.name}</Text>

                    {item.category && (
                        <View style={styles.categoryBadge}>
                            <Text style={styles.categoryText}>{item.category}</Text>
                        </View>
                    )}

                    {item.description && (
                        <Text style={styles.description}>{item.description}</Text>
                    )}
                </View>

                {/* Pricing */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Pricing</Text>
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Unit Price:</Text>
                        <Text style={styles.value}>${item.price.toFixed(2)}</Text>
                    </View>
                    {item.cost_price && (
                        <View style={styles.infoRow}>
                            <Text style={styles.label}>Cost Price:</Text>
                            <Text style={styles.value}>${item.cost_price.toFixed(2)}</Text>
                        </View>
                    )}
                    {item.cost_price && (
                        <View style={styles.infoRow}>
                            <Text style={styles.label}>Margin:</Text>
                            <Text style={[styles.value, { color: colors.success }]}>
                                {(((item.price - item.cost_price) / item.price) * 100).toFixed(1)}%
                            </Text>
                        </View>
                    )}
                </View>

                {/* Stock Information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Stock</Text>
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>In Stock:</Text>
                        <Text
                            style={[
                                styles.value,
                                { color: isLowStock ? colors.error : colors.success },
                            ]}
                        >
                            {item.stock} units
                        </Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Low Stock Threshold:</Text>
                        <Text style={styles.value}>{item.low_stock_threshold} units</Text>
                    </View>

                    {isLowStock && (
                        <View
                            style={[
                                styles.warningBox,
                                { backgroundColor: colors.error + '15', borderColor: colors.error },
                            ]}
                        >
                            <Ionicons name="warning-outline" size={20} color={colors.error} />
                            <Text style={[styles.warningText, { color: colors.error }]}>
                                Low stock warning
                            </Text>
                        </View>
                    )}
                </View>

                {/* SKU */}
                {item.sku && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>SKU</Text>
                        <View style={[styles.card, { backgroundColor: colors.card }]}>
                            <Text style={styles.skuText}>{item.sku}</Text>
                            <TouchableOpacity
                                style={styles.copyButton}
                                onPress={() => {
                                    // Copy to clipboard (would need @react-native-clipboard/clipboard)
                                    Alert.alert('Copied', 'SKU copied to clipboard');
                                }}
                            >
                                <Ionicons name="copy" size={20} color={colors.primary} />
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* Additional Info */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Additional Information</Text>
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Created:</Text>
                        <Text style={styles.value}>
                            {new Date(item.created_at).toLocaleDateString()}
                        </Text>
                    </View>
                    <View style={styles.infoRow}>
                        <Text style={styles.label}>Last Updated:</Text>
                        <Text style={styles.value}>
                            {new Date(item.updated_at).toLocaleDateString()}
                        </Text>
                    </View>
                </View>

                {/* Actions */}
                <View style={styles.actionsSection}>
                    <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: colors.error + '15' }]}
                        onPress={handleDelete}
                        disabled={deleting}
                    >
                        <Ionicons name="trash-outline" size={20} color={colors.error} />
                        <Text style={[styles.actionButtonText, { color: colors.error }]}>
                            {deleting ? 'Deleting...' : 'Delete Item'}
                        </Text>
                    </TouchableOpacity>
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
        headerButton: {
            padding: 8,
        },
        headerTitle: {
            fontSize: 18,
            fontWeight: '600',
            color: colors.text,
            flex: 1,
            textAlign: 'center',
        },
        scrollContent: {
            paddingBottom: 32,
        },
        image: {
            width: '100%',
            height: 240,
            backgroundColor: colors.card,
        },
        imagePlaceholder: {
            width: '100%',
            height: 240,
            justifyContent: 'center',
            alignItems: 'center',
        },
        section: {
            paddingHorizontal: 16,
            paddingVertical: 20,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        sectionTitle: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.textSecondary,
            textTransform: 'uppercase',
            marginBottom: 12,
        },
        itemName: {
            fontSize: 24,
            fontWeight: '700',
            color: colors.text,
            marginBottom: 12,
        },
        categoryBadge: {
            alignSelf: 'flex-start',
            backgroundColor: colors.primary + '20',
            borderRadius: 6,
            paddingHorizontal: 12,
            paddingVertical: 6,
            marginBottom: 12,
        },
        categoryText: {
            fontSize: 12,
            fontWeight: '600',
            color: colors.primary,
        },
        description: {
            fontSize: 14,
            color: colors.textSecondary,
            lineHeight: 20,
        },
        infoRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        label: {
            fontSize: 14,
            color: colors.textSecondary,
        },
        value: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.text,
        },
        card: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 16,
            paddingVertical: 12,
        },
        skuText: {
            fontSize: 16,
            fontWeight: '600',
            color: colors.text,
            fontFamily: 'monospace',
        },
        copyButton: {
            padding: 8,
        },
        warningBox: {
            flexDirection: 'row',
            alignItems: 'center',
            borderRadius: 8,
            borderWidth: 1,
            paddingHorizontal: 12,
            paddingVertical: 12,
            marginTop: 12,
            gap: 8,
        },
        warningText: {
            fontSize: 14,
            fontWeight: '500',
            flex: 1,
        },
        actionsSection: {
            paddingHorizontal: 16,
            paddingVertical: 20,
        },
        actionButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 8,
            paddingVertical: 12,
            paddingHorizontal: 16,
            gap: 8,
        },
        actionButtonText: {
            fontSize: 16,
            fontWeight: '600',
        },
    });
