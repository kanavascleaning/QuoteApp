import { AlertCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="error-screen">
      <div className="error-card">
        <h1>
          <AlertCircle size={24} aria-hidden="true" />
          404 Page Not Found
        </h1>
        <p>Did you forget to add the page to the router?</p>
      </div>
    </div>
  );
}
