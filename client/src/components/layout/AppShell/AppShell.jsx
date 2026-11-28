import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useParams, Link } from 'react-router-dom';
import ThemeToggle from '../../ThemeToggle/ThemeToggle';
import { SkipToContent, Button } from '../../ui';
import { useAuth } from '../../../context/AuthContext';
import styles from './AppShell.module.css';

export default function AppShell() {
  const { householdId } = useParams();
  const navigate = useNavigate();
  const { user, isGuest, signOut } = useAuth();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('[SIGN OUT ERROR]:', err);
    }
  };

  const navItems = [
    { to: `/dashboard/${householdId}/today`, icon: '🌤️', label: 'Today' },
    { to: `/dashboard/${householdId}/plan`, icon: '🗓️', label: 'Plan' },
    { to: `/dashboard/${householdId}/indoor`, icon: '🏠', label: 'Indoor' },
    { to: `/dashboard/${householdId}/swaps`, icon: '🚲', label: 'Swaps' },
    { to: `/dashboard/${householdId}/impact`, icon: '📈', label: 'Impact' },
  ];

  const linkClass = ({ isActive }) =>
    `${styles.navLink} ${isActive ? styles['navLink--active'] : ''}`;

  const bottomLinkClass = ({ isActive }) =>
    `${styles.bottomLink} ${isActive ? styles['bottomLink--active'] : ''}`;

  return (
    <>
      <SkipToContent />
      <div className={styles.shell}>
        {/* Desktop Sidebar */}
        <aside className={styles.sidebar} aria-label="Main navigation">
          <div className={styles.logo}>
            <Link to="/" className={styles.logoBrand}>
              <span className={styles.logoEmoji} aria-hidden="true">
                🌬️
              </span>
              <span>Saans</span>
            </Link>
          </div>

          <div className={styles.householdSwitcherWrapper}>
            <span className={styles.householdLabel}>Household</span>
            <Link to="/setup" className={styles.setupLink}>
              + Configure household
            </Link>
          </div>

          <nav className={styles.nav} aria-label="Dashboard sections">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                <span className={styles.navIcon} aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className={styles.sidebarFooter}>
            <div className={styles.accountArea}>
              <div className={styles.userRow}>
                {isGuest ? (
                  <span className={styles.guestBadge}>Guest</span>
                ) : (
                  <span className={styles.userEmail} title={user?.email || ''}>
                    {user?.email || 'Member'}
                  </span>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                >
                  Sign out
                </Button>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </aside>

        {/* Main Content Area */}
        <main id="main-content" className={styles.main}>
          {/* Mobile Header */}
          <div className={styles.mobileHeader}>
            <div className={styles.mobileHeaderTop}>
              <Link to="/" className={styles.logoBrand}>
                <span className={styles.logoEmoji} aria-hidden="true">
                  🌬️
                </span>
                <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 'bold' }}>
                  Saans
                </span>
              </Link>
              <div className={styles.mobileRight}>
                {isGuest && <span className={styles.guestBadge}>Guest</span>}
                <ThemeToggle />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                >
                  Sign out
                </Button>
              </div>
            </div>
            <Link to="/setup" className={styles.setupLink}>
              + Configure household
            </Link>
          </div>

          {/* Slim, Dismissible Guest Banner */}
          {isGuest && !bannerDismissed && (
            <div className={styles.guestBanner} role="status" aria-label="Guest session notice">
              <div className={styles.guestBannerContent}>
                <span aria-hidden="true">💡</span>
                <span>
                  You&apos;re using a guest session.{' '}
                  <Link to="/login" className={styles.guestBannerLink}>
                    Sign in with email
                  </Link>{' '}
                  to keep your households on any device.
                </span>
              </div>
              <button
                type="button"
                className={styles.guestBannerDismiss}
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss guest notice"
              >
                ×
              </button>
            </div>
          )}

          <Outlet />
        </main>

        {/* Mobile Bottom Tab Bar */}
        <div className={styles.bottomBar} aria-label="Mobile navigation">
          <nav className={styles.bottomNav}>
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={bottomLinkClass}>
                <span className={styles.bottomIcon} aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </>
  );
}
