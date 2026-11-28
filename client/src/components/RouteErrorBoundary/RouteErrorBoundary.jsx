import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button, Card } from '../ui';
import styles from './RouteErrorBoundary.module.css';

/**
 * Accessible router-level errorElement.
 * Renders a friendly recovery view without exposing stack traces.
 */
export default function RouteErrorBoundary() {
  const error = useRouteError();
  const is404 = isRouteErrorResponse(error) && error.status === 404;

  const title = is404 ? 'Page not found' : 'Something went wrong';
  const message = is404
    ? 'The page you are looking for does not exist or may have moved.'
    : 'We had trouble loading this page. This can happen after an app update—try reloading.';

  return (
    <main id="main-content" className={styles.wrapper}>
      <Card className={styles.card}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.message}>{message}</p>
        <div className={styles.actions}>
          <Button type="button" variant="primary" onClick={() => window.location.reload()}>
            Reload page
          </Button>
          <Link to="/">
            <Button type="button" variant="outline">
              Go home
            </Button>
          </Link>
        </div>
      </Card>
    </main>
  );
}

