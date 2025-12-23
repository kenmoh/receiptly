import { useProfile } from '@/hooks/useProfile';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useDocuments } from '../hooks/useDocuments';
import { useItems } from '../hooks/useItems';
import { generatePDF, savePDFLocally, sharePDF } from '../lib/pdfGenerator';
import { Item, LineItem } from '../types';
type LineItemInput = Omit<LineItem, 'id' | 'document_id' | 'created_at'>;

export default function CreateReceipt() {
    const { colors } = useTheme();
    const { profile } = useProfile();
    const { createDocument, getDocumentById, updateDocument } = useDocuments();
    const { items } = useItems();
    const router = useRouter();

    const [customerName, setCustomerName] = useState('');
    const [customerEmail, setCustomerEmail] = useState('');
    const [customerPhone, setCustomerPhone] = useState('');
    const [issueDate, setIssueDate] = useState(new Date());
    const [lineItems, setLineItems] = useState<LineItemInput[]>([]);
    const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('percent');
    const [discountValue, setDiscountValue] = useState('0');
    const [notes, setNotes] = useState('');
    const [showItemPicker, setShowItemPicker] = useState(false);
    const [loading, setLoading] = useState(false);

    const taxRate = profile?.tax_rate || 0;

    const addLineItem = (item: Item) => {
        const newLineItem: LineItemInput = {
            item_id: item.id,
            item_name: item.name,
            item_sku: item.sku,
            quantity: 1,
            unit_price: item.price,
            total: item.price,
        };
        setLineItems([...lineItems, newLineItem]);
        setShowItemPicker(false);
    };

    const updateLineItem = (index: number, field: string, value: any) => {
        const updated = [...lineItems];
        updated[index] = { ...updated[index], [field]: value };

        if (field === 'quantity' || field === 'unit_price') {
            updated[index].total = updated[index].quantity * updated[index].unit_price;
        }

        setLineItems(updated);
    };

    const removeLineItem = (index: number) => {
        setLineItems(lineItems.filter((_, i) => i !== index));
    };

    const calculateTotals = () => {
        const subtotal = lineItems.reduce((sum, item) => sum + item.total, 0);

        let discount = 0;
        if (discountType === 'fixed') {
            discount = parseFloat(discountValue) || 0;
        } else {
            discount = (subtotal * (parseFloat(discountValue) || 0)) / 100;
        }

        const afterDiscount = subtotal - discount;
        const tax = (afterDiscount * taxRate) / 100;
        const total = afterDiscount + tax;

        return {
            subtotal,
            discount,
            tax,
            total: Math.max(0, total),
        };
    };

    const totals = calculateTotals();

    const handleSave = async () => {
        if (!customerName.trim()) {
            Alert.alert('Error', 'Customer name is required');
            return;
        }

        if (lineItems.length === 0) {
            Alert.alert('Error', 'Add at least one item');
            return;
        }

        setLoading(true);
        try {
            const doc = {
                customer_name: customerName.trim(),
                customer_email: customerEmail.trim() || null,
                customer_phone: customerPhone.trim() || null,
                type: 'receipt' as const,
                status: 'sent' as const,
                issue_date: issueDate.toISOString().split('T')[0],
                due_date: null,
                subtotal: totals.subtotal,
                tax_rate: taxRate,
                tax_amount: totals.tax,
                discount_type: discountType,
                discount_value: parseFloat(discountValue) || 0,
                shipping: 0,
                total: totals.total,
                notes: notes.trim() || null,
                pdf_path: null,
            };

            const docId = await createDocument(doc, lineItems);

            if (profile) {
                // Get the full document with line items and doc_number
                const fullDoc = await getDocumentById(docId);
                if (fullDoc) {
                    // Generate PDF
                    const pdfUri = await generatePDF(fullDoc, profile);

                    // Save PDF locally
                    const savedPath = await savePDFLocally(pdfUri, fullDoc.doc_number);

                    // Update document with PDF path
                    await updateDocument(fullDoc.id, { pdf_path: savedPath });

                    // Share PDF
                    await sharePDF(pdfUri, fullDoc.doc_number);
                }
            }

            Alert.alert('Success', 'Receipt created and shared successfully', [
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
            <Stack.Screen options={{
                headerStyle: { backgroundColor: colors.card },
                headerTintColor: colors.text,
                headerRight: () => (
                    <TouchableOpacity
                        onPress={handleSave}
                        disabled={loading}
                        style={styles.saveButton}
                    >
                        <Text style={[styles.saveButtonText, loading && styles.saveButtonTextDisabled]}>
                            {loading ? 'Saving...' : 'Create & Share'}
                        </Text>
                    </TouchableOpacity>
                )
            }} />
            {/* <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="close" size={28} color={colors.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Receipt</Text>
                <TouchableOpacity
                    onPress={handleSave}
                    disabled={loading}
                    style={styles.saveButton}
                >
                    <Text style={[styles.saveButtonText, loading && styles.saveButtonTextDisabled]}>
                        {loading ? 'Saving...' : 'Save'}
                    </Text>
                </TouchableOpacity>
            </View> */}

            <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
                {/* Customer Information */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Customer Information</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Name *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Customer name"
                            placeholderTextColor={colors.textSecondary}
                            value={customerName}
                            onChangeText={setCustomerName}
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="customer@example.com"
                            placeholderTextColor={colors.textSecondary}
                            value={customerEmail}
                            onChangeText={setCustomerEmail}
                            keyboardType="email-address"
                        />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Phone</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Phone number"
                            placeholderTextColor={colors.textSecondary}
                            value={customerPhone}
                            onChangeText={setCustomerPhone}
                            keyboardType="phone-pad"
                        />
                    </View>
                </View>

                {/* Line Items */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Items</Text>
                        <TouchableOpacity
                            style={styles.addItemButton}
                            onPress={() => setShowItemPicker(true)}
                        >
                            <Ionicons name="add-circle" size={24} color={colors.primary} />
                        </TouchableOpacity>
                    </View>

                    {lineItems.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="cube-outline" size={40} color={colors.textSecondary} />
                            <Text style={styles.emptyStateText}>No items added yet</Text>
                        </View>
                    ) : (
                        <View style={styles.itemsList}>
                            {lineItems.map((item, index) => (
                                <View key={index} style={styles.lineItemCard}>
                                    <View style={styles.lineItemHeader}>
                                        <View style={styles.lineItemInfo}>
                                            <Text style={styles.lineItemName}>{item.item_name}</Text>
                                            {item.item_sku && <Text style={styles.lineItemSku}>SKU: {item.item_sku}</Text>}
                                        </View>
                                        <TouchableOpacity
                                            onPress={() => removeLineItem(index)}
                                            style={styles.deleteButton}
                                        >
                                            <Ionicons name="trash-outline" size={20} color={colors.error} />
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.lineItemInputs}>
                                        <View style={styles.lineItemInput}>
                                            <Text style={styles.inputLabel}>Qty</Text>
                                            <TextInput
                                                style={styles.smallInput}
                                                keyboardType="numeric"
                                                value={item.quantity.toString()}
                                                onChangeText={(val) => updateLineItem(index, 'quantity', parseInt(val) || 1)}
                                            />
                                        </View>

                                        <View style={styles.lineItemInput}>
                                            <Text style={styles.inputLabel}>Price</Text>
                                            <TextInput
                                                style={styles.smallInput}
                                                keyboardType="decimal-pad"
                                                value={item.unit_price.toFixed(2)}
                                                onChangeText={(val) => updateLineItem(index, 'unit_price', parseFloat(val) || 0)}
                                            />
                                        </View>

                                        <View style={styles.lineItemTotal}>
                                            <Text style={styles.inputLabel}>Total</Text>
                                            <Text style={styles.totalText}>${item.total.toFixed(2)}</Text>
                                        </View>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                {/* Discount */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Discount</Text>
                    <View style={styles.discountContainer}>
                        <View style={styles.discountTypeButtons}>
                            <TouchableOpacity
                                style={[
                                    styles.discountTypeButton,
                                    discountType === 'fixed' && styles.discountTypeButtonActive,
                                ]}
                                onPress={() => setDiscountType('fixed')}
                            >
                                <Text
                                    style={[
                                        styles.discountTypeButtonText,
                                        discountType === 'fixed' && styles.discountTypeButtonTextActive,
                                    ]}
                                >
                                    Fixed
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[
                                    styles.discountTypeButton,
                                    discountType === 'percent' && styles.discountTypeButtonActive,
                                ]}
                                onPress={() => setDiscountType('percent')}
                            >
                                <Text
                                    style={[
                                        styles.discountTypeButtonText,
                                        discountType === 'percent' && styles.discountTypeButtonTextActive,
                                    ]}
                                >
                                    Percent
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor={colors.textSecondary}
                            value={discountValue}
                            onChangeText={setDiscountValue}
                            keyboardType="decimal-pad"
                        />
                    </View>
                </View>

                {/* Notes */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Notes</Text>
                    <TextInput
                        style={[styles.input, styles.textarea]}
                        placeholder="Add any additional notes..."
                        placeholderTextColor={colors.textSecondary}
                        value={notes}
                        onChangeText={setNotes}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                    />
                </View>

                {/* Totals */}
                <View style={[styles.section, styles.totalsSection]}>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Subtotal:</Text>
                        <Text style={styles.totalValue}>${totals.subtotal.toFixed(2)}</Text>
                    </View>

                    {totals.discount > 0 && (
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Discount:</Text>
                            <Text style={[styles.totalValue, { color: colors.success }]}>
                                -${totals.discount.toFixed(2)}
                            </Text>
                        </View>
                    )}

                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Tax ({taxRate}%):</Text>
                        <Text style={styles.totalValue}>${totals.tax.toFixed(2)}</Text>
                    </View>

                    <View style={[styles.totalRow, styles.totalRowGrand]}>
                        <Text style={styles.totalLabelGrand}>Total:</Text>
                        <Text style={styles.totalValueGrand}>${totals.total.toFixed(2)}</Text>
                    </View>
                </View>

                <View style={styles.spacer} />
            </ScrollView>

            {/* Item Picker Modal */}
            <Modal
                visible={showItemPicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowItemPicker(false)}
            >
                <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
                    <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Item</Text>
                            <TouchableOpacity onPress={() => setShowItemPicker(false)}>
                                <Ionicons name="close" size={28} color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={items}
                            keyExtractor={(item) => item.id}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={styles.itemOption}
                                    onPress={() => addLineItem(item)}
                                >
                                    <View>
                                        <Text style={styles.itemOptionName}>{item.name}</Text>
                                        <Text style={styles.itemOptionPrice}>${item.price.toFixed(2)}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            )}
                            ListEmptyComponent={
                                <View style={styles.emptyList}>
                                    <Ionicons name="cube-outline" size={40} color={colors.textSecondary} />
                                    <Text style={styles.emptyListText}>No items available</Text>
                                </View>
                            }
                        />
                    </View>
                </View>
            </Modal>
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
        content: {
            flex: 1,
        },
        contentContainer: {
            padding: 16,
            paddingBottom: 32,
        },
        section: {
            marginBottom: 24,
        },
        sectionHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
        },
        sectionTitle: {
            fontSize: 16,
            fontWeight: '600',
            color: colors.text,
        },
        addItemButton: {
            padding: 4,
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
        emptyState: {
            alignItems: 'center',
            paddingVertical: 32,
        },
        emptyStateText: {
            fontSize: 14,
            color: colors.textSecondary,
            marginTop: 8,
        },
        itemsList: {
            gap: 12,
        },
        lineItemCard: {
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 12,
        },
        lineItemHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 12,
        },
        lineItemInfo: {
            flex: 1,
        },
        lineItemName: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.text,
        },
        lineItemSku: {
            fontSize: 12,
            color: colors.textSecondary,
            marginTop: 4,
        },
        deleteButton: {
            padding: 4,
        },
        lineItemInputs: {
            flexDirection: 'row',
            gap: 8,
            alignItems: 'flex-end',
        },
        lineItemInput: {
            flex: 1,
        },
        inputLabel: {
            fontSize: 12,
            fontWeight: '500',
            color: colors.textSecondary,
            marginBottom: 4,
        },
        smallInput: {
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 6,
            fontSize: 12,
            color: colors.text,
        },
        lineItemTotal: {
            flex: 1,
        },
        totalText: {
            fontSize: 14,
            fontWeight: '600',
            color: colors.text,
        },
        discountContainer: {
            gap: 12,
        },
        discountTypeButtons: {
            flexDirection: 'row',
            gap: 8,
        },
        discountTypeButton: {
            flex: 1,
            paddingVertical: 8,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
        },
        discountTypeButtonActive: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
        },
        discountTypeButtonText: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.text,
        },
        discountTypeButtonTextActive: {
            color: '#ffffff',
        },
        totalsSection: {
            backgroundColor: colors.card,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
        },
        totalRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingVertical: 8,
        },
        totalRowGrand: {
            paddingVertical: 12,
            marginTop: 8,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
        totalLabel: {
            fontSize: 14,
            color: colors.textSecondary,
        },
        totalLabelGrand: {
            fontSize: 16,
            fontWeight: '600',
            color: colors.text,
        },
        totalValue: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.text,
        },
        totalValueGrand: {
            fontSize: 18,
            fontWeight: '700',
            color: colors.primary,
        },
        spacer: {
            height: 20,
        },
        modalOverlay: {
            flex: 1,
            justifyContent: 'flex-end',
        },
        modalContent: {
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            maxHeight: '80%',
        },
        modalHeader: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        modalTitle: {
            fontSize: 18,
            fontWeight: '600',
            color: colors.text,
        },
        itemOption: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        itemOptionName: {
            fontSize: 14,
            fontWeight: '500',
            color: colors.text,
        },
        itemOptionPrice: {
            fontSize: 12,
            color: colors.textSecondary,
            marginTop: 4,
        },
        emptyList: {
            alignItems: 'center',
            paddingVertical: 40,
        },
        emptyListText: {
            fontSize: 14,
            color: colors.textSecondary,
            marginTop: 8,
        },
    });
