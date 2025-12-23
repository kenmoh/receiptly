// import { useState, useEffect } from 'react';
// import { supabase } from '../lib/supabase';
// import { Document, LineItem } from '../types';
// import { useAuth } from '../contexts/AuthContext';
// import { sendDocumentEmail } from '../lib/emailService';
// import { useTheme } from '../contexts/ThemeContext';

// export function useDocuments() {
//   const [documents, setDocuments] = useState<Document[]>([]);
//   const [loading, setLoading] = useState(true);
//   const { user } = useAuth();

//   useEffect(() => {
//     if (user) {
//       fetchDocuments();
//       subscribeToDocuments();
//     }
//   }, [user]);

//   const fetchDocuments = async () => {
//     try {
//       const { data, error } = await supabase
//         .from('documents')
//         .select(`
//           *,
//           line_items (*)
//         `)
//         .order('created_at', { ascending: false });

//       if (error) throw error;
//       setDocuments(data || []);
//     } catch (error) {
//       console.error('Error fetching documents:', error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const subscribeToDocuments = () => {
//     const subscription = supabase
//       .channel('documents_changes')
//       .on(
//         'postgres_changes',
//         {
//           event: '*',
//           schema: 'public',
//           table: 'documents',
//         },
//         () => {
//           fetchDocuments();
//         }
//       )
//       .subscribe();

//     return () => {
//       subscription.unsubscribe();
//     };
//   };

//   const createDocument = async (
//     doc: Omit<Document, 'id' | 'seller_id' | 'created_at' | 'updated_at' | 'doc_number'>,
//     lineItems: Omit<LineItem, 'id' | 'document_id' | 'created_at'>[]
//   ) => {
//     if (!user) throw new Error('No user logged in');

//     // Add seller_id to the document
//     const docWithSeller = {
//       ...doc,
//       seller_id: user.id, // ✅ THIS WAS MISSING!
//     };

//     // Create document
//     const { data: document, error: docError } = await supabase
//       .from('documents')
//       .insert([docWithSeller])
//       .select()
//       .single();

//     if (docError) throw docError;

//     // Create line items
//     const itemsToInsert = lineItems.map(item => ({
//       ...item,
//       document_id: document.id,
//     }));

//     const { error: lineError } = await supabase
//       .from('line_items')
//       .insert(itemsToInsert);

//     if (lineError) throw lineError;

//     return document;
//   };

//   const updateDocument = async (
//     id: string,
//     updates: Partial<Document>,
//     lineItems?: Omit<LineItem, 'id' | 'document_id' | 'created_at'>[]
//   ) => {
//     // Update document
//     const { error: docError } = await supabase
//       .from('documents')
//       .update(updates)
//       .eq('id', id);

//     if (docError) throw docError;

//     // Update line items if provided
//     if (lineItems) {
//       // Delete existing line items
//       await supabase
//         .from('line_items')
//         .delete()
//         .eq('document_id', id);

//       // Insert new line items
//       const itemsToInsert = lineItems.map(item => ({
//         ...item,
//         document_id: id,
//       }));

//       const { error: lineError } = await supabase
//         .from('line_items')
//         .insert(itemsToInsert);

//       if (lineError) throw lineError;
//     }
//   };

//   const deleteDocument = async (id: string) => {
//     const { error } = await supabase
//       .from('documents')
//       .delete()
//       .eq('id', id);

//     if (error) throw error;
//   };

//   return {
//     documents,
//     loading,
//     createDocument,
//     updateDocument,
//     deleteDocument,
//     refreshDocuments: fetchDocuments,
//   };
// }


import { useEffect, useState } from 'react';
import { generateId, getDatabase, getNextDocNumber } from '../lib/database';
import { events, REFRESH_EVENTS } from '../lib/events';
import { Document, LineItem } from '../types';

type LineItemInput = Omit<LineItem, 'id' | 'document_id' | 'created_at'>;

export function useDocuments() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocuments();

    // Subscribe to refresh events
    const unsubscribe = events.on(REFRESH_EVENTS.DOCUMENTS, loadDocuments);
    return () => unsubscribe();
  }, []);

  const loadDocuments = async () => {
    try {
      const db = await getDatabase();
      const docs = await db.getAllAsync<Document>(
        'SELECT * FROM documents ORDER BY created_at DESC'
      );

      // Load line items for each document
      const docsWithItems = await Promise.all(
        docs.map(async (doc) => {
          const items = await db.getAllAsync<LineItem>(
            'SELECT * FROM line_items WHERE document_id = ?',
            doc.id
          );
          return { ...doc, line_items: items };
        })
      );

      setDocuments(docsWithItems);
    } catch (error) {
      console.error('Error loading documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const createDocument = async (
    doc: Omit<Document, 'id' | 'doc_number' | 'created_at' | 'updated_at' | 'line_items'>,
    lineItems: LineItemInput[]
  ) => {
    try {
      const db = await getDatabase();
      const id = generateId();
      const docNumber = await getNextDocNumber(doc.type);

      // Insert document
      await db.runAsync(
        `INSERT INTO documents (
          id, customer_name, customer_email, customer_phone, doc_number, type, status,
          issue_date, due_date, subtotal, tax_rate, tax_amount, discount_type, 
          discount_value, shipping, total, notes, pdf_path
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        doc.customer_name,
        doc.customer_email,
        doc.customer_phone,
        docNumber,
        doc.type,
        doc.status,
        doc.issue_date,
        doc.due_date,
        doc.subtotal,
        doc.tax_rate,
        doc.tax_amount,
        doc.discount_type,
        doc.discount_value,
        doc.shipping,
        doc.total,
        doc.notes,
        doc.pdf_path
      );

      // Insert line items
      for (const item of lineItems) {
        const itemId = generateId();
        await db.runAsync(
          `INSERT INTO line_items (
            id, document_id, item_id, item_name, item_sku, quantity, unit_price, total
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          itemId,
          id,
          item.item_id,
          item.item_name,
          item.item_sku,
          item.quantity,
          item.unit_price,
          item.total
        );
      }

      // Emit refresh events
      events.emit(REFRESH_EVENTS.DOCUMENTS);
      events.emit(REFRESH_EVENTS.DASHBOARD);

      return id;
    } catch (error) {
      console.error('Error creating document:', error);
      throw error;
    }
  };

  const updateDocument = async (
    id: string,
    updates: Partial<Document>,
    lineItems?: LineItemInput[]
  ) => {
    try {
      const db = await getDatabase();

      // Update document
      const fields = Object.keys(updates)
        .filter(key => key !== 'line_items')
        .map(key => `${key} = ?`)
        .join(', ');
      const values = [
        ...Object.entries(updates)
          .filter(([key]) => key !== 'line_items')
          .map(([, value]) => value as string | number | null),
        id
      ];

      if (fields) {
        await db.runAsync(
          `UPDATE documents SET ${fields} WHERE id = ?`,
          ...values
        );
      }

      // Update line items if provided
      if (lineItems) {
        // Delete existing line items
        await db.runAsync('DELETE FROM line_items WHERE document_id = ?', id);

        // Insert new line items
        for (const item of lineItems) {
          const itemId = generateId();
          await db.runAsync(
            `INSERT INTO line_items (
              id, document_id, item_id, item_name, item_sku, quantity, unit_price, total
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            itemId,
            id,
            item.item_id,
            item.item_name,
            item.item_sku,
            item.quantity,
            item.unit_price,
            item.total
          );
        }
      }

      // Emit refresh events
      events.emit(REFRESH_EVENTS.DOCUMENTS);
      events.emit(REFRESH_EVENTS.DASHBOARD);
    } catch (error) {
      console.error('Error updating document:', error);
      throw error;
    }
  };

  const deleteDocument = async (id: string) => {
    try {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM documents WHERE id = ?', id);

      // Emit refresh events
      events.emit(REFRESH_EVENTS.DOCUMENTS);
      events.emit(REFRESH_EVENTS.DASHBOARD);
    } catch (error) {
      console.error('Error deleting document:', error);
      throw error;
    }
  };

  const getDocumentById = async (id: string): Promise<Document | null> => {
    try {
      const db = await getDatabase();
      const doc = await db.getFirstAsync<Document>(
        'SELECT * FROM documents WHERE id = ?',
        id
      );

      if (!doc) return null;

      const items = await db.getAllAsync<LineItem>(
        'SELECT * FROM line_items WHERE document_id = ?',
        id
      );

      return { ...doc, line_items: items };
    } catch (error) {
      console.error('Error getting document:', error);
      return null;
    }
  };

  return {
    documents,
    loading,
    createDocument,
    updateDocument,
    deleteDocument,
    getDocumentById,
    refreshDocuments: loadDocuments,
  };
}