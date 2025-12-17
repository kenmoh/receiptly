import { supabase } from "./supabase";

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

/**
 * Send email using Supabase Edge Functions
 * Requires a deployed edge function at /functions/v1/send-email
 */
export async function sendEmail(payload: EmailPayload): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke("send-email", {
      body: payload,
    });

    if (error) throw error;
    console.log("Email sent successfully:", data);
    return true;
  } catch (error) {
    console.error("Error sending email:", error);
    return false;
  }
}

/**
 * Generate invoice/receipt HTML for email
 */
export function generateInvoiceHTML(
  docNumber: string,
  customerName: string,
  total: number,
  currency: string,
  businessName: string,
  docType: "invoice" | "receipt"
): string {
  const documentTitle = docType === "invoice" ? "Invoice" : "Receipt";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 8px;
            margin-bottom: 30px;
          }
          .header h1 {
            margin: 0 0 10px 0;
            font-size: 28px;
          }
          .header p {
            margin: 5px 0;
            opacity: 0.9;
          }
          .section {
            margin-bottom: 30px;
            border: 1px solid #eee;
            border-radius: 8px;
            padding: 20px;
          }
          .section h2 {
            margin-top: 0;
            color: #667eea;
            font-size: 16px;
            text-transform: uppercase;
            letter-spacing: 1px;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            margin: 10px 0;
            padding: 10px 0;
            border-bottom: 1px solid #f0f0f0;
          }
          .detail-row:last-child {
            border-bottom: none;
          }
          .detail-label {
            font-weight: 500;
            color: #666;
          }
          .detail-value {
            text-align: right;
            color: #333;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            font-size: 18px;
            font-weight: bold;
            color: #667eea;
            padding-top: 10px;
            border-top: 2px solid #667eea;
          }
          .footer {
            text-align: center;
            color: #999;
            font-size: 12px;
            margin-top: 30px;
          }
          .button {
            display: inline-block;
            background: #667eea;
            color: white;
            padding: 12px 30px;
            border-radius: 4px;
            text-decoration: none;
            margin-top: 20px;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${documentTitle}</h1>
          <p><strong>${docNumber}</strong></p>
          <p>${businessName}</p>
        </div>

        <div class="section">
          <h2>To</h2>
          <p><strong>${customerName}</strong></p>
        </div>

        <div class="section">
          <h2>Summary</h2>
          <div class="detail-row">
            <span class="detail-label">${documentTitle} Number:</span>
            <span class="detail-value">${docNumber}</span>
          </div>
          <div class="total-row">
            <span>Total Due:</span>
            <span>${currency} ${total.toFixed(2)}</span>
          </div>
        </div>

        <div class="section">
          <p>Thank you for your business!</p>
          <p>If you have any questions about this ${documentTitle.toLowerCase()}, please don't hesitate to contact us.</p>
        </div>

        <div class="footer">
          <p>This is an automated email. Please do not reply directly to this message.</p>
          <p>&copy; ${new Date().getFullYear()} ${businessName}. All rights reserved.</p>
        </div>
      </body>
    </html>
  `;
}

/**
 * Send invoice/receipt email to customer
 */
export async function sendDocumentEmail(
  customerEmail: string,
  customerName: string,
  docNumber: string,
  total: number,
  currency: string,
  businessName: string,
  docType: "invoice" | "receipt"
): Promise<boolean> {
  if (!customerEmail) {
    console.log("No customer email provided, skipping email");
    return true;
  }

  const documentTitle = docType === "invoice" ? "Invoice" : "Receipt";

  try {
    const html = generateInvoiceHTML(
      docNumber,
      customerName,
      total,
      currency,
      businessName,
      docType
    );

    const success = await sendEmail({
      to: customerEmail,
      subject: `${documentTitle} ${docNumber} from ${businessName}`,
      html,
    });

    return success;
  } catch (error) {
    console.error("Error sending document email:", error);
    return false;
  }
}
