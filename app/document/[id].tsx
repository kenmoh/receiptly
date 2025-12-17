import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { generatePDF, savePDFToSupabase, sharePDF } from '../../lib/pdfGenerator';
import { supabase } from '../../lib/supabase';
import { Document, InvoiceStatus } from '../../types';

export default function DocumentDetail() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadDocument();
  }, [id]);

  const loadDocument = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select(`
          *,
          line_items (*)
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      setDocument(data);
    } catch (error) {
      console.error('Error loading document:', error);
      Alert.alert('Error', 'Failed to load document');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (newStatus: InvoiceStatus) => {
    if (!document) return;

    try {
      const { error } = await supabase
        .from('documents')
        .update({ status: newStatus })
        .eq('id', document.id);

      if (error) throw error;

      setDocument({ ...document, status: newStatus });
      Alert.alert('Success', `Status updated to ${newStatus}`);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleGeneratePDF = async () => {
    if (!document || !profile) return;

    setGenerating(true);
    try {
      // Generate PDF
      const pdfUri = await generatePDF(document, profile);

      // Save to Supabase Storage
      const publicUrl = await savePDFToSupabase(pdfUri, document.id, supabase);

      // Update document with PDF URL
      await supabase
        .from('documents')
        .update({ pdf_url: publicUrl })
        .eq('id', document.id);

      // Share PDF
      await sharePDF(pdfUri, document.doc_number);

      setDocument({ ...document, pdf_url: publicUrl });
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleShare = async () => {
    if (!document) return;

    const message = `${document.type === 'invoice' ? 'Invoice' : 'Receipt'} ${document.doc_number}
Customer: ${document.customer_name}
Amount: ${profile?.currency} ${document.total.toFixed(2)}
Status: ${document.status}`;

    try {
      await Share.share({
        message,
        title: document.doc_number,
      });
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleDelete = () => {
    if (!document) return;

    if (document.status === 'paid') {
      Alert.alert('Cannot Delete', 'Paid documents cannot be deleted.');
      return;
    }

    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete ${document.doc_number}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await supabase.from('documents').delete().eq('id', document.id);
              Alert.alert('Success', 'Document deleted', [
                { text: 'OK', onPress: () => router.back() },
              ]);
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const styles = createStyles(colors);

  const getStatusColor = (status: InvoiceStatus) => {
    switch (status) {
      case 'paid':
        return colors.success;
      case 'sent':
        return colors.info;
      case 'overdue':
        return colors.error;
      case 'draft':
        return colors.textSecondary;
      default:
        return colors.textSecondary;
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!document) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{
        title: `${loading ? 'Loading...' : document.doc_number}`,
        headerRight: () => (<TouchableOpacity onPress={handleShare} style={styles.shareButton}>
          <Ionicons name="share-outline" size={24} color={colors.text} />
        </TouchableOpacity>),
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
      }} />


      <ScrollView style={styles.content}>
        {/* Status & Type */}
        <View style={styles.badges}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(document.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(document.status) }]}>
              {document.status}
            </Text>
          </View>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText}>{document.type}</Text>
          </View>
        </View>

        {/* Customer Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer</Text>
          <View style={styles.card}>
            <Text style={styles.customerName}>{document.customer_name}</Text>
            {document.customer_email && (
              <Text style={styles.customerDetail}>{document.customer_email}</Text>
            )}
            {document.customer_phone && (
              <Text style={styles.customerDetail}>{document.customer_phone}</Text>
            )}
          </View>
        </View>

        {/* Dates */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dates</Text>
          <View style={styles.card}>
            <View style={styles.dateRow}>
              <Text style={styles.dateLabel}>Issue Date:</Text>
              <Text style={styles.dateValue}>
                {format(new Date(document.issue_date), 'MMM dd, yyyy')}
              </Text>
            </View>
            {document.due_date && (
              <View style={styles.dateRow}>
                <Text style={styles.dateLabel}>Due Date:</Text>
                <Text style={styles.dateValue}>
                  {format(new Date(document.due_date), 'MMM dd, yyyy')}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Line Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Items</Text>
          {document.line_items?.map((item, index) => (
            <View key={item.id} style={styles.lineItem}>
              <View style={styles.lineItemHeader}>
                <Text style={styles.lineItemName}>{item.item_name}</Text>
                <Text style={styles.lineItemTotal}>
                  {profile?.currency} {item.total.toFixed(2)}
                </Text>
              </View>
              {item.item_sku && (
                <Text style={[styles.lineItemSku, { color: colors.textSecondary }]}>SKU: {item.item_sku}</Text>
              )}
              <View style={styles.lineItemDetails}>
                <Text style={styles.lineItemDetail}>
                  Qty: {item.quantity} × {profile?.currency} {item.unit_price.toFixed(2)}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary</Text>
          <View style={styles.card}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text style={styles.totalValue}>
                {profile?.currency} {document.subtotal.toFixed(2)}
              </Text>
            </View>

            {document.discount_value > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  Discount {document.discount_type === 'percent' ? `(${document.discount_value}%)` : ''}:
                </Text>
                <Text style={[styles.totalValue, { color: colors.error }]}>
                  -{profile?.currency}{' '}
                  {(document.discount_type === 'fixed'
                    ? document.discount_value
                    : (document.subtotal * document.discount_value) / 100
                  ).toFixed(2)}
                </Text>
              </View>
            )}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax ({document.tax_rate}%):</Text>
              <Text style={styles.totalValue}>
                {profile?.currency} {document.tax_amount.toFixed(2)}
              </Text>
            </View>

            {document.shipping > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Shipping:</Text>
                <Text style={styles.totalValue}>
                  {profile?.currency} {document.shipping.toFixed(2)}
                </Text>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.grandTotalLabel}>Total:</Text>
              <Text style={styles.grandTotalValue}>
                {profile?.currency} {document.total.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {document.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.card}>
              <Text style={styles.notesText}>{document.notes}</Text>
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={[styles.section, { marginBottom: 30 }]}>
          <TouchableOpacity
            style={[styles.actionButton, styles.pdfButton]}
            onPress={handleGeneratePDF}
            disabled={generating}
          >
            <Ionicons name="document-text-outline" size={20} color="#ffffff" />
            <Text style={styles.actionButtonText}>
              {generating ? 'Generating PDF...' : 'Generate & Share PDF'}
            </Text>
          </TouchableOpacity>

          {document.status === 'draft' && (
            <TouchableOpacity
              style={[styles.actionButton, styles.sendButton]}
              onPress={() => updateStatus('sent')}
            >
              <Ionicons name="send-outline" size={20} color="#ffffff" />
              <Text style={styles.actionButtonText}>Mark as Sent</Text>
            </TouchableOpacity>
          )}

          {document.status === 'sent' && (
            <TouchableOpacity
              style={[styles.actionButton, styles.paidButton]}
              onPress={() => updateStatus('paid')}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#ffffff" />
              <Text style={styles.actionButtonText}>Mark as Paid</Text>
            </TouchableOpacity>
          )}

          {document.status !== 'paid' && (
            <TouchableOpacity
              style={[styles.actionButton, styles.deleteButton]}
              onPress={handleDelete}
            >
              <Ionicons name="trash-outline" size={20} color="#ffffff" />
              <Text style={styles.actionButtonText}>Delete Document</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}


const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
  },
  shareButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  badges: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.textSecondary + '20',
  },
  typeText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  customerDetail: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  lineItem: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  lineItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  lineItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  lineItemTotal: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  lineItemSku: {
    fontSize: 12,
  },
  lineItemDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  lineItemDetails: {
    marginTop: 8,
  },
  totalSection: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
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
  grandTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  grandTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  grandTotalValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 0,
    marginBottom: 12,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  pdfButton: {
    backgroundColor: colors.primary,
  },
  sendButton: {
    backgroundColor: colors.info,
  },
  paidButton: {
    backgroundColor: colors.success,
  },
  deleteButton: {
    backgroundColor: colors.error,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  notesText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  statusActions: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  statusButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  statusButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
});