import { FileText, Settings } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import type { ReactNode } from 'react';
import logoUrl from '@/assets/logo.svg';

export function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="app-shell">
      <AppHeader />
      <main>{children}</main>
      <nav className="bottom-nav" aria-label="Primary navigation">
        <Link
          href="/"
          className={`nav-link ${location === '/' ? 'active' : ''}`}
          aria-current={location === '/' ? 'page' : undefined}
          data-testid="link-home"
        >
          <FileText size={20} strokeWidth={2} aria-hidden="true" />
          <span>Quotes</span>
        </Link>
        <Link
          href="/settings"
          className={`nav-link ${location === '/settings' ? 'active' : ''}`}
          aria-current={location === '/settings' ? 'page' : undefined}
          data-testid="link-settings"
        >
          <Settings size={20} strokeWidth={2} aria-hidden="true" />
          <span>Settings</span>
        </Link>
      </nav>
    </div>
  );
}

function AppHeader() {
  return (
    <header className="app-header">
      <Link href="/" className="brand-lockup" data-testid="link-brand-home" aria-label="CleanerPane Quoting home">
        <img
          className="brand-logo"
          src={logoUrl}
          width={30}
          height={30}
          alt=""
        />
        <span className="brand-name">CleanerPane</span>
        <span className="brand-divider" aria-hidden="true" />
        <span className="brand-kicker">Quoting</span>
      </Link>
      <span className="header-status" data-testid="status-ready">
        <span className="status-dot" aria-hidden="true" />
        Ready
      </span>
    </header>
  );
}
