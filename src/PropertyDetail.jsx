import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import './PropertyDetail.css';

const BRICK_PHONE = '918168024546';
const BRICK_DISPLAY_PHONE = '+91 81680 24546';

function PropertyDetail() {
  const slug = new URLSearchParams(window.location.search).get('slug');

  const [property, setProperty] = useState(null);
  const [images, setImages] = useState([]);
  const [selectedImage, setSelectedImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    customer_name: '',
    phone: '',
    email: '',
    message: '',
  });

  useEffect(() => {
    async function loadProperty() {
      if (!slug) {
        setError('No property was specified.');
        setLoading(false);
        return;
      }

      const { data, error: propertyError } = await supabase
        .from('properties')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (propertyError || !data) {
        setError('This property could not be found or is no longer available.');
        setLoading(false);
        return;
      }

      setProperty(data);

      const { data: imageData, error: imageError } = await supabase
        .from('property_images')
        .select('id, image_url, alt_text, display_order')
        .eq('property_id', data.id)
        .order('display_order', { ascending: true });

      if (imageError) {
        setError(imageError.message);
      } else {
        setImages(imageData || []);
        setSelectedImage(imageData?.[0]?.image_url || '');
      }

      setLoading(false);
    }

    loadProperty();
  }, [slug]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function formatPrice(price, period) {
    const amount = Number(price).toLocaleString('en-IN', {
      maximumFractionDigits: 0,
    });

    return `₹${amount}${period === 'monthly' ? ' / month' : ''}`;
  }

  function formatPropertyType(value) {
    const names = {
      apartment: 'Apartment',
      independent_house: 'Independent House',
      commercial: 'Commercial',
      plot_land: 'Plot / Land',
    };

    return names[value] || value;
  }

  const whatsappMessage = encodeURIComponent(
    `Hello BRICK, I am interested in this property:

Property: ${property?.title}
Location: ${property?.locality}, ${property?.city}
Price: ${property ? formatPrice(property.price, property.price_period) : ''}

Please share more details.`
  );

  const whatsappLink = `https://wa.me/${BRICK_PHONE}?text=${whatsappMessage}`;
  const callLink = `tel:+${BRICK_PHONE}`;

  async function submitEnquiry(event) {
    event.preventDefault();

    if (submitting) return;

    setSubmitting(true);
    setError('');
    setMessage('');

    try {
      const { data, error: submitError } = await supabase.functions.invoke(
        'submit-enquiry',
        {
          body: {
            property_id: property.id,
            customer_name: form.customer_name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim() || null,
            message: form.message.trim() || null,
          },
        }
      );

      if (submitError) {
        let serverMessage = '';

        // Read the error returned by the Edge Function, if available.
        if (
          submitError.context &&
          typeof submitError.context.clone === 'function'
        ) {
          try {
            const responseBody = await submitError.context.clone().json();
            serverMessage = responseBody?.error || '';
          } catch {
            // Use the fallback message below.
          }
        }

        throw new Error(
          serverMessage ||
            'Your enquiry could not be submitted. Please try again.'
        );
      }

      if (!data?.success) {
        throw new Error(
          data?.error ||
            'Your enquiry could not be submitted. Please try again.'
        );
      }

      setMessage('Thank you! Your enquiry has been submitted successfully.');

      setForm({
        customer_name: '',
        phone: '',
        email: '',
        message: '',
      });
    } catch (submitError) {
      setError(
        submitError.message ||
          'Your enquiry could not be submitted. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="property-detail-loading">Loading property details...</div>
    );
  }

  if (error && !property) {
    return (
      <div className="property-detail-loading">
        <h2>Property unavailable</h2>
        <p>{error}</p>
        <a href="/">Back to BRICK</a>
      </div>
    );
  }

  return (
    <main className="property-detail-page">
      <header className="property-detail-header">
        <a href="/" className="property-detail-logo">
          BRICK<span>.</span>
        </a>

        <a href="/" className="property-detail-back">
          ← Back to properties
        </a>
      </header>

      <div className="property-detail-container">
        <div className="property-detail-heading">
          <p className="property-detail-eyebrow">
            {property.listing_type === 'buy' ? 'FOR SALE' : 'FOR RENT'}
            {' · '}
            {formatPropertyType(property.property_type)}
          </p>

          <h1>{property.title}</h1>

          <p className="property-detail-location">
            {property.locality}, {property.city}
          </p>

          <p className="property-detail-price">
            {formatPrice(property.price, property.price_period)}
          </p>
        </div>

        <section className="property-gallery">
          <div className="property-main-image">
            {selectedImage ? (
              <img src={selectedImage} alt={property.title} />
            ) : (
              <div className="property-no-image">Photographs coming soon</div>
            )}
          </div>

          {images.length > 1 && (
            <div className="property-thumbnail-list">
              {images.map((image) => (
                <button
                  type="button"
                  key={image.id}
                  className={
                    selectedImage === image.image_url ? 'selected' : ''
                  }
                  onClick={() => setSelectedImage(image.image_url)}
                >
                  <img
                    src={image.image_url}
                    alt={image.alt_text || property.title}
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="property-detail-content">
          <section className="property-information">
            <h2>Property overview</h2>

            <div className="property-specifications">
              {property.bedrooms !== null && (
                <div>
                  <strong>{property.bedrooms}</strong>
                  <span>Bedrooms</span>
                </div>
              )}

              {property.bathrooms !== null && (
                <div>
                  <strong>{property.bathrooms}</strong>
                  <span>Bathrooms</span>
                </div>
              )}

              {property.area_sqft !== null && (
                <div>
                  <strong>
                    {Number(property.area_sqft).toLocaleString('en-IN')}
                  </strong>
                  <span>Square feet</span>
                </div>
              )}
            </div>

            <h2>Description</h2>

            <p className="property-description">
              {property.description ||
                'Contact us for more information about this property.'}
            </p>

            <h2>Location</h2>

            <p className="property-description">
              {property.locality}, {property.city}
            </p>
          </section>

          <aside className="property-enquiry-panel">
            <p className="property-detail-eyebrow">
              INTERESTED IN THIS PROPERTY?
            </p>

            <h2>Get in touch</h2>

            <p>Contact our team directly or submit an enquiry below.</p>

            <div className="property-contact-actions">
              <a href={callLink} className="property-call-button">
                Call Now · {BRICK_DISPLAY_PHONE}
              </a>

              <a
                href={whatsappLink}
                className="property-whatsapp-button"
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp Enquiry ↗
              </a>
            </div>

            <div className="property-enquiry-divider">
              <span>OR SEND AN ENQUIRY</span>
            </div>

            {message && (
              <div className="property-success-message">{message}</div>
            )}

            {error && <div className="property-error-message">{error}</div>}

            <form onSubmit={submitEnquiry}>
              <label htmlFor="customer-name">Full name *</label>

              <input
                id="customer-name"
                name="customer_name"
                value={form.customer_name}
                onChange={updateField}
                minLength={2}
                maxLength={100}
                required
              />

              <label htmlFor="customer-phone">Phone number *</label>

              <input
                id="customer-phone"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={updateField}
                minLength={7}
                maxLength={25}
                required
              />

              <label htmlFor="customer-email">Email address</label>

              <input
                id="customer-email"
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                maxLength={254}
              />

              <label htmlFor="customer-message">Your message</label>

              <textarea
                id="customer-message"
                name="message"
                rows="4"
                value={form.message}
                onChange={updateField}
                maxLength={3000}
                placeholder="I would like to know more about this property..."
              />

              <button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit enquiry ↗'}
              </button>
            </form>

            <small>
              Your contact details will be shared with the BRICK team to respond
              to your enquiry.
            </small>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default PropertyDetail;
