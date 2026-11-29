import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import ThemeToggle from '../components/ThemeToggle/ThemeToggle';
import HeroAirScene from '../components/HeroAirScene/HeroAirScene';
import { Button, SkipToContent } from '../components/ui';
import styles from './Landing.module.css';

const HEALTH_PINGED_KEY = 'saans:health_pinged';

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: 'Add your city & household',
    desc: 'Enter your city, commute mode, cooking fuel, and whether children, elders, or people with breathing sensitivity live at home. No exact address or medical records are stored.',
  },
  {
    step: '2',
    title: 'Get your daily air plan',
    desc: 'Our deterministic risk engine evaluates real forecast windows and pairs with AI personalization to highlight safe vs. avoid hours, indoor fixes, and cleaner swaps.',
  },
  {
    step: '3',
    title: 'Act & see real impact',
    desc: 'Every recommendation shows estimated health, cost (in ₹), and emissions impact ranges—plus the assumptions behind them—in English, Hindi, or Kannada.',
  },
];

const CAPABILITIES = [
  {
    icon: '🕒',
    title: 'Low-Emission Daily Routines',
    desc: 'Know the safest and highest-risk time windows for commuting, morning walks, and children’s outdoor play.',
  },
  {
    icon: '🏠',
    title: 'Indoor Air Quality Hacks',
    desc: 'Practical ventilation timing, cooking and heating adjustments, and free or low-cost fixes—plus when a purifier actually matters.',
  },
  {
    icon: '🚲',
    title: 'Sustainable Habit Swaps',
    desc: 'Realistic commute and cooking-fuel alternatives tailored to your budget, with estimated ₹ savings and emissions reductions.',
  },
];

export default function Landing() {
  const { user, signInAsGuest } = useAuth();
  const navigate = useNavigate();
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(HEALTH_PINGED_KEY)) return;
      sessionStorage.setItem(HEALTH_PINGED_KEY, '1');
    } catch {
      // Proceed if sessionStorage is unavailable
    }
    apiFetch('/health').catch(() => {});
  }, []);

  const handleTryDemo = async () => {
    setIsSigningIn(true);
    try {
      await signInAsGuest();
      navigate('/dashboard');
    } catch {
      navigate('/login');
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <SkipToContent targetId="main-content" />

      <header className={styles.header} id="top">
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <span className={styles.brandIcon} aria-hidden="true">
              🌬️
            </span>
            <span>Saans</span>
          </Link>

          <div className={styles.headerActions}>
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard">
                <Button variant="primary" size="sm">
                  Go to dashboard →
                </Button>
              </Link>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleTryDemo}
                  disabled={isSigningIn}
                >
                  {isSigningIn ? 'Loading demo...' : 'Try the demo'}
                </Button>
                <Link to="/login" className={styles.headerSignInLink}>
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className={styles.main}>
        {/* Hero */}
        <section className={`${styles.sectionContainer} ${styles.hero}`} aria-labelledby="hero-heading">
          <div className={styles.heroGrid}>
            <div className={styles.heroContent}>
              <div className={styles.taglineBadge}>
                <span aria-hidden="true">🌿</span>
                <span>GenAI Urban Air Quality Assistant</span>
              </div>

              <h1 id="hero-heading" className={styles.heroHeadline}>
                Breathe easier, one smart choice at a time.
              </h1>

              <p className={styles.heroSubline}>
                Severe winter smog and urban air pollution need more than a raw AQI number. Saans
                translates live air quality forecasts and your household details into an actionable
                daily plan—covering safer time windows, indoor air fixes, and realistic low-emission
                swaps.
              </p>

              <div className={styles.heroCtas}>
                {user ? (
                  <Link to="/dashboard">
                    <Button variant="accent" size="lg">
                      Open your dashboard →
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="accent"
                    size="lg"
                    onClick={handleTryDemo}
                    disabled={isSigningIn}
                  >
                    {isSigningIn ? 'Starting demo...' : 'Try the demo'}
                  </Button>
                )}

                <a href="#how-it-works" className={styles.secondaryAnchor}>
                  See how it works
                </a>
              </div>
            </div>

            <HeroAirScene />
          </div>
        </section>

        {/* What it does */}
        <section className={styles.sectionContainer} aria-labelledby="what-it-does-heading">
          <div className={styles.sectionHeader}>
            <h2 id="what-it-does-heading" className={styles.sectionTitle}>
              Actionable guidance, not just numbers
            </h2>
            <p className={styles.sectionSubtitle}>
              Tailored for families and communities navigating seasonal smog and daily urban pollution.
            </p>
          </div>

          <div className={styles.featuresGrid}>
            {CAPABILITIES.map((item) => (
              <article key={item.title} className={styles.featureCard}>
                <span className={styles.featureIcon} aria-hidden="true">
                  {item.icon}
                </span>
                <h3 className={styles.featureTitle}>{item.title}</h3>
                <p className={styles.featureDesc}>{item.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works in 3 steps */}
        <section
          id="how-it-works"
          className={styles.sectionContainer}
          aria-labelledby="how-it-works-heading"
        >
          <div className={styles.sectionHeader}>
            <h2 id="how-it-works-heading" className={styles.sectionTitle}>
              How Saans works in 3 steps
            </h2>
            <p className={styles.sectionSubtitle}>
              Deterministic air-risk analysis grounded in real forecast data, personalized for your home.
            </p>
          </div>

          <div className={styles.howItWorksGrid}>
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div key={item.step} className={styles.stepCard}>
                <div className={styles.stepBadge} aria-hidden="true">
                  {item.step}
                </div>
                <h3 className={styles.stepTitle}>{item.title}</h3>
                <p className={styles.stepDesc}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Health & Privacy Safety Note */}
        <section className={styles.sectionContainer} aria-labelledby="safety-note-heading">
          <aside className={styles.safetyCard}>
            <h2 id="safety-note-heading" className={styles.safetyTitle}>
              <span aria-hidden="true">🩺</span> Health &amp; Safety Note
            </h2>
            <p className={styles.safetyText}>
              Saans provides general environmental and lifestyle information, not medical advice.
              Never stop or change prescribed medication based on app guidance—always consult a
              qualified doctor if anyone experiences breathing symptoms. When outdoor air is poor,
              only a well-fitted N95/FFP2-class respirator meaningfully reduces PM2.5 exposure;
              cloth and surgical masks offer little protection against fine particulate matter.
            </p>
          </aside>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerText}>
            Saans — Built for Google PromptWars Challenge 6
          </div>

          <div className={styles.footerLinks}>
            <Link to="/login" className={styles.footerLink}>
              Sign in
            </Link>
            <a href="#top" className={styles.footerLink}>
              Back to top ↑
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
