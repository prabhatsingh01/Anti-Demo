import { PROFILE } from '../data/portfolioData';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p className="footer-copy">
          &copy; {new Date().getFullYear()} {PROFILE.name}. Built with MongoDB, Express, React &amp; Node.js.
        </p>
        <div className="footer-links">
          <a href="#home">Top &uarr;</a>
          <a href="#about">About</a>
          <a href="#projects">Projects</a>
          <a href="#contact">Contact</a>
        </div>
      </div>
    </footer>
  );
}
