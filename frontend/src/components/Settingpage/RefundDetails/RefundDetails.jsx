import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiClock, FiDollarSign } from 'react-icons/fi';
import { formatRecordAmount, formatRecordDate } from '../../../utils/bookingRecords';
import './RefundDetails.css';

export default function RefundDetails() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    // TODO: Replace '/refundsData.json' with your real API endpoint when backend is ready
    // e.g. fetch('/api/user/refunds')
    fetch('/refundsData.json')
      .then((res) => {
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        return res.json();
      })
      .then((json) => {
        setRecords(json.refunds || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('RefundDetails fetch error:', err);
        setError('Refund details could not be loaded.');
        setLoading(false);
      });
  }, []);

  const completedAmount = records
    .filter((refund) => String(refund.status || '').toLowerCase() === 'completed')
    .reduce((sum, refund) => sum + (Number(refund.amount) || 0), 0);

  const processingCount = records.filter((refund) =>
    ['processing', 'pending'].includes(String(refund.status || '').toLowerCase())
  ).length;

  return (
    <div className="rd-page">
      <header className="rd-header">
        <button className="rd-back-btn" type="button" onClick={() => navigate('/settings')}>
          <FiArrowLeft aria-hidden="true" />
          <span>Back to Settings</span>
        </button>
        <h1>Refund Details</h1>
        <span className="rd-header-icon" aria-hidden="true"><FiDollarSign /></span>
      </header>

      <main className="rd-content">
        {loading ? (
          <div className="rd-empty">
            <span className="rd-empty-icon" aria-hidden="true"><FiClock /></span>
            <h2>Loading refunds...</h2>
            <p>Please wait while we fetch your refund details.</p>
          </div>
        ) : (
          <>
            <section className="rd-summary" aria-label="Refund summary">
              <article className="rd-summary-card">
                <span className="rd-summary-icon"><FiDollarSign /></span>
                <div>
                  <span className="rd-summary-label">Refunded</span>
                  <strong>{formatRecordAmount(completedAmount)}</strong>
                </div>
              </article>
              <article className="rd-summary-card">
                <span className="rd-summary-icon rd-summary-icon-pending"><FiClock /></span>
                <div>
                  <span className="rd-summary-label">In progress</span>
                  <strong>{processingCount}</strong>
                </div>
              </article>
              <article className="rd-summary-card">
                <span className="rd-summary-icon rd-summary-icon-complete"><FiCheckCircle /></span>
                <div>
                  <span className="rd-summary-label">Refund requests</span>
                  <strong>{records.length}</strong>
                </div>
              </article>
            </section>

            {error ? (
              <div className="rd-empty" role="alert">
                <h2>Unable to load refunds</h2>
                <p>{error}</p>
              </div>
            ) : records.length ? (
              <section className="rd-list" aria-label="Refund requests">
                {records.map((refund, index) => {
                  const status = String(refund.status || 'Processing').toLowerCase();
                  const statusClass = status === 'completed' || status === 'refunded'
                    ? 'complete'
                    : status === 'rejected' || status === 'failed' || status === 'cancelled'
                      ? 'rejected'
                      : 'pending';

                  return (
                    <article className="rd-card" key={refund.id || `${refund.bookingId}-${index}`}>
                      <div className="rd-card-top">
                        <div>
                          <p className="rd-eyebrow">Refund request</p>
                          <h2>{refund.title || refund.name || 'Experience booking'}</h2>
                        </div>
                        <span className={`rd-status ${statusClass}`}>{refund.status || 'Processing'}</span>
                      </div>

                      <div className="rd-amount-row">
                        <span>Refund amount</span>
                        <strong>{formatRecordAmount(refund.amount ?? refund.refundAmount)}</strong>
                      </div>

                      <dl className="rd-details">
                        <div><dt>Refund ID</dt><dd>{refund.id || 'Not provided'}</dd></div>
                        <div><dt>Booking ID</dt><dd>{refund.bookingId || 'Not provided'}</dd></div>
                        <div><dt>Transaction ID</dt><dd>{refund.transactionId || 'Not provided'}</dd></div>
                        <div><dt>Requested on</dt><dd>{formatRecordDate(refund.date || refund.requestedAt)}</dd></div>
                        <div><dt>Payment method</dt><dd>{refund.paymentMethod || 'Not provided'}</dd></div>
                        <div><dt>Reason</dt><dd>{refund.reason || refund.refundReason || 'Not provided'}</dd></div>
                        <div className="rd-details-wide">
                          <dt>{statusClass === 'complete' ? 'Processed on' : 'Expected by'}</dt>
                          <dd>{formatRecordDate(refund.processedAt || refund.expectedDate || refund.estimatedDate)}</dd>
                        </div>
                      </dl>
                    </article>
                  );
                })}
              </section>
            ) : (
              <div className="rd-empty">
                <span className="rd-empty-icon" aria-hidden="true"><FiDollarSign /></span>
                <h2>No refund requests</h2>
                <p>Refund requests and their status will appear here.</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
