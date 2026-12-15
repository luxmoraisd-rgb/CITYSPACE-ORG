import { Link, useLocation } from 'react-router-dom';
import './Legal.css';

const termsSections = [
  {
    title: '1. Acceptance of Terms',
    content: 'By creating an account or using City Space, you agree to these Terms of Service and all applicable laws.',
  },
  {
    title: '2. User Accounts',
    content: 'You are responsible for providing accurate information and keeping your account credentials secure.',
  },
  {
    title: '3. Bookings and Payments',
    content: 'Prices, availability, bookings, cancellations, and refunds are subject to the rules displayed for each service.',
  },
  {
    title: '4. Acceptable Use',
    content: 'You may not misuse City Space, attempt unauthorized access, or use the platform for unlawful activity.',
  },
  {
    title: '5. Changes to the Service',
    content: 'City Space may update or improve its features, policies, and pricing with notice when required.',
  },
];

const privacySections = [
  {
    title: '1. Information We Collect',
    content: 'We collect account details such as your name, email address, mobile number, and service preferences.',
  },
  {
    title: '2. How We Use Information',
    content: 'Your information is used to provide bookings, account support, security, communication, and platform improvements.',
  },
  {
    title: '3. Information Sharing',
    content: 'We share necessary information only with service providers and partners needed to fulfill your requests.',
  },
  {
    title: '4. Data Security',
    content: 'We use reasonable safeguards to protect personal information, but no online transmission can be guaranteed completely secure.',
  },
  {
    title: '5. Your Choices',
    content: 'You may request access, correction, or deletion of eligible personal information by contacting City Space support.',
  },
];

const cookieSections = [
  {
    title: '1. What Cookies Are',
    content: 'Cookies are small text files stored on your device that help websites remember information about your visit.',
  },
  {
    title: '2. How We Use Cookies',
    content: 'City Space uses cookies to support essential site functions, remember preferences, and understand how the site is used.',
  },
  {
    title: '3. Your Choices',
    content: 'You can manage or delete cookies through your browser settings. Disabling some cookies may affect site functionality.',
  },
  {
    title: '4. Changes to This Policy',
    content: 'We may update this Cookie Policy when our practices or applicable requirements change. Updates will be posted on this page.',
  },
];

const LegalPage = ({ type = 'terms' }) => {
  const location = useLocation();
  const isPrivacy = type === 'privacy';
  const isCookies = type === 'cookies';
  const sections = isCookies ? cookieSections : isPrivacy ? privacySections : termsSections;
  const title = isCookies ? 'Cookie Policy' : isPrivacy ? 'Privacy Policy' : 'Terms of Service';

  return (
    <main className="legal-page">
      <article className="legal-card">
        <Link to="/signup" state={location.state} className="legal-back-link">
          Back to sign up
        </Link>
        <h1>{title}</h1>
        <p className="legal-intro">
          {isCookies
            ? 'Learn how City Space uses cookies and how you can manage them.'
            : isPrivacy
            ? 'Learn how City Space collects, uses, and protects your information.'
            : 'Please read these terms before using City Space.'}
        </p>
        {sections.map((section) => (
          <section className="legal-section" key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.content}</p>
          </section>
        ))}
        <p className="legal-updated">Last updated: October 30, 2026</p>
      </article>
    </main>
  );
};

export default LegalPage;
