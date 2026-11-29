import { Card, Button } from '../../../components/ui';
import styles from '../Today.module.css';

/**
 * Card allowing a household owner to copy or rotate their public community share link.
 */
export default function CommunityShareCard({
  copiedLink,
  confirmReset,
  resettingToken,
  shareError,
  onCopyLink,
  onRequestReset,
  onConfirmReset,
  onCancelReset,
}) {
  return (
    <section aria-labelledby="share-community-heading">
      <Card>
        <h2 id="share-community-heading" className={styles.sectionTitle}>
          Share with your community
        </h2>
        <p className={styles.mutedText}>
          Share today&apos;s city AQI, safe windows, and neighbour-friendly actions without exposing
          your household details.
        </p>
        {shareError && (
          <p className={`${styles.errorText} ${styles.shareError}`} role="alert">
            {shareError}
          </p>
        )}
        <div className={styles.shareActions}>
          <Button type="button" variant="primary" size="sm" onClick={onCopyLink}>
            {copiedLink ? '✓ Copied link' : 'Copy link'}
          </Button>
          {!confirmReset ? (
            <Button type="button" variant="outline" size="sm" onClick={onRequestReset}>
              Reset link
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={onConfirmReset}
                disabled={resettingToken}
              >
                {resettingToken ? 'Resetting...' : 'Confirm reset'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onCancelReset}
                disabled={resettingToken}
              >
                Cancel
              </Button>
            </>
          )}
        </div>
      </Card>
    </section>
  );
}

