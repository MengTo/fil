import { startTransition, useEffect, useState } from 'react';
import { AuthContext } from './authContext.js';
import { supabase } from './supabase.js';
import { BrandMark, useLook } from './ui.jsx';

/* Fil is one person's, on their own computer: there's nothing to sign in with.
   The page asks its own server for a session when it opens
   (server/local/auth.js), and the client renews it from there. */
async function openSession() {
  const response = await fetch('/auth/v1/local', { method: 'POST' });
  const session = await response.json().catch(() => null);
  if (!response.ok || !session?.access_token)
    throw new Error(
      session?.message ||
        'Fil’s server didn’t answer. Check that it’s still running.',
    );
  const { data, error } = await supabase.auth.setSession(session);
  if (error) throw error;
  return data.session;
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({
    session: null,
    loading: true,
    error: '',
  });
  useEffect(() => {
    let alive = true;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'INITIAL_SESSION') setState((s) => ({ ...s, session }));
    });
    openSession().then(
      // Keep the existing loading screen while the workspace module and
      // IndexedDB snapshot settle, without a second Suspense fallback.
      (session) =>
        alive &&
        startTransition(() => setState({ session, loading: false, error: '' })),
      (e) =>
        alive && setState({ session: null, loading: false, error: e.message }),
    );
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return (
    <AuthContext value={{ ...state, user: state.session?.user }}>
      {children}
    </AuthContext>
  );
}

/** What shows when the server gave no session. */
export function NoSession({ error }) {
  useLook();
  return (
    <main className="signin">
      <BrandMark size={40} />
      <h1>Fil can’t open</h1>
      <p role="alert">{error || 'Fil’s server didn’t answer.'}</p>
      <button className="btn pri" onClick={() => location.reload()}>
        Try again
      </button>
    </main>
  );
}
