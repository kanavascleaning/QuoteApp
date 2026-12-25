import { FileText, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AppShell } from '@/components/app-shell';
import { loadQuotes, type SavedQuote } from '@/lib/quotes';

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

export default function HomePage() {
  const [location] = useLocation();
  const [quotes, setQuotes] = useState<SavedQuote[]>([]);

  useEffect(() => {
    setQuotes(loadQuotes());
  }, [location]);

  return (
    <AppShell>
      <div className="page-wrap">
        <section aria-labelledby="home-title">
          <h1 className="page-heading" id="home-title">
            Quotes
          </h1>
          <p className="page-intro">Saved on this device. Works without a signal.</p>
        </section>

        <Link href="/quote" className="save-button home-new-quote" data-testid="link-home-new-quote">
          <Plus size={18} aria-hidden="true" />
          New quote
        </Link>

        <div className="list-heading">
          <p className="list-label">Saved quotes</p>
          {quotes.length > 0 && (
            <span className="saved-count" data-testid="text-saved-quote-count">
              {quotes.length}
            </span>
          )}
        </div>

        {quotes.length === 0 ? (
          <div className="saved-empty" data-testid="empty-saved-quotes">
            <FileText className="saved-empty-doc" size={20} aria-hidden="true" />
            <div>
              <p className="saved-empty-title">No saved quotes yet</p>
              <p className="saved-empty-copy">Your finished quotes will appear here.</p>
            </div>
          </div>
        ) : (
          <div className="saved-quotes-list" aria-label="Saved quotes">
            {quotes.map((quote) => (
              <Link
                href={`/quote/${quote.id}`}
                className="saved-quote-card"
                key={quote.id}
                data-testid={`link-saved-quote-${quote.id}`}
              >
                <span className="saved-quote-copy">
                  <strong className="saved-quote-address" data-testid={`text-saved-quote-address-${quote.id}`}>
                    {quote.address || 'No address'}
                  </strong>
                  <span className="saved-quote-meta">
                    <span>{formatDate(quote.createdAt)}</span>
                    {quote.priceListName && <span className="tag">{quote.priceListName}</span>}
                  </span>
                </span>
                <strong className="saved-quote-total" data-testid={`text-saved-quote-total-${quote.id}`}>
                  {pounds(quote.total)}
                </strong>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
