import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, Stack } from 'expo-router';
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
import { useProfile } from '../hooks/useProfile';
import { generatePDF, savePDFLocally, sharePDF } from '../lib/pdfGenerator';
import { DocumentType, Item, LineItem } from '../types';

type LineItemInput = Omit<LineItem, 'id' | 'document_id' | 'created_at'>;

export default function CreateInvoice() {
  const { colors } = useTheme();
  const { profile } = useProfile();
  const { createDocument, getDocumentById, updateDocument } = useDocuments();
  const { items } = useItems();


  const [type, setType] = useState<DocumentType>('invoice');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [issueDate, setIssueDate] = useState(new Date());
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
  const [showIssueDatePicker, setShowIssueDatePicker] = useState(false);
  const [showDueDatePicker, setShowDueDatePicker] = useState(false);
  const [lineItems, setLineItems] = useState<LineItemInput[]>([]);
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('percent');
  const [discountValue, setDiscountValue] = useState('0');
  const [shipping, setShipping] = useState('0');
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
    const shippingAmount = parseFloat(shipping) || 0;
    const total = afterDiscount + tax + shippingAmount;

    return {
      subtotal,
      discount,
      tax,
      total: Math.max(0, total),
    };
  };

  const totals = calculateTotals();

  const handleSave = async (status: 'draft' | 'sent') => {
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
        type,
        status,
        issue_date: issueDate.toISOString().split('T')[0],
        due_date: type === 'invoice' ? dueDate.toISOString().split('T')[0] : null,
        subtotal: totals.subtotal,
        tax_rate: taxRate,
        tax_amount: totals.tax,
        discount_type: discountType,
        discount_value: parseFloat(discountValue) || 0,
        shipping: parseFloat(shipping) || 0,
        total: totals.total,
        notes: notes.trim() || null,
        pdf_path: null,
      };

      const docId = await createDocument(doc, lineItems);

      if (status === 'sent' && profile) {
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

      Alert.alert(
        'Success',
        `${type === 'invoice' ? 'Invoice' : 'Receipt'} ${status === 'draft' ? 'saved as draft' : 'created and shared successfully'}`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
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
        title: type === 'invoice' ? 'New Invoice' : 'New Receipt'


      }} />


      {/* Type Toggle */}
      <View style={styles.typeToggle}>
        <TouchableOpacity
          style={[styles.typeButton, type === 'invoice' && styles.typeButtonActive]}
          onPress={() => setType('invoice')}
        >
          <Text style={[styles.typeButtonText, type === 'invoice' && styles.typeButtonTextActive]}>
            Invoice
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.typeButton, type === 'receipt' && styles.typeButtonActive]}
          onPress={() => setType('receipt')}
        >
          <Text style={[styles.typeButtonText, type === 'receipt' && styles.typeButtonTextActive]}>
            Receipt
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Information</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Customer Name *</Text>
            <TextInput
              style={styles.input}
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="John Doe"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={customerEmail}
              onChangeText={setCustomerEmail}
              placeholder="john@example.com"
              placeholderTextColor={colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone</Text>
            <TextInput
              style={styles.input}
              value={customerPhone}
              onChangeText={setCustomerPhone}
              placeholder="+1 234 567 8900"
              placeholderTextColor={colors.textSecondary}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        {/* Dates */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dates</Text>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={styles.label}>Issue Date</Text>
              <TouchableOpacity
                style={styles.dateInput}
                onPress={() => setShowIssueDatePicker(true)}
              >
                <Text style={styles.dateText}>
                  {issueDate.toLocaleDateString()}
                </Text>
                <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {type === 'invoice' && (
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Due Date</Text>
                <TouchableOpacity
                  style={styles.dateInput}
                  onPress={() => setShowDueDatePicker(true)}
                >
                  <Text style={styles.dateText}>
                    {dueDate.toLocaleDateString()}
                  </Text>
                  <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}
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
              <Ionicons name="add-circle" size={20} color={colors.primary} />
              <Text style={styles.addItemText}>Add Item</Text>
            </TouchableOpacity>
          </View>

          {lineItems.map((item, index) => (
            <View key={index} style={styles.lineItem}>
              <View style={styles.lineItemHeader}>
                <Text style={styles.lineItemName}>{item.item_name}</Text>
                <TouchableOpacity onPress={() => removeLineItem(index)}>
                  <Ionicons name="close-circle" size={20} color={colors.error} />
                </TouchableOpacity>
              </View>

              <View style={styles.lineItemRow}>
                <View style={styles.lineItemInput}>
                  <Text style={styles.lineItemLabel}>Qty</Text>
                  <TextInput
                    style={styles.lineItemField}
                    value={item.quantity.toString()}
                    onChangeText={(value) => updateLineItem(index, 'quantity', parseInt(value) || 0)}
                    keyboardType="number-pad"
                  />
                </View>

                <View style={styles.lineItemInput}>
                  <Text style={styles.lineItemLabel}>Price</Text>
                  <TextInput
                    style={styles.lineItemField}
                    value={item.unit_price.toFixed(2)}
                    onChangeText={(value) => updateLineItem(index, 'unit_price', parseFloat(value) || 0)}
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={styles.lineItemInput}>
                  <Text style={styles.lineItemLabel}>Total</Text>
                  <Text style={styles.lineItemTotal}>
                    {profile?.currency || 'USD'} {item.total.toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          ))}

          {lineItems.length === 0 && (
            <View style={styles.emptyItems}>
              <Ionicons name="cube-outline" size={32} color={colors.textSecondary} />
              <Text style={styles.emptyItemsText}>No items added yet</Text>
            </View>
          )}
        </View>

        {/* Additional Charges */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Additional Charges</Text>

          <View style={styles.row}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={styles.label}>Discount Type</Text>
              <View style={styles.discountTypeToggle}>
                <TouchableOpacity
                  style={[
                    styles.discountTypeButton,
                    discountType === 'percent' && styles.discountTypeButtonActive,
                  ]}
                  onPress={() => setDiscountType('percent')}
                >
                  <Text
                    style={[
                      styles.discountTypeText,
                      discountType === 'percent' && styles.discountTypeTextActive,
                    ]}
                  >
                    %
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.discountTypeButton,
                    discountType === 'fixed' && styles.discountTypeButtonActive,
                  ]}
                  onPress={() => setDiscountType('fixed')}
                >
                  <Text
                    style={[
                      styles.discountTypeText,
                      discountType === 'fixed' && styles.discountTypeTextActive,
                    ]}
                  >
                    {profile?.currency || 'USD'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={styles.label}>Discount Value</Text>
              <TextInput
                style={styles.input}
                value={discountValue}
                onChangeText={setDiscountValue}
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Shipping ({profile?.currency || 'USD'})</Text>
            <TextInput
              style={styles.input}
              value={shipping}
              onChangeText={setShipping}
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Thank you for your business!"
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Totals Summary */}
        <View style={styles.totalsCard}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>
              {profile?.currency || 'USD'} {totals.subtotal.toFixed(2)}
            </Text>
          </View>

          {totals.discount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Discount:</Text>
              <Text style={[styles.totalValue, { color: colors.error }]}>
                -{profile?.currency || 'USD'} {totals.discount.toFixed(2)}
              </Text>
            </View>
          )}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tax ({taxRate}%):</Text>
            <Text style={styles.totalValue}>
              {profile?.currency || 'USD'} {totals.tax.toFixed(2)}
            </Text>
          </View>

          {parseFloat(shipping) > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Shipping:</Text>
              <Text style={styles.totalValue}>
                {profile?.currency || 'USD'} {parseFloat(shipping).toFixed(2)}
              </Text>
            </View>
          )}

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.grandTotalLabel}>Total:</Text>
            <Text style={styles.grandTotalValue}>
              {profile?.currency || 'USD'} {totals.total.toFixed(2)}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.draftButton]}
          onPress={() => handleSave('draft')}
          disabled={loading}
        >
          <Text style={styles.draftButtonText}>Save as Draft</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.createButton]}
          onPress={() => handleSave('sent')}
          disabled={loading}
        >
          <Text style={styles.createButtonText}>
            {loading ? 'Creating...' : 'Create & Share'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Item Picker Modal */}
      <Modal
        visible={showItemPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowItemPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Item</Text>
              <TouchableOpacity onPress={() => setShowItemPicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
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
                    {item.sku && <Text style={styles.itemOptionSku}>SKU: {item.sku}</Text>}
                    <Text style={styles.itemOptionStock}>Stock: {item.stock}</Text>
                  </View>
                  <Text style={styles.itemOptionPrice}>
                    {profile?.currency || 'USD'} {item.price.toFixed(2)}
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={styles.emptyModal}>
                  <Text style={styles.emptyModalText}>No items available</Text>
                  <TouchableOpacity
                    style={styles.addItemLink}
                    onPress={() => {
                      setShowItemPicker(false);
                      router.push('/add-item');
                    }}
                  >
                    <Text style={styles.addItemLinkText}>Add New Item</Text>
                  </TouchableOpacity>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Date Pickers */}
      {showIssueDatePicker && (
        <DateTimePicker
          value={issueDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowIssueDatePicker(false);
            if (date) setIssueDate(date);
          }}
        />
      )}

      {showDueDatePicker && (
        <DateTimePicker
          value={dueDate}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setShowDueDatePicker(false);
            if (date) setDueDate(date);
          }}
        />
      )}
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
  headerRight: {
    width: 36,
  },
  typeToggle: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  typeButtonTextActive: {
    color: '#ffffff',
  },
  form: {
    flex: 1,
    marginBottom: 25
  },
  formContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  dateInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
  },
  dateText: {
    fontSize: 16,
    color: colors.text,
  },
  lineItem: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  lineItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  lineItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  lineItemRow: {
    flexDirection: 'row',
    gap: 8,
  },
  lineItemInput: {
    flex: 1,
  },
  lineItemLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  lineItemField: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 8,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  lineItemTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    paddingVertical: 8,
  },
  emptyItems: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyItemsText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
  },
  discountTypeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    overflow: 'hidden',
    height: 55,
    alignItems: 'center'
  },
  discountTypeButton: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
  },
  discountTypeButtonActive: {
    backgroundColor: colors.primary + '20',
  },
  discountTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  discountTypeTextActive: {
    color: colors.primary,
  },
  totalsCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 80,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  grandTotalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
  },
  actions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginBottom: 20
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  draftButton: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  draftButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  createButton: {
    backgroundColor: colors.primary,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
  },
  itemOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemOptionName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  itemOptionSku: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  itemOptionStock: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  itemOptionPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  emptyModal: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyModalText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  addItemLink: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: 12,
  },
  addItemLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
});

