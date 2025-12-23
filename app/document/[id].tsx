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
import { useTheme } from '../../contexts/ThemeContext';
import { useDocuments } from '../../hooks/useDocuments';
import { useProfile } from '../../hooks/useProfile';
import { generatePDF, savePDFLocally, sharePDF } from '../../lib/pdfGenerator';
import { Document, InvoiceStatus } from '../../types';

export default function DocumentDetail() {
  const { colors } = useTheme();
  const { profile } = useProfile();
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { updateDocument, deleteDocument, getDocumentById } = useDocuments();
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const styles = createStyles(colors);

  useEffect(() => {
    loadDocument();
  }, [id]);

  const loadDocument = async () => {
    try {
      const doc = await getDocumentById(id as string);
      setDocument(doc);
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
      await updateDocument(document.id, { status: newStatus });
      setDocument({ ...document, status: newStatus });
      Alert.alert('Success', `Status updated to ${newStatus}`);

      // Reload to get updated data (stock changes etc)
      await loadDocument();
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

      // Save PDF locally
      const savedPath = await savePDFLocally(pdfUri, document.doc_number);

      // Update document with PDF path
      await updateDocument(document.id, { pdf_path: savedPath });

      // Share PDF
      await sharePDF(pdfUri, document.doc_number);

      setDocument({ ...document, pdf_path: savedPath });
      Alert.alert('Success', 'PDF generated and saved');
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
Amount: ${profile?.currency || 'USD'} ${document.total.toFixed(2)}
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
              await deleteDocument(document.id);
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
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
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
        title: document.doc_number,
        headerRight: () => (
          <TouchableOpacity onPress={handleGeneratePDF} style={styles.shareButton}>
            <Ionicons name="share-outline" size={24} color={colors.text} />
          </TouchableOpacity>
        ),

      }}

      />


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
          {document.line_items?.map((item) => (
            <View key={item.id} style={styles.lineItem}>
              <View style={styles.lineItemHeader}>
                <Text style={styles.lineItemName}>{item.item_name}</Text>
                <Text style={styles.lineItemTotal}>
                  {profile?.currency || 'USD'} {item.total.toFixed(2)}
                </Text>
              </View>
              {item.item_sku && (
                <Text style={styles.lineItemSku}>SKU: {item.item_sku}</Text>
              )}
              <View style={styles.lineItemDetails}>
                <Text style={styles.lineItemDetail}>
                  Qty: {item.quantity} × {profile?.currency || 'USD'} {item.unit_price.toFixed(2)}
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
                {profile?.currency || 'USD'} {document.subtotal.toFixed(2)}
              </Text>
            </View>

            {document.discount_value > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>
                  Discount {document.discount_type === 'percent' ? `(${document.discount_value}%)` : ''}:
                </Text>
                <Text style={[styles.totalValue, { color: colors.error }]}>
                  -{profile?.currency || 'USD'}{' '}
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
                {profile?.currency || 'USD'} {document.tax_amount.toFixed(2)}
              </Text>
            </View>

            {document.shipping > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Shipping:</Text>
                <Text style={styles.totalValue}>
                  {profile?.currency || 'USD'} {document.shipping.toFixed(2)}
                </Text>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.grandTotalLabel}>Total:</Text>
              <Text style={styles.grandTotalValue}>
                {profile?.currency || 'USD'} {document.total.toFixed(2)}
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
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.actionButton, styles.pdfButton]}
            onPress={handleGeneratePDF}
            disabled={generating}
          >
            <Ionicons name="document-text-outline" size={20} color="#ffffff" />
            <Text style={styles.actionButtonText}>
              {generating ? 'Generating PDF...' : 'Share PDF'}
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
  shareButton: {
    padding: 4,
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
    marginBottom: 20,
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
    color: colors.textSecondary,
    marginBottom: 4,
  },
  lineItemDetails: {
    flexDirection: 'row',
  },
  lineItemDetail: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  notesText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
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
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});
