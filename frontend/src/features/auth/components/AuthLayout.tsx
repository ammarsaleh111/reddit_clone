import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Hexagon } from "lucide-react";
import "./AuthLayout.css";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="auth-page">
      <Link to="/" className="auth-brand" aria-label="Clauddit home">
        <div className="auth-logo"><Hexagon size={22} /></div>
        <span>Clauddit</span>
      </Link>

      <div className="auth-container">
        <div className="auth-heading">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        {children}
      </div>

      <p className="auth-footer">
        © 2026 Clauddit.
      </p>
    </div>
  );
}

export default AuthLayout;