import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCreditCard, FiSearch } from 'react-icons/fi';
import { formatRecordAmount, formatRecordDate } from '../../../utils/bookingRecords';
import './TransactionHistory.css';

export default function TransactionHistory() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [records, setRecords]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');

  useEffect(() => {
    // TODO: Replace '/transactionsData.json' with your real API endpoint when backend is ready
    // e.g. fetch('/api/user/transactions')
    fetch('/transactionsData.json')
      .then((res) => {
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then((json) => {
        const sorted = [...(json.transactions || [])].sort(
          (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
        );
        setRecords(sorted);
        setLoading(false);
      })
      .catch((err) => {
        console.error('TransactionHistory fetch error:', err);
        setError('Transaction history could not be loaded.');
        setLoading(false);
      });
  }, []);

  const filteredRecords = records.filter((record) => {
    const matchesFilter = filter === 'All' || String(record.status || '').toLowerCase() === filter.toLowerCase();
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [
      record.id,
      record.bookingId,
      record.title,
      record.category,
      record.paymentMethod,
    ].some((value) => String(value || '').toLowerCase().includes(query));
    return matchesFilter && matchesSearch;
  });
  const totalPaid = records
    .filter((record) => !['failed', 'cancelled'].includes(String(record.status || '').toLowerCase()))
    .reduce((sum, record) => sum + (Number(record.amount) || 0), 0);

  return (
    <div className="th-page-wrapper">
      <header className="th-top-bar">
        <button className="th-back-btn" type="button" onClick={() => navigate('/settings')}>
          <FiArrowLeft aria-hidden="true" />
          <span>Back to Settings</span>
        </button>
        <h1 className="th-top-title">Transaction History</h1>
        <div className="th-header-right" aria-hidden="true">
          <FiCreditCard />
        </div>
      </header>

      <main className="th-container">
        {loading ? (
          <div className="th-empty">
            <div className="th-empty-icon" aria-hidden="true">⏳</div>
            <h2 className="th-empty-title">Loading transactions...</h2>
            <p className="th-empty-desc">Please wait while we fetch your transaction history.</p>
          </div>
        ) : (
          <>
        <section className="th-stats-grid" aria-label="Transaction summary">
          <div className="th-stat-card">
            <span className="th-stat-label">Transactions</span>
            <strong className="th-stat-value">{records.length}</strong>
            <span className="th-stat-sub">All recorded payments</span>
          </div>
          <div className="th-stat-card">
            <span className="th-stat-label">Total paid</span>
            <strong className="th-stat-value">{formatRecordAmount(totalPaid)}</strong>
            <span className="th-stat-sub">Excludes failed payments</span>
          </div>
          <div className="th-stat-card">
            <span className="th-stat-label">Latest payment</span>
            <strong className="th-stat-value th-stat-date">
              {records.length ? formatRecordDate(records[0].date) : '—'}
            </strong>
            <span className="th-stat-sub">Most recent activity</span>
          </div>
        </section>

        <div className="th-controls-bar">
          <label className="th-search-box">
            <FiSearch aria-hidden="true" />
            <input
              className="th-search-input"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search transactions"
              aria-label="Search transactions"
            />
          </label>
          <div className="th-filter-tabs" role="group" aria-label="Filter transactions">
            {['All', 'Completed', 'Refunded', 'Failed', 'Processing'].map((option) => (
              <button
                key={option}
                type="button"
                className={`th-filter-tab${filter === option ? ' is-active' : ''}`}
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="th-empty" role="alert">
            <h2 className="th-empty-title">Unable to load transactions</h2>
            <p className="th-empty-desc">{error}</p>
          </div>
        ) : filteredRecords.length ? (
          <section className="th-list" aria-label="Transactions">
            {filteredRecords.map((record, index) => {
              const status = String(record.status || 'Completed').toLowerCase();
              const statusClass = status === 'refunded'
                ? 'refunded'
                : status === 'failed'
                  ? 'failed'
                  : status === 'processing' || status === 'pending'
                    ? 'pending'
                    : 'completed';
              return (
                <article className="th-card" key={record.id || `${record.bookingId}-${index}`}>
                  <div className="th-card-left">
                    <div className="th-category-icon" aria-hidden="true">₹</div>
                    <div className="th-card-info">
                      <div className="th-card-title-row">
                        <h2 className="th-card-title">{record.title || record.name || 'Experience booking'}</h2>
                        <span className={`th-badge ${statusClass}`}>{record.status || 'Completed'}</span>
                      </div>
                      <div className="th-card-meta">
                        <span>{formatRecordDate(record.date || record.paidAt)}</span>
                        <span>{record.category || 'Booking'}</span>
                      </div>
                      <div className="th-card-meta">
                        <span className="th-card-id">Transaction: {record.id || 'Not provided'}</span>
                        <span className="th-card-id">Booking: {record.bookingId || 'Not provided'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="th-card-right">
                    <p className="th-card-amount">{formatRecordAmount(record.amount ?? record.total)}</p>
                    <span className="th-card-method">{record.paymentMethod || 'Payment method not provided'}</span>
                  </div>
                </article>
              );
            })}
          </section>
        ) : (
          <div className="th-empty">
            <div className="th-empty-icon" aria-hidden="true">🧾</div>
            <h2 className="th-empty-title">No transactions found</h2>
            <p className="th-empty-desc">Try another search or status filter.</p>
          </div>
        )}
          </>
        )}
      </main>
    </div>
  );
}
