/**
 * Calm inline status message shown when an API request takes longer than 4 seconds
 * (for example while a free-tier backend wakes from sleep).
 */
export default function SlowServerNotice({ show }) {
  if (!show) return null;

  return (
    <p
      role="status"
      style={{
        fontSize: 'var(--text-sm)',
        color: 'var(--color-text-muted)',
        marginTop: 'var(--space-2)',
      }}
    >
      Waking up the server. The first load can take up to a minute.
    </p>
  );
}

