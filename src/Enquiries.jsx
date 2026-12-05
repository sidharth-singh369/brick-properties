
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

function Enquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  async function loadEnquiries() {
    setLoading(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('enquiries')
      .select(`
        id,
        property_id,
        customer_name,
        phone,
        email,
        message,
        status,
        created_at,
        properties (
          title,
          city,
          locality
        )
      `)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setEnquiries(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadEnquiries();
  }, []);

  async function updateStatus(id, status) {
    setError('');
    setNotice('');
    setUpdatingId(id);

    const { error: updateError } = await supabase
      .from('enquiries')
      .update({ status })
      .eq('id', id);

    if (updateError) {
      setError(updateError.message);
      setUpdatingId(null);
      return;
    }

    setNotice('Enquiry status updated.');

    const { data, error: fetchError } = await supabase
      .from('enquiries')
      .select(`
        id,
        property_id,
        customer_name,
        phone,
        email,
        message,
        status,
        created_at,
        properties (
          title,
          city,
          locality
        )
      `)
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setEnquiries(data || []);
    }

    setUpdatingId(null);
  }

  async function deleteEnquiry(enquiry) {
    const confirmed = window.confirm(
      `Delete the enquiry from ${enquiry.customer_name}?`
    );

    if (!confirmed) return;

    setError('');
    setNotice('');

    const { error: deleteError } = await supabase
      .from('enquiries')
      .delete()
      .eq('id', enquiry.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setNotice('Enquiry deleted successfully.');
    await loadEnquiries();
  }

  function getWhatsAppNumber(phone) {
    const digits = String(phone || '').replace(/\D/g, '');

    if (digits.length === 10) return `91${digits}`;

    return digits;
  }

  function formatDate(value) {
    return new Date(value).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  const totalCount = enquiries.length;

  const newCount = enquiries.filter(
    (item) => item.status === 'new'
  ).length;

  const inProgressCount = enquiries.filter(
    (item) => item.status === 'in_progress'
  ).length;

  const closedCount = enquiries.filter(
    (item) => item.status === 'closed'
  ).length;

  const filteredEnquiries = enquiries.filter((item) => {
    const matchesFilter =
      filter === 'all' || item.status === filter;

    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      item.customer_name?.toLowerCase().includes(searchText) ||
      item.phone?.toLowerCase().includes(searchText) ||
      item.email?.toLowerCase().includes(searchText) ||
      item.properties?.title?.toLowerCase().includes(searchText);

    return matchesFilter && matchesSearch;
  });

  return (
    <section className="admin-enquiries-section" id="enquiries">
      <div className="admin-section-heading">
        <div>
          <p className="admin-eyebrow">CUSTOMER RELATIONS</p>
          <h2>Enquiry inbox</h2>
          <p className="admin-enquiry-summary">
            {totalCount} total enquiries · {newCount} new
          </p>
        </div>

        <button
          type="button"
          className="admin-primary-button"
          onClick={loadEnquiries}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      {notice && <p className="admin-notice">{notice}</p>}
      {error && <p className="admin-error admin-message">{error}</p>}

      <div className="admin-enquiry-stats">
        <div className="admin-enquiry-stat">
          <span>TOTAL ENQUIRIES</span>
          <h3>{totalCount}</h3>
        </div>

        <div className="admin-enquiry-stat">
          <span>NEW</span>
          <h3>{newCount}</h3>
        </div>

        <div className="admin-enquiry-stat">
          <span>IN PROGRESS</span>
          <h3>{inProgressCount}</h3>
        </div>

        <div className="admin-enquiry-stat">
          <span>CLOSED</span>
          <h3>{closedCount}</h3>
        </div>
      </div>

      <div className="admin-enquiry-toolbar">
        <input
          type="search"
          className="admin-enquiry-search"
          placeholder="Search customer, phone or property..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="admin-enquiry-filters">
        {[
          ['all', 'All'],
          ['new', 'New'],
          ['contacted', 'Contacted'],
          ['in_progress', 'In progress'],
          ['closed', 'Closed'],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={filter === value ? 'active' : ''}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="admin-empty">Loading enquiries...</div>
      ) : filteredEnquiries.length === 0 ? (
        <div className="admin-empty">
          <h3>No enquiries found</h3>
          <p>
            {search
              ? 'Try another search term.'
              : 'New website enquiries will appear here.'}
          </p>
        </div>
      ) : (
        <div className="admin-enquiry-list">
          {filteredEnquiries.map((enquiry) => {
            const whatsappNumber = getWhatsAppNumber(enquiry.phone);

            return (
              <article className="admin-enquiry-card" key={enquiry.id}>
                <div className="admin-enquiry-card-top">
                  <div>
                    <h3>{enquiry.customer_name}</h3>
                    <p>{formatDate(enquiry.created_at)}</p>
                  </div>

                  <span
                    className={`admin-enquiry-status status-${enquiry.status}`}
                  >
                    {enquiry.status.replaceAll('_', ' ')}
                  </span>
                </div>

                <div className="admin-enquiry-details">
                  <p>
                    <strong>Phone:</strong> {enquiry.phone}
                  </p>

                  {enquiry.email && (
                    <p>
                      <strong>Email:</strong> {enquiry.email}
                    </p>
                  )}

                  <p>
                    <strong>Property:</strong>{' '}
                    {enquiry.properties?.title || 'General enquiry'}
                  </p>

                  {enquiry.properties && (
                    <p>
                      <strong>Location:</strong>{' '}
                      {enquiry.properties.locality},{' '}
                      {enquiry.properties.city}
                    </p>
                  )}
                </div>

                {enquiry.message && (
                  <div className="admin-enquiry-message">
                    <strong>Customer message</strong>
                    <p>{enquiry.message}</p>
                  </div>
                )}

                <div className="admin-enquiry-actions">
                  {whatsappNumber.length >= 10 && (
                    <a
                      className="admin-whatsapp-button"
                      href={`https://wa.me/${whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Contact on WhatsApp ↗
                    </a>
                  )}

                  <select
                    aria-label={`Change status for ${enquiry.customer_name}`}
                    value={enquiry.status}
                    disabled={updatingId === enquiry.id}
                    onChange={(event) =>
                      updateStatus(enquiry.id, event.target.value)
                    }
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="in_progress">In progress</option>
                    <option value="closed">Closed</option>
                  </select>

                  <button
                    type="button"
                    className="admin-delete-button"
                    onClick={() => deleteEnquiry(enquiry)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Enquiries;
