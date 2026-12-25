import { ArrowLeft, CircleAlert, Copy, Edit3, Printer, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { AppShell } from '@/components/app-shell';
import { loadPriceLists, type PriceList } from '@/lib/prices';
import { QUOTE_ITEMS } from '@/lib/quote-items';
import { buildQuotePrintHtml, deleteQuote, formatQuoteSummary, getQuote, type SavedQuote } from '@/lib/quotes';

function pounds(value: number): string {
  return `£${value.toFixed(2)}`;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function copyUsingDocumentCommand(text: string): void {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.setAttribute('readonly', '');
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } finally {
    textArea.remove();
  }
  if (!copied) throw new Error('Clipboard copy was unavailable.');
}

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const [quote, setQuote] = useState<SavedQuote | undefined>(() => (id ? getQuote(id) : undefined));
  const [priceLists, setPriceLists] = useState<PriceList[] | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [exportMessage, setExportMessage] = useState('');

  useEffect(() => {
    setPriceLists(loadPriceLists());
  }, []);

  const lines = useMemo(
    () =>
      QUOTE_ITEMS.map((item) => quote?.lineItems.find((line) => line.key === item.key)).filter(
        (line): line is SavedQuote['lineItems'][number] => Boolean(line),
      ),
    [quote],
  );

  function confirmDelete() {
    if (!quote) return;
    deleteQuote(quote.id);
    setLocation('/');
  }

  async function copyQuoteSummary() {
    if (!quote) return;

    const summary = formatQuoteSummary(quote);
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(summary);
        } catch {
          copyUsingDocumentCommand(summary);
        }
      } else {
        copyUsingDocumentCommand(summary);
      }
      setExportMessage('Quote summary copied. You can paste it into a message.');
    } catch {
      setExportMessage('Could not copy the quote. Check clipboard permissions and try again.');
    }
  }

  async function printQuote() {
    if (!quote) return;

    try {
      // Open the window first so the click still counts as a user action for pop-up blockers.
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        setExportMessage('Allow pop-ups for this app to print or save the quote as a PDF.');
        return;
      }

      let fontFaceCss = '';
      try {
        fontFaceCss = (await import('@/lib/print-fonts')).PRINT_FONT_FACE_CSS;
      } catch {
        // Fall back to the system sans-serif if the fonts are unavailable.
      }

      printWindow.document.open();
      printWindow.document.write(buildQuotePrintHtml(quote, undefined, { fontFaceCss }));
      printWindow.document.close();
      try {
        await Promise.race([
          printWindow.document.fonts?.ready,
          new Promise((resolve) => window.setTimeout(resolve, 1500)),
        ]);
      } catch {
        // Printing can still go ahead with fallback fonts.
      }
      window.setTimeout(() => {
        if (printWindow.closed) return;
        try {
          printWindow.focus();
          printWindow.print();
          setExportMessage('In the print dialog, choose “Save as PDF” to download a copy.');
        } catch {
          setExportMessage('Could not open the print dialog. Try allowing pop-ups and printing again.');
        }
      }, 200);
    } catch {
      setExportMessage('Could not prepare the quote for printing. Please try again.');
    }
  }

  if (!quote) {
    return (
      <AppShell>
        <div className="page-wrap">
          <section className="empty-state" aria-labelledby="missing-quote-title">
            <h1 className="page-heading" id="missing-quote-title">Quote not found.</h1>
            <p className="page-intro">This saved quote may have been removed from this device.</p>
            <Link href="/" className="save-button empty-state-action" data-testid="link-missing-quote-home">
              <ArrowLeft size={17} aria-hidden="true" />
              Back to home
            </Link>
          </section>
        </div>
      </AppShell>
    );
  }

  const sourcePriceList = priceLists?.find((list) => list.id === quote.priceListId);
  const priceListName = quote.priceListName ?? 'Saved prices from older quote';
  const priceListStatus = quote.priceListId && !sourcePriceList ? ' — no longer available' : '';

  const savedLines = lines.filter((line) => line.quantity > 0);

  return (
    <AppShell>
      <div className="page-wrap quote-page">
        <Link href="/" className="quote-back-link" data-testid="link-review-back">
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Quotes</span>
        </Link>

        <section aria-labelledby="review-title">
          <h1 className="page-heading review-title" id="review-title" data-testid="text-review-address">
            {quote.address || 'Saved quote'}
          </h1>
          <p className="review-meta">
            <span data-testid="text-review-date">{formatDate(quote.createdAt)}</span>
            <span className="tag" data-testid="text-review-price-list">
              {priceListName}
              {priceListStatus}
            </span>
          </p>
          {search.includes('saved=') && (
            <p className="review-save-notice" role="status" data-testid="status-review-save">
              {search.includes('saved=updated') ? 'Quote updated and saved.' : 'Quote saved to this device.'}
            </p>
          )}
        </section>

        <p className="list-label items-label">Items</p>

        {savedLines.length === 0 ? (
          <div className="saved-empty review-no-items">
            <p className="saved-empty-copy">No items were counted on this quote.</p>
          </div>
        ) : (
          <div className="quote-items" aria-label="Saved quote line items">
            {savedLines.map((line) => {
              const isPriced = line.unitPrice !== null && line.unitPrice > 0;
              return (
                <article className="quote-item review-item" key={line.key} data-testid={`row-review-item-${line.key}`}>
                  <div className="quote-item-info">
                    <h2 className="quote-item-label">{line.label}</h2>
                    <p className="quote-item-hint mono">
                      {line.quantity} ×{' '}
                      <span data-testid={`text-review-unit-price-${line.key}`}>
                        {line.unitPrice === null ? '—' : pounds(line.unitPrice)}
                      </span>
                    </p>
                    {!isPriced && (
                      <p className="quote-unpriced" data-testid={`status-review-unpriced-${line.key}`}>
                        <CircleAlert size={14} aria-hidden="true" />
                        Not priced when saved
                      </p>
                    )}
                  </div>
                  <strong className="review-line-total mono" data-testid={`text-review-subtotal-${line.key}`}>
                    {pounds(line.subtotal)}
                  </strong>
                </article>
              );
            })}
          </div>
        )}

        <div className="quote-total-card" aria-label="Saved quote total">
          <span className="quote-total-label">Quoted total</span>
          <strong className="quote-total-value" data-testid="text-review-total">{pounds(quote.total)}</strong>
        </div>
        <p className="review-helper">Prices are locked to this quote, even if your price list changes later.</p>

        <div className="review-actions">
          <Link href={`/quote/${quote.id}/edit`} className="save-button" data-testid="link-edit-quote">
            <Edit3 size={18} aria-hidden="true" />
            Edit quote
          </Link>
          <div className="review-export-actions" role="group" aria-label="Share this quote">
            <button className="secondary-button" type="button" onClick={printQuote} data-testid="button-export-quote-pdf">
              <Printer size={18} aria-hidden="true" />
              Print / save PDF
            </button>
            <button className="secondary-button" type="button" onClick={copyQuoteSummary} data-testid="button-copy-quote-summary">
              <Copy size={18} aria-hidden="true" />
              Copy summary
            </button>
          </div>
          {exportMessage && <p className="review-export-notice" role="status">{exportMessage}</p>}
          {!isConfirmingDelete ? (
            <button className="danger-button" type="button" onClick={() => setIsConfirmingDelete(true)} data-testid="button-delete-quote">
              <Trash2 size={18} aria-hidden="true" />
              Delete quote
            </button>
          ) : (
            <div className="delete-confirmation" role="alert" data-testid="status-delete-confirmation">
              <p>Delete this saved quote? This cannot be undone.</p>
              <div className="delete-confirmation-actions">
                <button className="secondary-button" type="button" onClick={() => setIsConfirmingDelete(false)} data-testid="button-cancel-delete">
                  <X size={18} aria-hidden="true" />
                  Keep quote
                </button>
                <button className="danger-button danger-button-solid" type="button" onClick={confirmDelete} data-testid="button-confirm-delete">
                  <Trash2 size={18} aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
