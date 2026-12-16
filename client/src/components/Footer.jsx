import { Link } from 'react-router-dom';
import { DEFAULT_SITE_SETTINGS, PROFILE } from '../data/portfolioData';

export default function Footer({ profile = PROFILE, settings = DEFAULT_SITE_SETTINGS }) {
  const displayName = profile?.name || PROFILE.name;
  const footerText = settings?.footerText || DEFAULT_SITE_SETTINGS.footerText;
  const links =
    Array.isArray(settings?.footerLinks) && settings.footerLinks.length > 0
      ? settings.footerLinks
      : DEFAULT_SITE_SETTINGS.footerLinks;

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p className="footer-copy">
          &copy; {new Date().getFullYear()} {displayName}. {footerText}
        </p>
        <div className="footer-links">
          {links.map((l) => (
            <a key={`${l.label}-${l.url}`} href={l.url}>
              {l.label}
            </a>
          ))}
          <Link to="/admin" className="footer-admin-link">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
