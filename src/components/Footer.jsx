import { Link } from "react-router-dom";
import logoIcono from "../assets/LogoPrintFlow3.png"; // <-- Importamos tu logo

function Footer() {
  return (
    <footer>
      <div className="footer-left">
        <Link to="/" className="footer-brand" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none" }}>
          {
            
          }
          <img 
            src={logoIcono} 
            alt="PrintFlow Logo" 
            style={{ width: 24, height: "auto", objectFit: "contain" }} 
          />
          PrintFlow
        </Link>
        <span>Ideas que se llevan.</span>
      </div>
      <div className="footer-right">© 2026 PrintFlow</div>
    </footer>
  );
}

export default Footer;