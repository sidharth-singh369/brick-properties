
import Enquiries from './Enquiries';
import PropertyImages from './PropertyImages';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import './Admin.css';

const emptyForm = {
  title: '',
  slug: '',
  description: '',
  listing_type: 'buy',
  property_type: 'apartment',
  price: '',
  price_period: 'total',
  city: 'Gurugram',
  locality: '',
  address: '',
  bedrooms: '',
  bathrooms: '',
  area_sqft: '',
  status: 'draft',
  verification_status: 'pending',
  permission_confirmed: false,
};

function Admin() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(
    new URLSearchParams(window.location.search).get('mode') === 'recovery'
  );
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryPasswordConfirm, setRecoveryPasswordConfirm] = useState('');
  const [recoveryNotice, setRecoveryNotice] = useState('');
  const [error, setError] = useState('');
  const [properties, setProperties] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  const pendingVerificationCount = properties.filter(
    (property) => property.verification_status === 'pending'
  ).length;

  const verifiedCount = properties.filter(
    (property) => property.verification_status === 'verified'
  ).length;

  const publishedCount = properties.filter(
    (property) => property.status === 'published'
  ).length;

  useEffect(() => {
    let active = true;

    async function checkSession() {
      const { data } = await supabase.auth.getSession();

      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    }

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);

      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
        setRecoveryNotice('');
        setError('');
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) {
        setProfile(null);
        return;
      }

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', session.user.id)
        .single();

      if (profileError || data?.role !== 'admin') {
        setError('This account does not have BRICK administrator access.');
        await supabase.auth.signOut();
        setProfile(null);
        return;
      }

      setProfile(data);
      setError('');
    }

    loadProfile();
  }, [session]);

  useEffect(() => {
    if (profile?.role === 'admin') {
      loadProperties();
    }
  }, [profile]);

  async function loadProperties() {
    setLoadingProperties(true);
    setError('');

    const { data, error: fetchError } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setProperties(data || []);
    }

    setLoadingProperties(false);
  }

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    setRecoveryNotice('');

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (loginError) {
      setError(loginError.message);
    }
  }

  async function handleForgotPassword() {
    setError('');
    setRecoveryNotice('');

    if (!email.trim()) {
      setError('Enter your account email address first, then select Forgot password.');
      return;
    }

    const redirectTo = `${window.location.origin}/admin?mode=recovery`;

    const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo }
    );

    if (recoveryError) {
      setError(recoveryError.message);
      return;
    }

    setRecoveryNotice(
      'If an account exists for this email, Supabase will send a password reset link. Open that email on this device and follow the link to return here.'
    );
  }

  async function handleUpdatePassword(event) {
    event.preventDefault();
    setError('');
    setRecoveryNotice('');

    if (recoveryPassword.length < 8) {
      setError('Please choose a password with at least 8 characters.');
      return;
    }

    if (recoveryPassword !== recoveryPasswordConfirm) {
      setError('The two passwords do not match.');
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: recoveryPassword,
    });

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setRecoveryPassword('');
    setRecoveryPasswordConfirm('');
    setRecoveryMode(false);
    window.history.replaceState({}, document.title, '/admin');
    setRecoveryNotice('Your password has been updated. You can now use it to sign in.');
  }

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(logoutError.message);
    }
  }

  function makeSlug(value) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function openNewForm() {
    setEditingId(null);
    setForm(emptyForm);
    setNotice('');
    setError('');
    setShowForm(true);

    document.getElementById('property-form')?.scrollIntoView({
      behavior: 'smooth',
    });
  }

  function openEditForm(property) {
    setEditingId(property.id);

    setForm({
      ...emptyForm,
      ...property,
      bedrooms: property.bedrooms ?? '',
      bathrooms: property.bathrooms ?? '',
      area_sqft: property.area_sqft ?? '',
      address: property.address ?? '',
      description: property.description ?? '',
    });

    setNotice('');
    setError('');
    setShowForm(true);

    document.getElementById('property-form')?.scrollIntoView({
      behavior: 'smooth',
    });
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    const slug = makeSlug(form.slug || form.title);

    if (form.status === 'published') {
      if (!form.permission_confirmed) {
        setError(
          'Publishing blocked: confirm that BRICK has permission to advertise this property.'
        );
        return;
      }

      if (form.verification_status !== 'verified') {
        setError(
          'Publishing blocked: the property must be verified before publishing.'
        );
        return;
      }
    }

    if (
      !form.title.trim() ||
      !slug ||
      !form.city.trim() ||
      !form.locality.trim()
    ) {
      setError(
        'Please complete the property title, city, locality and URL slug.'
      );
      return;
    }

    if (!Number.isFinite(Number(form.price)) || Number(form.price) < 0) {
      setError('Please enter a valid property price.');
      return;
    }

    setSaving(true);

    const propertyData = {
      ...form,
      title: form.title.trim(),
      slug,
      city: form.city.trim(),
      locality: form.locality.trim(),
      price: Number(form.price),
      bedrooms: form.bedrooms === '' ? null : Number(form.bedrooms),
      bathrooms: form.bathrooms === '' ? null : Number(form.bathrooms),
      area_sqft: form.area_sqft === '' ? null : Number(form.area_sqft),
    };

    const result = editingId
      ? await supabase
          .from('properties')
          .update(propertyData)
          .eq('id', editingId)
      : await supabase.from('properties').insert(propertyData);

    if (result.error) {
      setError(result.error.message);
    } else {
      setNotice(
        editingId
          ? 'Property updated successfully.'
          : 'Property created successfully.'
      );

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadProperties();
    }

    setSaving(false);
  }

  async function markAsVerified(property) {
    if (property.permission_confirmed !== true) {
      setError(
        'Confirm advertising permission before marking this property as verified.'
      );
      return;
    }

    const confirmed = window.confirm(
      `Have you personally reviewed the property details and supporting information for "${property.title}"?`
    );

    if (!confirmed) return;

    setError('');
    setNotice('');

    const { error: updateError } = await supabase
      .from('properties')
      .update({ verification_status: 'verified' })
      .eq('id', property.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setNotice(`"${property.title}" marked as verified.`);
      await loadProperties();
    }
  }

  async function updateStatus(property, status) {
    setError('');
    setNotice('');

    if (status === 'published') {
      if (!property.permission_confirmed) {
        setError(
          `Cannot publish "${property.title}": permission to advertise has not been confirmed. Edit the property and confirm permission first.`
        );
        return;
      }

      if (property.verification_status !== 'verified') {
        setError(
          `Cannot publish "${property.title}": its verification status is not Verified. Review its details first.`
        );
        return;
      }
    }

    const { error: updateError } = await supabase
      .from('properties')
      .update({ status })
      .eq('id', property.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setNotice(`Listing status changed to ${status.replaceAll('_', ' ')}.`);
      await loadProperties();
    }
  }

  async function deleteProperty(property) {
    const confirmed = window.confirm(
      `Delete "${property.title}" permanently? Its linked property image records will also be deleted.`
    );

    if (!confirmed) return;

    setError('');
    setNotice('');

    const { error: deleteError } = await supabase
      .from('properties')
      .delete()
      .eq('id', property.id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setNotice('Property deleted successfully.');
      await loadProperties();
    }
  }

  if (loading) {
    return <div className="admin-loading">Loading BRICK Admin...</div>;
  }

  if (recoveryMode) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card">
          <a href="/" className="admin-logo">
            BRICK<span>.</span>
          </a>

          <p className="admin-eyebrow">ACCOUNT SECURITY</p>
          <h1>Set a new password.</h1>
          <p className="admin-subtitle">
            Choose a new password for your BRICK administrator account.
          </p>

          <form onSubmit={handleUpdatePassword}>
            <label htmlFor="recovery-password">New password</label>
            <input
              id="recovery-password"
              type="password"
              value={recoveryPassword}
              onChange={(event) => setRecoveryPassword(event.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
              autoComplete="new-password"
              required
            />

            <label htmlFor="recovery-password-confirm">Confirm new password</label>
            <input
              id="recovery-password-confirm"
              type="password"
              value={recoveryPasswordConfirm}
              onChange={(event) => setRecoveryPasswordConfirm(event.target.value)}
              placeholder="Enter the new password again"
              minLength={8}
              autoComplete="new-password"
              required
            />

            {error && <p className="admin-error">{error}</p>}
            {recoveryNotice && <p className="admin-notice">{recoveryNotice}</p>}

            <button type="submit" className="admin-login-button">
              Update password <span>↗</span>
            </button>
          </form>

          <a
            href="/admin"
            className="admin-back-link"
            onClick={(event) => {
              event.preventDefault();
              setRecoveryMode(false);
              setError('');
              setRecoveryNotice('');
              window.history.replaceState({}, document.title, '/admin');
            }}
          >
            ← Back to sign in
          </a>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card">
          <a href="/" className="admin-logo">
            BRICK<span>.</span>
          </a>

          <p className="admin-eyebrow">SECURE ADMINISTRATION</p>
          <h1>Welcome back.</h1>

          <p className="admin-subtitle">
            Sign in to manage your property listings.
          </p>

          <form onSubmit={handleLogin}>
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Administrator email"
              required
            />

            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              required
            />

            {error && <p className="admin-error">{error}</p>}
            {recoveryNotice && <p className="admin-notice">{recoveryNotice}</p>}

            <button type="submit" className="admin-login-button">
              Sign in <span>↗</span>
            </button>

            <button
              type="button"
              className="admin-back-link"
              onClick={handleForgotPassword}
              style={{
                display: 'block',
                width: '100%',
                marginTop: '14px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                font: 'inherit',
              }}
            >
              Forgot password?
            </button>
          </form>

          <a href="/" className="admin-back-link">
            ← Back to website
          </a>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="admin-loading">
        {error || 'Verifying administrator access...'}
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <a href="/" className="admin-logo">
          BRICK<span>.</span>
        </a>

        <p className="admin-sidebar-label">MANAGEMENT</p>

        <nav className="admin-nav">
          <a href="#dashboard" className="admin-nav-active">
            Dashboard
          </a>
          <a href="#properties">Properties</a>
          <a href="#enquiries">Enquiries</a>
          <a href="/">View website ↗</a>
        </nav>

        <div className="admin-sidebar-bottom">
          <p>{profile.full_name || session.user.email}</p>
          <button onClick={handleLogout}>Sign out ↗</button>
        </div>
      </aside>

      <main className="admin-main" id="dashboard">
        <div className="admin-topbar">
          <div>
            <p className="admin-eyebrow">BRICK MANAGEMENT</p>
            <h1>Dashboard</h1>
          </div>

          <span className="admin-status">Administrator</span>
        </div>

        <section className="admin-welcome">
          <p className="admin-eyebrow">WELCOME TO BRICK</p>
          <h2>Good to have you back.</h2>
          <p>
            Manage your property listings and customer enquiries from here.
          </p>
        </section>

        {error && <p className="admin-error admin-message">{error}</p>}
        {notice && <p className="admin-notice">{notice}</p>}

        <section className="admin-stat-grid">
          <div className="admin-stat-card">
            <span>PROPERTY MANAGEMENT</span>
            <h3>{properties.length} Properties</h3>
            <p>All property listings in your database.</p>
            <a href="#properties">Manage properties ↗</a>
          </div>

          <div className="admin-stat-card">
            <span>VERIFICATION PENDING</span>
            <h3>{pendingVerificationCount} Pending</h3>
            <p>Properties waiting for review.</p>
            <a href="#properties">Review properties ↗</a>
          </div>

          <div className="admin-stat-card">
            <span>VERIFIED LISTINGS</span>
            <h3>{verifiedCount} Verified</h3>
            <p>Properties marked verified by an administrator.</p>
            <a href="#properties">View properties ↗</a>
          </div>

          <div className="admin-stat-card">
            <span>LIVE LISTINGS</span>
            <h3>{publishedCount} Published</h3>
            <p>Properties currently marked as published.</p>
            <a href="#properties">View listings ↗</a>
          </div>

          <div className="admin-stat-card">
            <span>CUSTOMER RELATIONS</span>
            <h3>Enquiries</h3>
            <p>Review customer enquiries.</p>
            <a href="#enquiries">View enquiries ↗</a>
          </div>
        </section>

        <section className="admin-property-section" id="properties">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">LISTING MANAGEMENT</p>
              <h2>Properties</h2>
            </div>

            <button className="admin-primary-button" onClick={openNewForm}>
              + Add property
            </button>
          </div>

          {showForm && (
            <form
              id="property-form"
              className="admin-property-form"
              onSubmit={handleSave}
            >
              <div className="admin-form-heading">
                <h3>{editingId ? 'Edit property' : 'Add new property'}</h3>

                <button
                  type="button"
                  className="admin-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Close
                </button>
              </div>

              <div className="admin-form-grid">
                <label>
                  Property title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateField}
                    required
                    maxLength={180}
                  />
                </label>

                <label>
                  URL slug (optional)
                  <input
                    name="slug"
                    value={form.slug}
                    onChange={updateField}
                    placeholder="Generated from title if blank"
                  />
                </label>

                <label>
                  Listing type *
                  <select
                    name="listing_type"
                    value={form.listing_type}
                    onChange={updateField}
                  >
                    <option value="buy">Buy</option>
                    <option value="rent">Rent</option>
                  </select>
                </label>

                <label>
                  Property type *
                  <select
                    name="property_type"
                    value={form.property_type}
                    onChange={updateField}
                  >
                    <option value="apartment">Apartment</option>
                    <option value="independent_house">Independent House</option>
                    <option value="commercial">Commercial</option>
                    <option value="plot_land">Plot / Land</option>
                  </select>
                </label>

                <label>
                  Price (₹) *
                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Price period *
                  <select
                    name="price_period"
                    value={form.price_period}
                    onChange={updateField}
                  >
                    <option value="total">Total price</option>
                    <option value="monthly">Monthly rent</option>
                  </select>
                </label>

                <label>
                  City *
                  <input
                    name="city"
                    value={form.city}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Locality *
                  <input
                    name="locality"
                    value={form.locality}
                    onChange={updateField}
                    required
                  />
                </label>

                <label className="admin-full-width">
                  Address (optional)
                  <input
                    name="address"
                    value={form.address}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Bedrooms
                  <input
                    name="bedrooms"
                    type="number"
                    min="0"
                    value={form.bedrooms}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Bathrooms
                  <input
                    name="bathrooms"
                    type="number"
                    min="0"
                    value={form.bathrooms}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Area (sq. ft.)
                  <input
                    name="area_sqft"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.area_sqft}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Listing status
                  <select
                    name="status"
                    value={form.status}
                    onChange={updateField}
                  >
                    <option value="draft">Draft</option>
                    <option value="pending_review">Pending review</option>
                    <option value="published">Published</option>
                    <option value="rejected">Rejected</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>

                <label>
                  Verification status
                  <select
                    name="verification_status"
                    value={form.verification_status}
                    onChange={updateField}
                    disabled={form.verification_status === 'verified'}
                  >
                    <option value="pending">Pending</option>
                    <option value="not_verified">Not verified</option>
                    {form.verification_status === 'verified' && (
                      <option value="verified">Verified</option>
                    )}
                  </select>
                  {form.verification_status === 'verified' && (
                    <small>
                      Use the property table to review verification status.
                    </small>
                  )}
                </label>

                <label className="admin-checkbox-label">
                  <input
                    type="checkbox"
                    name="permission_confirmed"
                    checked={form.permission_confirmed}
                    onChange={updateField}
                  />
                  I confirm we have permission to advertise this property.
                </label>

                <label className="admin-full-width">
                  Description
                  <textarea
                    name="description"
                    rows="5"
                    value={form.description}
                    onChange={updateField}
                    maxLength={10000}
                  />
                </label>
              </div>

              <p className="admin-form-note">
                Only publish a real listing after checking its details and
                obtaining permission to advertise it.
              </p>

              <button
                type="submit"
                className="admin-primary-button"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save changes'
                    : 'Create property'}
              </button>
            </form>
          )}

          {loadingProperties ? (
            <p className="admin-empty">Loading properties...</p>
          ) : properties.length === 0 ? (
            <div className="admin-empty">
              <h3>No properties yet</h3>
              <p>Add your first property using the button above.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-property-table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Location</th>
                    <th>Price</th>
                    <th>Verification</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {properties.map((property) => (
                    <tr key={property.id}>
                      <td>
                        <strong>{property.title}</strong>
                        <small>
                          {property.property_type.replaceAll('_', ' ')}
                        </small>
                        <PropertyImages property={property} />
                      </td>

                      <td>
                        {property.locality}, {property.city}
                      </td>

                      <td>
                        ₹{Number(property.price).toLocaleString('en-IN')}
                      </td>

                      <td>
                        <span className="admin-listing-status">
                          {property.verification_status.replaceAll('_', ' ')}
                        </span>

                        {property.verification_status !== 'verified' && (
                          <button
                            type="button"
                            className="admin-verify-button"
                            disabled={!property.permission_confirmed}
                            title={
                              property.permission_confirmed
                                ? 'Review the supporting information before marking verified'
                                : 'Confirm advertising permission first'
                            }
                            onClick={() => markAsVerified(property)}
                          >
                            Mark Verified
                          </button>
                        )}
                      </td>

                      <td>
                        <span className="admin-listing-status">
                          {property.status.replaceAll('_', ' ')}
                        </span>
                      </td>

                      <td>
                        <div className="admin-row-actions">
                          <button onClick={() => openEditForm(property)}>
                            Edit
                          </button>

                          <select
                            aria-label={`Change status for ${property.title}`}
                            value={property.status}
                            onChange={(event) =>
                              updateStatus(property, event.target.value)
                            }
                          >
                            <option value="draft">Draft</option>
                            <option value="pending_review">
                              Pending review
                            </option>
                            <option value="published">Published</option>
                            <option value="rejected">Rejected</option>
                            <option value="archived">Archived</option>
                          </select>

                          <button
                            className="admin-delete-button"
                            onClick={() => deleteProperty(property)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <Enquiries />
      </main>
    </div>
  );
}

export default Admin;
