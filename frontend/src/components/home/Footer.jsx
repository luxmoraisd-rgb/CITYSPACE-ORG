import { Link } from "react-router-dom";
import { FaApple, FaFacebookF, FaGooglePlay, FaInstagram, FaTwitter, FaWhatsapp, FaYoutube } from "react-icons/fa";
import { QRCodeSVG } from "qrcode.react";
import cityspaceLogo from "../../Assets/Group 2.png";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        {/* Brand */}
        <div className="footer-brand">
          <div className="logo-row">
            <Link to="/home" className="footer-logo-link" aria-label="Cityspace">
              <img src={cityspaceLogo} alt="Cityspace" className="footer-logo-img" />
            </Link>
          </div>
          <p className="tagline">Discover dining, events, activities, play &amp; stores in your city.</p>
        </div>

        {/* Explore */}
        <div className="footer-col explore-col">
          <h4 className="col-title">Explore</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/dining">Dining</Link></li>
            <li><Link to="/events">Events</Link></li>
            <li><Link to="/stores">Stores</Link></li>
            <li><Link to="/activities">Activities</Link></li>
            <li><Link to="/play">Play</Link></li>
          </ul>
        </div>

        {/* Social */}
        <div className="footer-col social-col">
          <h4 className="col-title">Social</h4>
          <div className="social-icons">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
              <FaFacebookF className="social-icon" aria-hidden="true" />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <FaInstagram className="social-icon" aria-hidden="true" />
            </a>
            <a href="https://wa.me" target="_blank" rel="noreferrer" aria-label="WhatsApp">
              <FaWhatsapp className="social-icon" aria-hidden="true" />
            </a>
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X (formerly Twitter)">
              <FaTwitter className="social-icon" aria-hidden="true" />
            </a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube">
              <FaYoutube className="social-icon" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Download CitySpace */}
        <div className="footer-col download-col">
          <h4 className="col-title">Download CitySpace</h4>
          <div className="download-row">
            <div className="qr-code" aria-label="Google Play Store QR code">
              <QRCodeSVG
                value="https://play.google.com/store/apps"
                size={54}
                bgColor="#ffffff"
                fgColor="#18181b"
                level="M"
              />
            </div>
            <div className="store-buttons">
              <a href="https://apps.apple.com" target="_blank" rel="noreferrer" className="store-pill">
                <FaApple className="store-pill-icon" aria-hidden="true" />
                <span>App Store</span>
              </a>
              <a href="https://play.google.com" target="_blank" rel="noreferrer" className="store-pill">
                <FaGooglePlay className="store-pill-icon" aria-hidden="true" />
                <span>Google Play</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bottom">
        <p className="copyright">© 2026 City Space. All rights reserved.</p>
        <div className="bottom-links">
          <Link to="/terms">Terms &amp; Conditions</Link>
          <span>|</span>
          <Link to="/privacy">Privacy Policy</Link>
          <span>|</span>
          <Link to="/cookies">Cookie Policy</Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
