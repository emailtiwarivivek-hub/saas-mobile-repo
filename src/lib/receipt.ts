import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export type ReceiptLine = {
  label: string;
  qty?: number;
  amount: string;
};

export type ReceiptInput = {
  business: string;
  title: string;
  number: string | number;
  date: string;
  lines: ReceiptLine[];
  subtotal?: string;
  discount?: string;
  tax?: string;
  total: string;
  paidVia?: string;
  footer?: string;
};

function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildReceiptHtml({
  business,
  title,
  number,
  date,
  lines,
  subtotal,
  discount,
  tax,
  total,
  paidVia,
  footer,
}: ReceiptInput): string {
  const hasQty = lines.some((line) => line.qty !== undefined);
  const ref = typeof number === 'number' ? '#' + number : number;
  const meta = [ref, date].filter(Boolean).map(escapeHtml).join(' &middot; ');
  const rows = lines
    .map(
      (line) =>
        `<tr><td>${escapeHtml(line.label)}</td>` +
        (hasQty ? `<td class="num">${line.qty !== undefined ? escapeHtml(line.qty) : ''}</td>` : '') +
        `<td class="num">${escapeHtml(line.amount)}</td></tr>`,
    )
    .join('');

  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    `<title>${escapeHtml(ref ? `${title} ${ref}` : title)}</title>` +
    '<style>' +
    '@page{margin:18mm}' +
    'body{margin:0;padding:24px;background:#fff;color:#111;' +
    "font:14px/1.5 'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}" +
    '.wrap{max-width:560px;margin:0 auto}' +
    '.biz{font-size:13px;font-weight:600;color:#555;margin:0 0 4px}' +
    'h1{font-size:22px;line-height:1.25;font-weight:700;margin:0 0 6px;letter-spacing:-0.02em}' +
    '.meta{font-size:13px;color:#555;margin:0 0 20px}' +
    'table{width:100%;border-collapse:collapse;margin:0 0 16px}' +
    'th,td{padding:9px 0;border-bottom:1px solid #e5e7eb;text-align:left;vertical-align:top}' +
    'th{font-size:12px;font-weight:600;color:#555;text-transform:uppercase;letter-spacing:0.04em}' +
    '.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '.totals{margin-left:auto;width:100%;max-width:260px}' +
    '.totals td{border:0;padding:4px 0}' +
    '.totals .sum td{padding-top:10px;border-top:2px solid #111;font-size:16px;font-weight:700}' +
    '.paid{font-size:13px;color:#333;margin:12px 0 0;text-align:right}' +
    '.foot{font-size:12px;color:#555;margin:24px 0 0;padding-top:12px;border-top:1px solid #e5e7eb}' +
    '</style></head><body><div class="wrap">' +
    `<p class="biz">${escapeHtml(business)}</p>` +
    `<h1>${escapeHtml(title)}</h1>` +
    (meta ? `<p class="meta">${meta}</p>` : '') +
    `<table><thead><tr><th>Item</th>${hasQty ? '<th class="num">Qty</th>' : ''}<th class="num">Amount</th></tr></thead>` +
    `<tbody>${rows}</tbody></table>` +
    '<table class="totals"><tbody>' +
    (subtotal ? `<tr><td>Subtotal</td><td class="num">${escapeHtml(subtotal)}</td></tr>` : '') +
    (discount ? `<tr><td>Discount</td><td class="num">${escapeHtml(discount)}</td></tr>` : '') +
    (tax ? `<tr><td>Tax</td><td class="num">${escapeHtml(tax)}</td></tr>` : '') +
    `<tr class="sum"><td>Total</td><td class="num">${escapeHtml(total)}</td></tr>` +
    '</tbody></table>' +
    (paidVia ? `<p class="paid">Paid via ${escapeHtml(paidVia)}</p>` : '') +
    (footer ? `<p class="foot">${escapeHtml(footer)}</p>` : '') +
    '</div></body></html>'
  );
}

function printHtmlOnWeb(html: string): Promise<void> {
  if (typeof document === 'undefined' || !document.body) {
    return Promise.reject(new Error('Printing is not available in this browser.'));
  }
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.setAttribute('aria-hidden', 'true');

    let settled = false;
    const cleanup = () => {
      iframe.onload = null;
      iframe.onerror = null;
      iframe.remove();
    };
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error instanceof Error ? error : new Error('Could not print receipt.'));
    };

    iframe.onload = () => {
      if (settled) return;
      const win = iframe.contentWindow;
      if (!win) {
        fail(new Error('Could not print receipt.'));
        return;
      }
      try {
        win.focus();
        win.print();
      } catch (error) {
        fail(error);
        return;
      }
      settled = true;
      // Some browsers return from print() before the dialog closes: keep the frame a while.
      setTimeout(cleanup, 60000);
      resolve();
    };
    iframe.onerror = () => {
      fail(new Error('Could not load receipt for printing.'));
    };

    iframe.srcdoc = html;
    try {
      document.body.appendChild(iframe);
    } catch (error) {
      fail(error);
    }
  });
}

export async function shareReceipt(html: string, fileName: string): Promise<void> {
  if (Platform.OS === 'web') {
    await printHtmlOnWeb(html);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device.');
  }
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: fileName,
  });
}
