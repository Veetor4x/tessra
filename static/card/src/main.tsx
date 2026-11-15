import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { invoke } from '@forge/bridge';

// MUST 3: the Tessra card. Skeleton: proves the resolver round-trip works.
function App() {
  const [issueKey, setIssueKey] = useState<string | null>(null);

  useEffect(() => {
    (invoke('ping') as Promise<{ issueKey: string | null }>).then((r) => setIssueKey(r.issueKey));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 8 }}>
      <strong>Tessra</strong>
      <p>Nothing suspicious today. All halves accounted for.</p>
      <small>{issueKey ? `Watching ${issueKey}` : 'Loading…'}</small>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
