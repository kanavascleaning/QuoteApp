import { QUOTE_ITEMS } from '@/lib/quote-items';
import type { PriceKey, PriceList, PriceSettings } from '@/lib/prices';

export type SavedQuoteLineItem = {
  key: PriceKey;
  label: string;
  quantity: number;
  unitPrice: number | null;
  subtotal: number;
};

export const LEGACY_SNAPSHOT_ID = 'saved-quote-snapshot';

export type SavedQuote = {
  id: string;
  address: string;
  priceListId?: string;
  priceListName?: string;
  createdAt: string;
  updatedAt?: string;
  total: number;
  lineItems: SavedQuoteLineItem[];
};

export type SaveQuoteInput = {
  id?: string;
  address: string;
  priceListId?: string;
  priceListName?: string;
  total: number;
  lineItems: SavedQuoteLineItem[];
};

export function createUnavailableQuotePriceList(
  quote: SavedQuote,
  priceLists: PriceList[],
  selectedPriceListId: string,
): PriceList | undefined {
  if (priceLists.some((list) => list.id === selectedPriceListId)) return undefined;

  const prices = quote.lineItems.reduce((next, line) => {
    next[line.key] = line.unitPrice ?? 0;
    return next;
  }, {} as PriceSettings);

  return {
    id: selectedPriceListId || LEGACY_SNAPSHOT_ID,
    name: quote.priceListName
      ? `${quote.priceListName} — no longer available`
      : 'Saved prices from older quote — no longer available',
    prices,
  };
}

export function buildQuoteLineItems(
  priceList: PriceList,
  quantities: Partial<Record<PriceKey, number>>,
): SavedQuoteLineItem[] {
  return QUOTE_ITEMS.map((item) => {
    const rawPrice = priceList.prices[item.key];
    const unitPrice =
      typeof rawPrice === 'number' && Number.isFinite(rawPrice) && rawPrice > 0
        ? rawPrice
        : null;
    const quantity = quantities[item.key] ?? 0;

    return {
      key: item.key,
      label: item.label,
      quantity,
      unitPrice,
      subtotal: unitPrice === null ? 0 : quantity * unitPrice,
    };
  });
}

export type BusinessContactDetails = {
  businessName: string;
  phone: string;
  email: string;
  website: string;
  other: string;
};

export const SAVED_QUOTES_STORAGE_KEY = 'window-cleaning-quotes.saved';
export const BUSINESS_CONTACT_STORAGE_KEY = 'window-cleaning-quotes.business-contact';

export const EMPTY_BUSINESS_CONTACT_DETAILS: BusinessContactDetails = {
  businessName: '',
  phone: '',
  email: '',
  website: '',
  other: '',
};

function normaliseBusinessContactDetails(value: unknown): BusinessContactDetails {
  if (!value || typeof value !== 'object') return { ...EMPTY_BUSINESS_CONTACT_DETAILS };
  const details = value as Partial<Record<keyof BusinessContactDetails, unknown>>;

  return Object.keys(EMPTY_BUSINESS_CONTACT_DETAILS).reduce((result, key) => {
    const field = key as keyof BusinessContactDetails;
    result[field] = typeof details[field] === 'string' ? details[field] as string : '';
    return result;
  }, { ...EMPTY_BUSINESS_CONTACT_DETAILS });
}

export function loadBusinessContactDetails(): BusinessContactDetails {
  if (typeof window === 'undefined') return { ...EMPTY_BUSINESS_CONTACT_DETAILS };

  try {
    const stored = window.localStorage.getItem(BUSINESS_CONTACT_STORAGE_KEY);
    if (!stored) return { ...EMPTY_BUSINESS_CONTACT_DETAILS };
    return normaliseBusinessContactDetails(JSON.parse(stored));
  } catch {
    return { ...EMPTY_BUSINESS_CONTACT_DETAILS };
  }
}

export function saveBusinessContactDetails(
  details: BusinessContactDetails,
): BusinessContactDetails {
  const saved = normaliseBusinessContactDetails(details);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(BUSINESS_CONTACT_STORAGE_KEY, JSON.stringify(saved));
  }
  return saved;
}

function formatCurrency(value: number): string {
  return `£${value.toFixed(2)}`;
}

function formatQuoteDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export const DEFAULT_BRAND_NAME = 'CleanerPane Quoting';

/** Heading for customer-facing output: the user's business name, else the app name. */
export function quoteHeading(details: BusinessContactDetails): string {
  return details.businessName.trim() || DEFAULT_BRAND_NAME;
}

function quotePriceListName(quote: SavedQuote): string {
  return quote.priceListName?.trim() || 'Saved prices from older quote';
}

function contactDetailsLines(details: BusinessContactDetails): string[] {
  const fields: [string, string][] = [
    ['Business', details.businessName],
    ['Phone', details.phone],
    ['Email', details.email],
    ['Website', details.website],
    ['Other', details.other],
  ];
  const filledFields = fields
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `${label}: ${value.trim()}`);

  return filledFields.length > 0 ? ['CONTACT DETAILS', ...filledFields] : [];
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

export function formatQuoteSummary(
  quote: SavedQuote,
  contactDetails: BusinessContactDetails = loadBusinessContactDetails(),
): string {
  const lineRows = quote.lineItems.map((line) => [
    line.label,
    `${line.quantity} ${line.quantity === 1 ? 'unit' : 'units'}`,
    line.unitPrice === null ? 'Not priced' : `${formatCurrency(line.unitPrice)} each`,
    formatCurrency(line.subtotal),
  ].join(' | '));
  const contactLines = contactDetailsLines(contactDetails);

  return [
    quoteHeading(contactDetails),
    'WINDOW CLEANING QUOTE',
    ...(contactLines.length > 0 ? ['', ...contactLines] : []),
    '',
    `Address: ${quote.address.trim() || 'No address'}`,
    `Price list: ${quotePriceListName(quote)}`,
    `Quote date: ${formatQuoteDate(quote.createdAt)}`,
    '',
    'ITEM | QUANTITY | RATE | LINE TOTAL',
    ...lineRows,
    '',
    `QUOTED TOTAL: ${formatCurrency(quote.total)}`,
  ].join('\n');
}

export type QuotePrintOptions = {
  /** @font-face rules that embed IBM Plex. Without them the quote prints in the system sans-serif. */
  fontFaceCss?: string;
};

export function buildQuotePrintHtml(
  quote: SavedQuote,
  contactDetails: BusinessContactDetails = loadBusinessContactDetails(),
  options: QuotePrintOptions = {},
): string {
  const address = quote.address.trim() || 'No address';
  const contactLines = contactDetailsLines(contactDetails);
  const lineRows = quote.lineItems.map((line) => `
    <tr>
      <td>${escapeHtml(line.label)}</td>
      <td>${line.quantity}</td>
      <td>${line.unitPrice === null ? 'Not priced' : `${formatCurrency(line.unitPrice)} each`}</td>
      <td>${formatCurrency(line.subtotal)}</td>
    </tr>`).join('');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Window cleaning quote — ${escapeHtml(address)}</title>
    <style>
      ${options.fontFaceCss ?? ''}
      @page { size: A4; margin: 16mm; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        color: #0f1b26;
        font-family: 'IBM Plex Sans', Arial, Helvetica, sans-serif;
        font-size: 10.5pt;
        font-weight: 400;
        line-height: 1.5;
      }
      main { max-width: 760px; margin: 0 auto; }
      .bar {
        padding: 12px 16px;
        background: #0f1b26;
        color: #eaf0f5;
        font-size: 15pt;
        font-weight: 500;
        line-height: 1.25;
        overflow-wrap: anywhere;
      }
      h1 {
        margin: 24px 0 16px;
        color: #0a141c;
        font-size: 20pt;
        font-weight: 500;
        line-height: 1.2;
      }
      .details {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px 24px;
        margin-bottom: 24px;
        padding: 14px 16px;
        border: 1px solid #c3cdd6;
      }
      .detail-label {
        margin: 0 0 2px;
        color: #4a5967;
        font-size: 9pt;
        font-weight: 500;
      }
      .detail-value { margin: 0; font-weight: 500; white-space: pre-line; overflow-wrap: anywhere; }
      table { width: 100%; border-collapse: collapse; }
      th, td { padding: 10px 8px; border-bottom: 1px solid #c3cdd6; text-align: left; vertical-align: top; }
      th {
        padding-top: 8px;
        padding-bottom: 8px;
        border-bottom: 1.5px solid #0f1b26;
        color: #4a5967;
        font-size: 9pt;
        font-weight: 500;
      }
      th:not(:first-child), td:not(:first-child) {
        text-align: right;
        white-space: nowrap;
        font-family: 'IBM Plex Mono', 'Courier New', Courier, monospace;
        font-variant-numeric: tabular-nums;
        font-weight: 500;
      }
      th:not(:first-child) { font-family: 'IBM Plex Sans', Arial, Helvetica, sans-serif; }
      tr { break-inside: avoid; }
      .total {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 16px;
        margin-top: 20px;
        padding: 14px 8px 0;
        border-top: 3px solid #1f6fc4;
        color: #0a141c;
        font-size: 15pt;
        font-weight: 500;
        break-inside: avoid;
      }
      .total span:last-child {
        font-family: 'IBM Plex Mono', 'Courier New', Courier, monospace;
        font-variant-numeric: tabular-nums;
      }
      .note { margin: 16px 0 0; color: #4a5967; font-size: 9pt; }
      @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
    </style>
  </head>
  <body>
    <main>
      <div class="bar">${escapeHtml(quoteHeading(contactDetails))}</div>
      <h1>Window cleaning quote</h1>
      <section class="details" aria-label="Quote details">
        <div><p class="detail-label">Address</p><p class="detail-value">${escapeHtml(address)}</p></div>
        <div><p class="detail-label">Price list</p><p class="detail-value">${escapeHtml(quotePriceListName(quote))}</p></div>
        <div><p class="detail-label">Quote date</p><p class="detail-value">${escapeHtml(formatQuoteDate(quote.createdAt))}</p></div>
        ${contactLines.length > 0 ? `<div><p class="detail-label">Business contact</p><p class="detail-value">${contactLines.slice(1).map(escapeHtml).join('\n')}</p></div>` : ''}
      </section>
      <table>
        <thead>
          <tr><th>Item</th><th>Quantity</th><th>Rate</th><th>Line total</th></tr>
        </thead>
        <tbody>${lineRows}
        </tbody>
      </table>
      <div class="total"><span>Quoted total</span><span>${formatCurrency(quote.total)}</span></div>
      <p class="note">Rates and totals shown are from the saved quote snapshot.</p>
    </main>
  </body>
</html>`;
}

function isPriceKey(value: unknown): value is PriceKey {
  return QUOTE_ITEMS.some((item) => item.key === value);
}

function isValidLineItem(value: unknown): value is SavedQuoteLineItem {
  if (!value || typeof value !== 'object') return false;
  const line = value as Partial<SavedQuoteLineItem>;
  return (
    isPriceKey(line.key) &&
    typeof line.label === 'string' &&
    typeof line.quantity === 'number' &&
    Number.isFinite(line.quantity) &&
    Number.isInteger(line.quantity) &&
    line.quantity >= 0 &&
    (line.unitPrice === null ||
      (typeof line.unitPrice === 'number' &&
        Number.isFinite(line.unitPrice) &&
        line.unitPrice >= 0)) &&
    typeof line.subtotal === 'number' &&
    Number.isFinite(line.subtotal) &&
    line.subtotal >= 0
  );
}

export function isValidSavedQuote(value: unknown): value is SavedQuote {
  if (!value || typeof value !== 'object') return false;
  const quote = value as Partial<SavedQuote>;
  const lineItems = quote.lineItems;
  return (
    typeof quote.id === 'string' &&
    quote.id.length > 0 &&
    typeof quote.address === 'string' &&
    (quote.priceListId === undefined || typeof quote.priceListId === 'string') &&
    (quote.priceListName === undefined || typeof quote.priceListName === 'string') &&
    typeof quote.createdAt === 'string' &&
    !Number.isNaN(Date.parse(quote.createdAt)) &&
    (quote.updatedAt === undefined ||
      (typeof quote.updatedAt === 'string' && !Number.isNaN(Date.parse(quote.updatedAt)))) &&
    typeof quote.total === 'number' &&
    Number.isFinite(quote.total) &&
    quote.total >= 0 &&
    Array.isArray(lineItems) &&
    lineItems.length === QUOTE_ITEMS.length &&
    lineItems.every(isValidLineItem) &&
    new Set(lineItems.map((line) => line.key)).size === QUOTE_ITEMS.length
  );
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `quote-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function loadQuotes(): SavedQuote[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = window.localStorage.getItem(SAVED_QUOTES_STORAGE_KEY);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidSavedQuote)
      .sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt));
  } catch {
    return [];
  }
}

export function getQuote(id: string): SavedQuote | undefined {
  return loadQuotes().find((quote) => quote.id === id);
}

export function saveQuote(input: SaveQuoteInput): SavedQuote {
  const quotes = loadQuotes();
  const existingIndex = input.id
    ? quotes.findIndex((quote) => quote.id === input.id)
    : -1;
  const now = new Date().toISOString();
  const saved: SavedQuote = {
    id: existingIndex >= 0 && input.id ? input.id : createId(),
    address: input.address.trim(),
    priceListId: input.priceListId,
    priceListName: input.priceListName?.trim() || undefined,
    createdAt: existingIndex >= 0 ? quotes[existingIndex].createdAt : now,
    updatedAt: existingIndex >= 0 ? now : undefined,
    total: input.total,
    lineItems: input.lineItems.map((line) => ({ ...line })),
  };

  if (existingIndex >= 0) {
    quotes[existingIndex] = saved;
  } else {
    quotes.push(saved);
  }

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SAVED_QUOTES_STORAGE_KEY, JSON.stringify(quotes));
  }
  return saved;
}

export function deleteQuote(id: string): boolean {
  const quotes = loadQuotes();
  const nextQuotes = quotes.filter((quote) => quote.id !== id);
  if (nextQuotes.length === quotes.length) return false;
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SAVED_QUOTES_STORAGE_KEY, JSON.stringify(nextQuotes));
  }
  return true;
}