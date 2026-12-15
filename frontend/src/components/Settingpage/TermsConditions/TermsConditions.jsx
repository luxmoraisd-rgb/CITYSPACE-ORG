import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiChevronDown, FiChevronRight, FiHome } from 'react-icons/fi';
import './TermsConditions.css';

export default function TermsConditions() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [navigation, setNavigation] = useState([]);
  const [pages, setPages] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activePage, setActivePage] = useState('');
  const [openSections, setOpenSections] = useState(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetch('/termsData.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load data');
        return res.json();
      })
      .then((json) => {
        setNavigation(json.navigation || []);
        setPages(json.pages || {});

        // Open all collapsible sections by default
        const allOpen = new Set();
        (json.navigation || []).forEach((nav) => {
          if (nav.collapsible) allOpen.add(nav.id);
        });
        setOpenSections(allOpen);

        // Set active page from URL param or default to first sub-item
        const pageParam = searchParams.get('page');
        if (pageParam && json.pages[pageParam]) {
          setActivePage(pageParam);
        } else {
          const firstNav = (json.navigation || []).find((n) => n.items && n.items.length > 0);
          if (firstNav) {
            setActivePage(firstNav.items[0].id);
          } else if (json.navigation && json.navigation.length > 0) {
            setActivePage(json.navigation[0].id);
          }
        }

        setLoading(false);
      })
      .catch((err) => {
        console.error('TermsConditions fetch error:', err);
        setError('Unable to load terms and conditions.');
        setLoading(false);
      });
  }, [searchParams]);

  const toggleSection = (id) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleNavClick = (pageId) => {
    setActivePage(pageId);
    setSidebarOpen(false);
  };

  const currentPage = pages[activePage] || null;

  if (loading) {
    return (
      <div className="tc-page-wrapper">
        <div className="tc-loading">
          <div className="tc-spinner" />
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tc-page-wrapper">
        <header className="tc-top-bar">
          <button className="tc-back-btn" onClick={() => navigate(-1)}>
            <FiArrowLeft size={16} /> Back
          </button>
          <h1 className="tc-top-title">Terms &amp; Conditions</h1>
          <div style={{ width: 72 }} />
        </header>
        <div className="tc-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="tc-page-wrapper">
      {/* ── Top Bar ── */}
      <header className="tc-top-bar">
        <button className="tc-back-btn" onClick={() => navigate(-1)}>
          <FiArrowLeft size={16} /> Back
        </button>
        <h1 className="tc-top-title">Terms &amp; Conditions</h1>
        <button
          className="tc-menu-toggle"
          onClick={() => setSidebarOpen((p) => !p)}
          aria-label="Toggle menu"
        >
          ☰
        </button>
        <div className="tc-top-spacer" />
      </header>

      <div className="tc-body">
        {/* ── Sidebar ── */}
        <aside className={`tc-sidebar ${sidebarOpen ? 'tc-sidebar--open' : ''}`}>
          <nav className="tc-sidebar-nav">
            {navigation.map((group) => {
              if (!group.collapsible) {
                // Standalone item (e.g. Terms of Service, Privacy Policy)
                return (
                  <div
                    key={group.id}
                    className={`tc-nav-standalone ${activePage === group.id ? 'tc-nav-standalone--active' : ''}`}
                    onClick={() => handleNavClick(group.id)}
                  >
                    {group.title}
                  </div>
                );
              }

              const isOpen = openSections.has(group.id);

              return (
                <div key={group.id} className="tc-nav-group">
                  <div
                    className="tc-nav-group-header"
                    onClick={() => toggleSection(group.id)}
                  >
                    <span className="tc-nav-group-title">{group.title}</span>
                    {isOpen ? (
                      <FiChevronDown size={16} className="tc-nav-chevron" />
                    ) : (
                      <FiChevronRight size={16} className="tc-nav-chevron" />
                    )}
                  </div>

                  {isOpen && group.items && (
                    <div className="tc-nav-items">
                      {group.items.map((item) => (
                        <div
                          key={item.id}
                          className={`tc-nav-item ${activePage === item.id ? 'tc-nav-item--active' : ''}`}
                          onClick={() => handleNavClick(item.id)}
                        >
                          {item.title}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* ── Sidebar overlay for mobile ── */}
        {sidebarOpen && (
          <div className="tc-sidebar-overlay" onClick={() => setSidebarOpen(false)} />
        )}

        {/* ── Content ── */}
        <main className="tc-content">
          {currentPage ? (
            <div className="tc-content-card">
              {/* Breadcrumbs */}
              <div className="tc-breadcrumbs">
                <FiHome size={14} className="tc-breadcrumb-home" />
                {currentPage.breadcrumbs.map((crumb, i) => (
                  <span key={i} className="tc-breadcrumb-segment">
                    <span className="tc-breadcrumb-sep">&gt;</span>
                    {i === currentPage.breadcrumbs.length - 1 ? (
                      <span className="tc-breadcrumb-current">{crumb}</span>
                    ) : (
                      <span className="tc-breadcrumb-text">{crumb}</span>
                    )}
                  </span>
                ))}
              </div>

              {/* Title */}
              <h2 className="tc-content-title">{currentPage.title}</h2>

              {/* Sections */}
              <ol className="tc-sections-list">
                {currentPage.sections.map((sec) => (
                  <li key={sec.number} className="tc-section-item">
                    {sec.prefix ? (
                      <span>
                        <strong>{sec.prefix}</strong> {sec.text}
                      </span>
                    ) : (
                      <span>{sec.text}</span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="tc-no-content">
              <p>Select a topic from the sidebar to view its details.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
