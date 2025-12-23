import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Document, Profile } from '../types';
import { format } from 'date-fns';

export async function generatePDF(document: Document, profile: Profile): Promise<string> {
  const html = generateInvoiceHTML(document, profile);
  
  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  return uri;
}

export async function sharePDF(uri: string, documentNumber: string) {
  const canShare = await Sharing.isAvailableAsync();
  
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Share ${documentNumber}`,
      UTI: 'com.adobe.pdf',
    });
  } else {
    throw new Error('Sharing is not available on this device');
  }
}

export async function savePDFLocally(
  uri: string,
  documentNumber: string
): Promise<string> {
  const fileName = `${documentNumber}.pdf`;
  const newPath = `${FileSystem.documentDirectory}${fileName}`;

  try {
    await FileSystem.copyAsync({
      from: uri,
      to: newPath,
    });
    return newPath;
  } catch (error) {
    console.error('Error saving PDF:', error);
    throw error;
  }
}

// Update the savePDFLocally function:

// export async function savePDFLocally(
//   uri: string,
//   documentNumber: string
// ): Promise<string> {
//   const fileName = `${documentNumber}.pdf`;
//   const newPath = `${FileSystem.documentDirectory}${fileName}`;

//   try {
//     const fileContent = await FileSystem.readAsStringAsync(uri, {
//       encoding: FileSystem.EncodingType.Base64,
//     });
    
//     await FileSystem.writeAsStringAsync(newPath, fileContent, {
//       encoding: FileSystem.EncodingType.Base64,
//     });
    
//     return newPath;
//   } catch (error) {
//     console.error('Error saving PDF:', error);
//     throw error;
//   }
// }

function generateInvoiceHTML(document: Document, profile: Profile): string {
  const isInvoice = document.type === 'invoice';
  const title = isInvoice ? 'INVOICE' : 'RECEIPT';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${document.doc_number}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          color: #1e293b;
          padding: 40px;
          background: #ffffff;
        }
        
        .container {
          max-width: 800px;
          margin: 0 auto;
        }
        
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 40px;
          padding-bottom: 20px;
          border-bottom: 3px solid #6366f1;
        }
        
        .logo-section {
          flex: 1;
        }
        
        .logo {
          width: 80px;
          height: 80px;
          margin-bottom: 12px;
        }
        
        .business-name {
          font-size: 24px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 8px;
        }
        
        .business-info {
          font-size: 13px;
          color: #64748b;
          line-height: 1.6;
        }
        
        .doc-info {
          text-align: right;
        }
        
        .doc-title {
          font-size: 32px;
          font-weight: 700;
          color: #6366f1;
          margin-bottom: 12px;
        }
        
        .doc-number {
          font-size: 16px;
          color: #0f172a;
          font-weight: 600;
          margin-bottom: 8px;
        }
        
        .doc-dates {
          font-size: 13px;
          color: #64748b;
          line-height: 1.8;
        }
        
        .section {
          margin-bottom: 32px;
        }
        
        .section-title {
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #6366f1;
          font-weight: 600;
          margin-bottom: 8px;
        }
        
        .customer-info {
          background: #f8fafc;
          padding: 20px;
          border-radius: 8px;
        }
        
        .customer-name {
          font-size: 18px;
          font-weight: 600;
          color: #0f172a;
          margin-bottom: 8px;
        }
        
        .customer-details {
          font-size: 14px;
          color: #64748b;
          line-height: 1.6;
        }
        
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 24px;
        }
        
        .items-table thead {
          background: #f1f5f9;
        }
        
        .items-table th {
          padding: 12px;
          text-align: left;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #475569;
          font-weight: 600;
        }
        
        .items-table th:last-child,
        .items-table td:last-child {
          text-align: right;
        }
        
        .items-table td {
          padding: 16px 12px;
          border-bottom: 1px solid #e2e8f0;
          font-size: 14px;
          color: #1e293b;
        }
        
        .item-name {
          font-weight: 600;
          margin-bottom: 4px;
        }
        
        .item-sku {
          font-size: 12px;
          color: #94a3b8;
        }
        
        .totals {
          margin-left: auto;
          width: 300px;
        }
        
        .total-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          font-size: 14px;
        }
        
        .total-label {
          color: #64748b;
        }
        
        .total-value {
          font-weight: 600;
          color: #1e293b;
        }
        
        .discount-row .total-value {
          color: #ef4444;
        }
        
        .grand-total {
          padding: 16px 0;
          border-top: 2px solid #e2e8f0;
          margin-top: 8px;
        }
        
        .grand-total .total-label {
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
        }
        
        .grand-total .total-value {
          font-size: 20px;
          font-weight: 700;
          color: #6366f1;
        }
        
        .notes {
          background: #f8fafc;
          padding: 20px;
          border-radius: 8px;
          border-left: 4px solid #6366f1;
        }
        
        .notes-title {
          font-size: 14px;
          font-weight: 600;
          color: #0f172a;
          margin-bottom: 8px;
        }
        
        .notes-content {
          font-size: 13px;
          color: #64748b;
          line-height: 1.6;
        }
        
        .footer {
          margin-top: 60px;
          padding-top: 20px;
          border-top: 1px solid #e2e8f0;
          text-align: center;
          font-size: 12px;
          color: #94a3b8;
        }
        
        .status-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        
        .status-paid {
          background: #dcfce7;
          color: #166534;
        }
        
        .status-sent {
          background: #dbeafe;
          color: #1e40af;
        }
        
        .status-overdue {
          background: #fee2e2;
          color: #991b1b;
        }
        
        .status-draft {
          background: #f1f5f9;
          color: #475569;
        }
        
        @media print {
          body {
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <!-- Header -->
        <div class="header">
          <div class="logo-section">
            <div class="business-name">${profile.business_name}</div>
            <div class="business-info">
              ${profile.email ? `${profile.email}<br>` : ''}
              ${profile.phone ? `${profile.phone}<br>` : ''}
              ${profile.address ? `${profile.address}<br>` : ''}
              ${profile.tax_id ? `Tax ID: ${profile.tax_id}` : ''}
            </div>
          </div>
          
          <div class="doc-info">
            <div class="doc-title">${title}</div>
            <div class="doc-number">${document.doc_number}</div>
            <div class="doc-dates">
              <strong>Issue Date:</strong> ${format(new Date(document.issue_date), 'MMM dd, yyyy')}<br>
              ${document.due_date ? `<strong>Due Date:</strong> ${format(new Date(document.due_date), 'MMM dd, yyyy')}<br>` : ''}
              <span class="status-badge status-${document.status}">${document.status}</span>
            </div>
          </div>
        </div>
        
        <!-- Customer Info -->
        <div class="section">
          <div class="section-title">Bill To</div>
          <div class="customer-info">
            <div class="customer-name">${document.customer_name}</div>
            <div class="customer-details">
              ${document.customer_email ? `${document.customer_email}<br>` : ''}
              ${document.customer_phone ? `${document.customer_phone}` : ''}
            </div>
          </div>
        </div>
        
        <!-- Items Table -->
        <div class="section">
          <table class="items-table">
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align: center;">Quantity</th>
                <th style="text-align: right;">Unit Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${document.line_items?.map(item => `
                <tr>
                  <td>
                    <div class="item-name">${item.item_name}</div>
                    ${item.item_sku ? `<div class="item-sku">SKU: ${item.item_sku}</div>` : ''}
                  </td>
                  <td style="text-align: center;">${item.quantity}</td>
                  <td style="text-align: right;">${profile.currency} ${item.unit_price.toFixed(2)}</td>
                  <td style="text-align: right;">${profile.currency} ${item.total.toFixed(2)}</td>
                </tr>
              `).join('') || ''}
            </tbody>
          </table>
          
          <!-- Totals -->
          <div class="totals">
            <div class="total-row">
              <span class="total-label">Subtotal:</span>
              <span class="total-value">${profile.currency} ${document.subtotal.toFixed(2)}</span>
            </div>
            
            ${document.discount_value > 0 ? `
              <div class="total-row discount-row">
                <span class="total-label">Discount ${document.discount_type === 'percent' ? `(${document.discount_value}%)` : ''}:</span>
                <span class="total-value">-${profile.currency} ${calculateDiscount(document).toFixed(2)}</span>
              </div>
            ` : ''}
            
            <div class="total-row">
              <span class="total-label">Tax (${document.tax_rate}%):</span>
              <span class="total-value">${profile.currency} ${document.tax_amount.toFixed(2)}</span>
            </div>
            
            ${document.shipping > 0 ? `
              <div class="total-row">
                <span class="total-label">Shipping:</span>
                <span class="total-value">${profile.currency} ${document.shipping.toFixed(2)}</span>
              </div>
            ` : ''}
            
            <div class="total-row grand-total">
              <span class="total-label">Total:</span>
              <span class="total-value">${profile.currency} ${document.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
        
        <!-- Notes -->
        ${document.notes ? `
          <div class="section">
            <div class="notes">
              <div class="notes-title">Notes</div>
              <div class="notes-content">${document.notes}</div>
            </div>
          </div>
        ` : ''}
        
        <!-- Footer -->
        <div class="footer">
          <p>Thank you for your business!</p>
          <p>Generated by Invoice Pro • ${format(new Date(), 'MMM dd, yyyy')}</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function calculateDiscount(document: Document): number {
  if (document.discount_type === 'fixed') {
    return document.discount_value;
  } else {
    return (document.subtotal * document.discount_value) / 100;
  }
}

// import { format } from "date-fns";
// import * as FileSystem from "expo-file-system";
// import * as Print from "expo-print";
// import * as Sharing from "expo-sharing";
// import { Document, Profile } from "../types";

// export async function generatePDF(
//   document: Document,
//   profile: Profile
// ): Promise<string> {
//   const html = generateInvoiceHTML(document, profile);

//   const { uri } = await Print.printToFileAsync({
//     html,
//     base64: false,
//   });

//   return uri;
// }

// export async function sharePDF(uri: string, documentNumber: string) {
//   const canShare = await Sharing.isAvailableAsync();

//   if (canShare) {
//     await Sharing.shareAsync(uri, {
//       mimeType: "application/pdf",
//       dialogTitle: `Share ${documentNumber}`,
//       UTI: "com.adobe.pdf",
//     });
//   } else {
//     throw new Error("Sharing is not available on this device");
//   }
// }

// export async function savePDFToSupabase(
//   uri: string,
//   documentId: string,
//   supabase: any
// ): Promise<string> {
//   const fileName = `${documentId}.pdf`;
//   const filePath = `invoices/${fileName}`;

//   // Read file as base64
//   const base64 = await FileSystem.readAsStringAsync(uri, {
//     encoding: "base64",
//   });

//   // Convert to blob
//   const bytes = decode(base64);

//   const { data, error } = await supabase.storage
//     .from("invoices")
//     .upload(filePath, bytes, {
//       contentType: "application/pdf",
//       upsert: true,
//     });

//   if (error) throw error;

//   // Get signed URL with 1 year expiration (more reliable than public URLs)
//   const { data: signedData, error: signedError } = await supabase.storage
//     .from("invoices")
//     .createSignedUrl(filePath, 365 * 24 * 60 * 60); // 1 year in seconds

//   if (signedError) throw signedError;

//   return signedData.signedUrl;
// }

// function decode(base64: string): Uint8Array {
//   const binaryString = atob(base64);
//   const bytes = new Uint8Array(binaryString.length);
//   for (let i = 0; i < binaryString.length; i++) {
//     bytes[i] = binaryString.charCodeAt(i);
//   }
//   return bytes;
// }

// function generateInvoiceHTML(document: Document, profile: Profile): string {
//   const isInvoice = document.type === "invoice";
//   const title = isInvoice ? "INVOICE" : "RECEIPT";

//   return `
//     <!DOCTYPE html>
//     <html>
//     <head>
//       <meta charset="utf-8">
//       <meta name="viewport" content="width=device-width, initial-scale=1.0">
//       <title>${document.doc_number}</title>
//       <style>
//         * {
//           margin: 0;
//           padding: 0;
//           box-sizing: border-box;
//         }
        
//         body {
//           font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
//           color: #1e293b;
//           padding: 40px;
//           background: #ffffff;
//         }
        
//         .container {
//           max-width: 800px;
//           margin: 0 auto;
//         }
        
//         .header {
//           display: flex;
//           justify-content: space-between;
//           align-items: flex-start;
//           margin-bottom: 40px;
//           padding-bottom: 20px;
//           border-bottom: 3px solid #6366f1;
//         }
        
//         .logo-section {
//           flex: 1;
//         }
        
//         .logo {
//           width: 80px;
//           height: 80px;
//           margin-bottom: 12px;
//         }
        
//         .business-name {
//           font-size: 24px;
//           font-weight: 700;
//           color: #0f172a;
//           margin-bottom: 8px;
//         }
        
//         .business-info {
//           font-size: 13px;
//           color: #64748b;
//           line-height: 1.6;
//         }
        
//         .doc-info {
//           text-align: right;
//         }
        
//         .doc-title {
//           font-size: 32px;
//           font-weight: 700;
//           color: #6366f1;
//           margin-bottom: 12px;
//         }
        
//         .doc-number {
//           font-size: 16px;
//           color: #0f172a;
//           font-weight: 600;
//           margin-bottom: 8px;
//         }
        
//         .doc-dates {
//           font-size: 13px;
//           color: #64748b;
//           line-height: 1.8;
//         }
        
//         .section {
//           margin-bottom: 32px;
//         }
        
//         .section-title {
//           font-size: 12px;
//           text-transform: uppercase;
//           letter-spacing: 0.5px;
//           color: #6366f1;
//           font-weight: 600;
//           margin-bottom: 8px;
//         }
        
//         .customer-info {
//           background: #f8fafc;
//           padding: 20px;
//           border-radius: 8px;
//         }
        
//         .customer-name {
//           font-size: 18px;
//           font-weight: 600;
//           color: #0f172a;
//           margin-bottom: 8px;
//         }
        
//         .customer-details {
//           font-size: 14px;
//           color: #64748b;
//           line-height: 1.6;
//         }
        
//         .items-table {
//           width: 100%;
//           border-collapse: collapse;
//           margin-bottom: 24px;
//         }
        
//         .items-table thead {
//           background: #f1f5f9;
//         }
        
//         .items-table th {
//           padding: 12px;
//           text-align: left;
//           font-size: 12px;
//           text-transform: uppercase;
//           letter-spacing: 0.5px;
//           color: #475569;
//           font-weight: 600;
//         }
        
//         .items-table th:last-child,
//         .items-table td:last-child {
//           text-align: right;
//         }
        
//         .items-table td {
//           padding: 16px 12px;
//           border-bottom: 1px solid #e2e8f0;
//           font-size: 14px;
//           color: #1e293b;
//         }
        
//         .item-name {
//           font-weight: 600;
//           margin-bottom: 4px;
//         }
        
//         .item-sku {
//           font-size: 12px;
//           color: #94a3b8;
//         }
        
//         .totals {
//           margin-left: auto;
//           width: 300px;
//         }
        
//         .total-row {
//           display: flex;
//           justify-content: space-between;
//           padding: 8px 0;
//           font-size: 14px;
//         }
        
//         .total-label {
//           color: #64748b;
//         }
        
//         .total-value {
//           font-weight: 600;
//           color: #1e293b;
//         }
        
//         .discount-row .total-value {
//           color: #ef4444;
//         }
        
//         .grand-total {
//           padding: 16px 0;
//           border-top: 2px solid #e2e8f0;
//           margin-top: 8px;
//         }
        
//         .grand-total .total-label {
//           font-size: 16px;
//           font-weight: 700;
//           color: #0f172a;
//         }
        
//         .grand-total .total-value {
//           font-size: 20px;
//           font-weight: 700;
//           color: #6366f1;
//         }
        
//         .notes {
//           background: #f8fafc;
//           padding: 20px;
//           border-radius: 8px;
//           border-left: 4px solid #6366f1;
//         }
        
//         .notes-title {
//           font-size: 14px;
//           font-weight: 600;
//           color: #0f172a;
//           margin-bottom: 8px;
//         }
        
//         .notes-content {
//           font-size: 13px;
//           color: #64748b;
//           line-height: 1.6;
//         }
        
//         .footer {
//           margin-top: 60px;
//           padding-top: 20px;
//           border-top: 1px solid #e2e8f0;
//           text-align: center;
//           font-size: 12px;
//           color: #94a3b8;
//         }
        
//         .status-badge {
//           display: inline-block;
//           padding: 4px 12px;
//           border-radius: 12px;
//           font-size: 11px;
//           font-weight: 600;
//           text-transform: uppercase;
//           letter-spacing: 0.5px;
//         }
        
//         .status-paid {
//           background: #dcfce7;
//           color: #166534;
//         }
        
//         .status-sent {
//           background: #dbeafe;
//           color: #1e40af;
//         }
        
//         .status-overdue {
//           background: #fee2e2;
//           color: #991b1b;
//         }
        
//         .status-draft {
//           background: #f1f5f9;
//           color: #475569;
//         }
        
//         @media print {
//           body {
//             padding: 0;
//           }
//         }
//       </style>
//     </head>
//     <body>
//       <div class="container">
//         <!-- Header -->
//         <div class="header">
//           <div class="logo-section">
//             ${
//               profile.logo_url
//                 ? `<img src="${profile.logo_url}" class="logo" alt="Logo">`
//                 : ""
//             }
//             <div class="business-name">${profile.business_name}</div>
//             <div class="business-info">
//               ${profile.email ? `${profile.email}<br>` : ""}
//               ${profile.phone ? `${profile.phone}<br>` : ""}
//               ${profile.address ? `${profile.address}<br>` : ""}
//               ${profile.tax_id ? `Tax ID: ${profile.tax_id}` : ""}
//             </div>
//           </div>
          
//           <div class="doc-info">
//             <div class="doc-title">${title}</div>
//             <div class="doc-number">${document.doc_number}</div>
//             <div class="doc-dates">
//               <strong>Issue Date:</strong> ${format(
//                 new Date(document.issue_date),
//                 "MMM dd, yyyy"
//               )}<br>
//               ${
//                 document.due_date
//                   ? `<strong>Due Date:</strong> ${format(
//                       new Date(document.due_date),
//                       "MMM dd, yyyy"
//                     )}<br>`
//                   : ""
//               }
//               <span class="status-badge status-${document.status}">${
//     document.status
//   }</span>
//             </div>
//           </div>
//         </div>
        
//         <!-- Customer Info -->
//         <div class="section">
//           <div class="section-title">Bill To</div>
//           <div class="customer-info">
//             <div class="customer-name">${document.customer_name}</div>
//             <div class="customer-details">
//               ${document.customer_email ? `${document.customer_email}<br>` : ""}
//               ${document.customer_phone ? `${document.customer_phone}` : ""}
//             </div>
//           </div>
//         </div>
        
//         <!-- Items Table -->
//         <div class="section">
//           <table class="items-table">
//             <thead>
//               <tr>
//                 <th>Item</th>
//                 <th style="text-align: center;">Quantity</th>
//                 <th style="text-align: right;">Unit Price</th>
//                 <th style="text-align: right;">Total</th>
//               </tr>
//             </thead>
//             <tbody>
//               ${
//                 document.line_items
//                   ?.map(
//                     (item) => `
//                 <tr>
//                   <td>
//                     <div class="item-name">${item.item_name}</div>
//                     ${
//                       item.item_sku
//                         ? `<div class="item-sku">SKU: ${item.item_sku}</div>`
//                         : ""
//                     }
//                   </td>
//                   <td style="text-align: center;">${item.quantity}</td>
//                   <td style="text-align: right;">${
//                     profile.currency
//                   } ${item.unit_price.toFixed(2)}</td>
//                   <td style="text-align: right;">${
//                     profile.currency
//                   } ${item.total.toFixed(2)}</td>
//                 </tr>
//               `
//                   )
//                   .join("") || ""
//               }
//             </tbody>
//           </table>
          
//           <!-- Totals -->
//           <div class="totals">
//             <div class="total-row">
//               <span class="total-label">Subtotal:</span>
//               <span class="total-value">${
//                 profile.currency
//               } ${document.subtotal.toFixed(2)}</span>
//             </div>
            
//             ${
//               document.discount_value > 0
//                 ? `
//               <div class="total-row discount-row">
//                 <span class="total-label">Discount ${
//                   document.discount_type === "percent"
//                     ? `(${document.discount_value}%)`
//                     : ""
//                 }:</span>
//                 <span class="total-value">-${
//                   profile.currency
//                 } ${calculateDiscount(document).toFixed(2)}</span>
//               </div>
//             `
//                 : ""
//             }
            
//             <div class="total-row">
//               <span class="total-label">Tax (${document.tax_rate}%):</span>
//               <span class="total-value">${
//                 profile.currency
//               } ${document.tax_amount.toFixed(2)}</span>
//             </div>
            
//             ${
//               document.shipping > 0
//                 ? `
//               <div class="total-row">
//                 <span class="total-label">Shipping:</span>
//                 <span class="total-value">${
//                   profile.currency
//                 } ${document.shipping.toFixed(2)}</span>
//               </div>
//             `
//                 : ""
//             }
            
//             <div class="total-row grand-total">
//               <span class="total-label">Total:</span>
//               <span class="total-value">${
//                 profile.currency
//               } ${document.total.toFixed(2)}</span>
//             </div>
//           </div>
//         </div>
        
//         <!-- Notes -->
//         ${
//           document.notes
//             ? `
//           <div class="section">
//             <div class="notes">
//               <div class="notes-title">Notes</div>
//               <div class="notes-content">${document.notes}</div>
//             </div>
//           </div>
//         `
//             : ""
//         }
        
//         <!-- Footer -->
//         <div class="footer">
//           <p>Thank you for your business!</p>
//           <p>Generated by Invoice Pro • ${format(
//             new Date(),
//             "MMM dd, yyyy"
//           )}</p>
//         </div>
//       </div>
//     </body>
//     </html>
//   `;
// }

// function calculateDiscount(document: Document): number {
//   if (document.discount_type === "fixed") {
//     return document.discount_value;
//   } else {
//     return (document.subtotal * document.discount_value) / 100;
//   }
// }
