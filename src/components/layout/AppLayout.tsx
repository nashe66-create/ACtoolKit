import type { ReactNode } from "react";
import { navigation, type Section } from "../../app/navigation";

type Props = {
  page: Section;
  title: string;
  eyebrow: string;
  onHome: () => void;
  onNavigate: (section: Section) => void;
  children: ReactNode;
};

export default function AppLayout({ page, title, eyebrow, onHome, onNavigate, children }: Props) {
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Main navigation">
        <button className="brand" onClick={onHome} aria-label="ACtoolKit home">
          <b>AC</b>
          <span>actoolkit<small>PRODUCT INTELLIGENCE</small></span>
        </button>
        <small className="nav-label">WORKSPACE</small>
        <nav className="primary-nav" aria-label="Workspace">
          {navigation.map(({ section, icon }) => (
            <button
              key={section}
              className={page === section ? "nav-item active" : "nav-item"}
              onClick={() => onNavigate(section)}
              aria-current={page === section ? "page" : undefined}
            >
              <i aria-hidden="true">{icon}</i>
              <span>{section}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom"><i />Live catalogue<small>Public read-only access</small></div>
      </aside>
      <main className="main">
        <header className="app-header">
          <div><small>{eyebrow}</small><h1>{title}</h1></div>
          <span className="connected">● Connected</span>
        </header>
        {children}
      </main>
    </div>
  );
}
