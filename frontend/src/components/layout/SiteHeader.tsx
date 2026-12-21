import { Compass, Hexagon, Home, MessageCircle, Plus, Search, UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function SiteHeader() {
  const { isAuthenticated, user } = useAuth();
  const { pathname } = useLocation();
  if (pathname === "/login" || pathname === "/register") return null;
  return (
    <header className="site-header">
      <a href="#page-content" className="skip-link">Skip to content</a>
      <div className="site-header-inner">
        <Link to="/" className="site-brand" aria-label="Clauddit home">
          <Hexagon size={24} aria-hidden="true" /> <span>Clauddit</span>
        </Link>
        <nav className="site-navigation" aria-label="Main navigation">
          <NavLink to="/" end><Home size={17} aria-hidden="true" /><span>Home</span></NavLink>
          <NavLink to="/communities"><Compass size={17} aria-hidden="true" /><span>Communities</span></NavLink>
          <NavLink to="/search"><Search size={17} aria-hidden="true" /><span>Search</span></NavLink>
          {isAuthenticated && <NavLink to="/chat"><MessageCircle size={17} aria-hidden="true" /><span>Messages</span></NavLink>}
          <NavLink to={isAuthenticated ? "/profile" : "/login"}><UserRound size={17} aria-hidden="true" /><span>{user ? "Profile" : "Sign in"}</span></NavLink>
        </nav>
        <Link to={isAuthenticated ? "/submit" : "/login"} className="site-create"><Plus size={18} aria-hidden="true" /><span>Create post</span></Link>
      </div>
    </header>
  );
}
