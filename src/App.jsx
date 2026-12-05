
import PropertyDetail from './PropertyDetail';
import Admin from './Admin';
import { useEffect, useState } from 'react';
import './App.css';
import { supabase } from './supabase';

// DEMONSTRATION DATA — replace with approved real listings before launch.
const sampleProperties = [
  {
    id: 1,
    title: 'Luxury Family Apartment',
    city: 'Gurugram',
    locality: 'Golf Course Road',
    listingType: 'Buy',
    category: 'Apartment',
    price: '₹1.5 Crore',
    priceValue: 15000000,
    bedrooms: 3,
    area: '1,850 sq. ft.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
    isDemo: true,
  },
  {
    id: 2,
    title: 'Modern Independent House',
    city: 'Delhi',
    locality: 'Dwarka',
    listingType: 'Buy',
    category: 'Independent House',
    price: '₹2.4 Crore',
    priceValue: 24000000,
    bedrooms: 4,
    area: '2,400 sq. ft.',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
    isDemo: true,
  },
  {
    id: 3,
    title: 'Premium Rental Apartment',
    city: 'Noida',
    locality: 'Sector 150',
    listingType: 'Rent',
    category: 'Apartment',
    price: '₹35,000 / month',
    priceValue: 35000,
    bedrooms: 2,
    area: '1,200 sq. ft.',
    image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85',
    isDemo: true,
  },
  {
    id: 4,
    title: 'Commercial Office Space',
    city: 'Gurugram',
    locality: 'Cyber City',
    listingType: 'Rent',
    category: 'Commercial',
    price: '₹85,000 / month',
    priceValue: 85000,
    bedrooms: null,
    area: '1,500 sq. ft.',
    image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=85',
    isDemo: true,
  },
];

const propertyCategories = [
  {
    title: 'Apartments',
    value: 'Apartment',
    description: 'Thoughtfully selected apartments for modern living.',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85',
  },
  {
    title: 'Independent Houses',
    value: 'Independent House',
    description: 'Find a home with space and individuality.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85',
  },
  {
    title: 'Commercial Spaces',
    value: 'Commercial',
    description: 'Explore spaces for your next business move.',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85',
  },
  {
    title: 'Plots & Land',
    value: 'Plot / Land',
    description: 'Discover land and development opportunities.',
    image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=85',
  },
];

const locations = [
  {
    name: 'Gurugram',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=85',
  },
  {
    name: 'Delhi',
    image: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1000&q=85',
  },
  {
    name: 'Noida',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85',
  },
  {
    name: 'Greater Noida',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=85',
  },
  {
    name: 'Ghaziabad',
    image: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85',
  },
  {
    name: 'Faridabad',
    image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85',
  },
];

const budgetRanges = {
  'buy-under-50': [0, 5000000],
  'buy-50-100': [5000000, 10000000],
  'buy-100-300': [10000000, 30000000],
  'buy-above-300': [30000000, Infinity],
  'rent-under-50': [0, 50000],
  'rent-50-100': [50000, 100000],
  'rent-above-100': [100000, Infinity],
};

const fallbackImage =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85';

function formatPropertyType(type) {
  const types = {
    apartment: 'Apartment',
    independent_house: 'Independent House',
    commercial: 'Commercial',
    plot_land: 'Plot / Land',
  };

  return types[type] || type;
}

function formatPrice(price, period) {
  const amount = Number(price);

  if (!Number.isFinite(amount)) return 'Price on request';

  let formatted;

  if (amount >= 10000000) {
    formatted = `₹${(amount / 10000000).toFixed(2)} Crore`;
  } else if (amount >= 100000) {
    formatted = `₹${(amount / 100000).toFixed(2)} Lakh`;
  } else {
    formatted = `₹${amount.toLocaleString('en-IN')}`;
  }

  return period === 'monthly' ? `${formatted} / month` : formatted;
}

// Convert a database property into the homepage format.
function mapDatabaseProperty(row, image) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    city: row.city,
    locality: row.locality,
    listingType: row.listing_type === 'rent' ? 'Rent' : 'Buy',
    category: formatPropertyType(row.property_type),
    price: formatPrice(row.price, row.price_period),
    priceValue: Number(row.price),
    bedrooms: row.bedrooms,
    area: row.area_sqft
      ? `${Number(row.area_sqft).toLocaleString('en-IN')} sq. ft.`
      : 'Area not specified',
    image: image || fallbackImage,
    isDemo: false,
  };
}

function App() {
  // ADMIN PAGE
  if (window.location.pathname === '/admin') {
    return <Admin />;
  }

  // INDIVIDUAL PROPERTY DETAIL PAGE
  if (window.location.pathname === '/property') {
    return <PropertyDetail />;
  }

  const [filters, setFilters] = useState({
    listingType: 'Buy',
    location: '',
    propertyType: '',
    budget: '',
  });

  const [sortOrder, setSortOrder] = useState('newest');

  const [liveProperties, setLiveProperties] = useState([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [propertyLoadError, setPropertyLoadError] = useState('');

  // Fetch published properties and their images.
  useEffect(() => {
    let isMounted = true;

    async function fetchProperties() {
      setLoadingProperties(true);
      setPropertyLoadError('');

      try {
        const { data: propertyRows, error: propertyError } =
          await supabase
            .from('properties')
            .select('*')
            .eq('status', 'published')
            .order('created_at', { ascending: false });

        if (propertyError) throw propertyError;

        const rows = propertyRows || [];

        if (rows.length === 0) {
          if (isMounted) setLiveProperties([]);
          return;
        }

        const propertyIds = rows.map((property) => property.id);

        const { data: imageRows, error: imageError } =
          await supabase
            .from('property_images')
            .select('property_id, image_url, display_order')
            .in('property_id', propertyIds)
            .order('display_order', { ascending: true });

        if (imageError) throw imageError;

        // Select the first image for each property.
        const imageByProperty = new Map();

        (imageRows || []).forEach((imageRow) => {
          if (!imageByProperty.has(imageRow.property_id)) {
            imageByProperty.set(
              imageRow.property_id,
              imageRow.image_url
            );
          }
        });

        const mappedProperties = rows.map((row) =>
          mapDatabaseProperty(row, imageByProperty.get(row.id))
        );

        if (isMounted) {
          setLiveProperties(mappedProperties);
        }
      } catch (error) {
        console.error('Error fetching properties:', error);

        if (isMounted) {
          setPropertyLoadError(error.message);
        }
      } finally {
        if (isMounted) {
          setLoadingProperties(false);
        }
      }
    }

    fetchProperties();

    return () => {
      isMounted = false;
    };
  }, []);

  const usingSamples =
    !loadingProperties && liveProperties.length === 0;

  const propertiesToDisplay =
    liveProperties.length > 0
      ? liveProperties
      : loadingProperties
        ? []
        : sampleProperties;

  const filteredProperties = propertiesToDisplay.filter((property) => {
    const matchesListing =
      property.listingType === filters.listingType;

    const searchLocation = filters.location.trim().toLowerCase();

    const matchesLocation =
      !searchLocation ||
      `${property.city} ${property.locality}`
        .toLowerCase()
        .includes(searchLocation);

    const matchesCategory =
      !filters.propertyType ||
      property.category === filters.propertyType;

    const range = budgetRanges[filters.budget];

    const matchesBudget =
      !range ||
      (property.priceValue >= range[0] &&
        property.priceValue < range[1]);

    return (
      matchesListing &&
      matchesLocation &&
      matchesCategory &&
      matchesBudget
    );
  });

  const sortedProperties = [...filteredProperties].sort((a, b) => {
    if (sortOrder === 'price-low') return a.priceValue - b.priceValue;
    if (sortOrder === 'price-high') return b.priceValue - a.priceValue;
    if (sortOrder === 'title') return a.title.localeCompare(b.title);
    return 0;
  });

  function updateFilter(key, value) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function clearFilters() {
    setFilters({
      listingType: 'Buy',
      location: '',
      propertyType: '',
      budget: '',
    });
    setSortOrder('newest');
  }

  function scrollToProperties() {
    document.getElementById('properties')?.scrollIntoView({
      behavior: 'smooth',
    });
  }

  function chooseCategory(category) {
    setFilters((previous) => ({
      ...previous,
      propertyType: category,
    }));
    scrollToProperties();
  }

  function chooseLocation(city) {
    setFilters((previous) => ({
      ...previous,
      location: city,
    }));
    scrollToProperties();
  }

  function handleSearch(event) {
    event.preventDefault();
    scrollToProperties();
  }

  return (
    <div className="website">
      {/* NAVIGATION */}
      <header className="navbar">
        <a className="logo" href="#home" aria-label="BRICK home">
          BRICK<span>.</span>
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          <a href="#search" onClick={() => updateFilter('listingType', 'Buy')}>Buy</a>
          <a href="#search" onClick={() => updateFilter('listingType', 'Rent')}>Rent</a>
          <a href="#sell">Sell</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>

        <a href="#contact" className="nav-cta">
          Get in Touch <span>↗</span>
        </a>
      </header>

      <main>
        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-background"></div>

          <div className="hero-content">
            <p className="eyebrow hero-eyebrow">REAL ESTATE · DELHI NCR</p>

            <h1>
              Find a place
              <br />
              <em>that feels like yours.</em>
            </h1>

            <p className="hero-description">
              A considered approach to finding your next home, investment or
              commercial space.
            </p>

            <a href="#search" className="hero-link">
              Explore properties <span>↗</span>
            </a>
          </div>

          <div className="hero-caption">
            <span>01 — 04</span>
            <span>PROPERTY. PERSPECTIVE. POSSIBILITY.</span>
          </div>
        </section>

        {/* SEARCH */}
        <section className="search-section" id="search">
          <div className="search-heading">
            <div>
              <p className="eyebrow">YOUR NEXT MOVE STARTS HERE</p>
              <h2>Find your property</h2>
            </div>
            <p>Explore selected property options across Delhi NCR.</p>
          </div>

          <form className="search-panel" onSubmit={handleSearch}>
            <div className="search-field">
              <label htmlFor="listingType">I'm looking to</label>
              <select
                id="listingType"
                value={filters.listingType}
                onChange={(event) => {
                  setFilters((previous) => ({
                    ...previous,
                    listingType: event.target.value,
                    budget: '',
                  }));
                }}
              >
                <option value="Buy">Buy</option>
                <option value="Rent">Rent</option>
              </select>
            </div>

            <div className="search-field">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                type="text"
                placeholder="City or locality"
                value={filters.location}
                onChange={(event) => updateFilter('location', event.target.value)}
              />
            </div>

            <div className="search-field">
              <label htmlFor="propertyType">Property type</label>
              <select
                id="propertyType"
                value={filters.propertyType}
                onChange={(event) => updateFilter('propertyType', event.target.value)}
              >
                <option value="">All property types</option>
                <option value="Apartment">Apartment</option>
                <option value="Independent House">Independent House</option>
                <option value="Commercial">Commercial</option>
                <option value="Plot / Land">Plot / Land</option>
              </select>
            </div>

            <div className="search-field">
              <label htmlFor="budget">Your budget</label>
              <select
                id="budget"
                value={filters.budget}
                onChange={(event) => updateFilter('budget', event.target.value)}
              >
                <option value="">Any budget</option>
                {filters.listingType === 'Buy' ? (
                  <>
                    <option value="buy-under-50">Under ₹50 Lakh</option>
                    <option value="buy-50-100">₹50 Lakh – ₹1 Crore</option>
                    <option value="buy-100-300">₹1 – ₹3 Crore</option>
                    <option value="buy-above-300">Above ₹3 Crore</option>
                  </>
                ) : (
                  <>
                    <option value="rent-under-50">Under ₹50,000</option>
                    <option value="rent-50-100">₹50,000 – ₹1 Lakh</option>
                    <option value="rent-above-100">Above ₹1 Lakh</option>
                  </>
                )}
              </select>
            </div>

            <button type="submit" className="search-submit">
              Search <span>↗</span>
            </button>
          </form>
        </section>

        {/* CATEGORIES */}
        <section className="categories-section section-padding" id="categories">
          <div className="section-heading">
            <div>
              <p className="eyebrow">EXPLORE YOUR OPTIONS</p>
              <h2>Spaces for every <em>possibility.</em></h2>
            </div>
            <p>From a place to call home to a space to grow your business.</p>
          </div>

          <div className="category-grid">
            {propertyCategories.map((category, index) => (
              <button
                type="button"
                className="category-card"
                key={category.value}
                onClick={() => chooseCategory(category.value)}
              >
                <img src={category.image} alt="" loading="lazy" />
                <div className="category-overlay"></div>

                <div className="category-content">
                  <span className="category-number">0{index + 1}</span>
                  <h3>{category.title}</h3>
                  <p>{category.description}</p>
                  <span className="category-link">Explore category ↗</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* FEATURED PROPERTIES */}
        <section className="properties-section section-padding" id="properties">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A CLOSER LOOK</p>
              <h2>Selected <em>properties.</em></h2>
            </div>
            <div className="property-listing-controls">
              <label htmlFor="property-sort">Sort by</label>
              <select
                id="property-sort"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                style={{
                  width: '150px',
                  padding: '7px 8px',
                  border: '1px solid rgba(195, 161, 106, 0.45)',
                  borderRadius: '4px',
                  background: '#172A3A',
                  color: '#F6F4EF',
                  fontFamily: 'inherit',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                <option value="newest">Newest first</option>
                <option value="price-low">Price: Low to high</option>
                <option value="price-high">Price: High to low</option>
                <option value="title">Name: A to Z</option>
              </select>
              <button className="text-link" type="button" onClick={clearFilters}>
                Clear all filters ↗
              </button>
            </div>
          </div>

          <div className="active-filters">
            <span>{filters.listingType}</span>
            {filters.location && <span>{filters.location}</span>}
            {filters.propertyType && <span>{filters.propertyType}</span>}
            <span>{filteredProperties.length} results</span>
          </div>

          {loadingProperties && (
            <p className="property-data-notice">Loading published properties...</p>
          )}

          {propertyLoadError && (
            <p className="property-data-notice">
              We couldn't load live listings. Demonstration listings are shown
              instead.
            </p>
          )}

          {usingSamples && !propertyLoadError && (
            <p className="property-data-notice">
              Demonstration listings — these are not real properties.
            </p>
          )}

          {sortedProperties.length > 0 ? (
            <div className="property-grid">
              {sortedProperties.map((property) => (
                <article className="property-card" key={property.id}>
                  <a
                    href={
                      !property.isDemo && property.slug
                        ? `/property?slug=${encodeURIComponent(property.slug)}`
                        : undefined
                    }
                    className="property-card-link"
                    style={{
                      display: 'block',
                      color: 'inherit',
                      textDecoration: 'none',
                      cursor: !property.isDemo ? 'pointer' : 'default',
                    }}
                    onClick={(event) => {
                      if (property.isDemo || !property.slug) {
                        event.preventDefault();
                      }
                    }}
                  >
                    <div className="property-image">
                      <img
                        src={property.image || fallbackImage}
                        alt={`Property image for ${property.title}`}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.src = fallbackImage;
                        }}
                      />

                      <span className="property-type-badge">
                        {property.listingType}
                      </span>

                      {property.isDemo && (
                        <span className="sample-badge">Sample listing</span>
                      )}
                    </div>

                    <div className="property-details">
                      <p className="property-location">
                        {property.locality}, {property.city}
                      </p>
                      <h3>{property.title}</h3>
                      <p className="property-price">{property.price}</p>

                      <div className="property-meta">
                        {property.bedrooms !== null &&
                          property.bedrooms !== undefined && (
                            <span>{property.bedrooms} Bedrooms</span>
                          )}
                        <span>{property.area}</span>
                        <span>{property.category}</span>
                      </div>

                      {!property.isDemo && (
                        <span className="property-view-link">
                          View property details ↗
                        </span>
                      )}
                    </div>
                  </a>
                </article>
              ))}
            </div>
          ) : (
            !loadingProperties && (
              <div className="no-results">
                <p className="eyebrow">NO MATCHES JUST YET</p>
                <h3>Let's broaden the search.</h3>
                <p>Try another location, category or budget.</p>
                <button type="button" className="dark-button" onClick={clearFilters}>
                  Reset search
                </button>
              </div>
            )
          )}
        </section>

        {/* LOCATIONS */}
        <section className="locations-section section-padding" id="locations">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE NEIGHBOURHOOD MATTERS</p>
              <h2>Explore <em>Delhi NCR.</em></h2>
            </div>
            <p>Choose a location to explore matching properties.</p>
          </div>

          <div className="location-grid">
            {locations.map((location, index) => (
              <button
                type="button"
                className="location-card"
                key={location.name}
                onClick={() => chooseLocation(location.name)}
              >
                <img src={location.image} alt="" loading="lazy" />
                <span className="location-number">0{index + 1}</span>
                <span className="location-name">{location.name}</span>
                <span className="location-arrow">↗</span>
              </button>
            ))}
          </div>
        </section>

        {/* ABOUT */}
        <section className="about-section section-padding" id="about">
          <div className="about-intro">
            <p className="eyebrow">THE BRICK PERSPECTIVE</p>
            <h2>
              Property decisions deserve
              <em> a more thoughtful approach.</em>
            </h2>
          </div>

          <div className="about-details">
            <p>
              Finding the right property is about more than the address. It is
              about understanding your needs, exploring the possibilities and
              making an informed decision.
            </p>
            <p>
              BRICK aims to make that journey clearer through thoughtful
              property discovery and personal assistance.
            </p>
          </div>

          <div className="values-grid">
            <div className="value-item">
              <span>01</span>
              <h3>Considered choices</h3>
              <p>Explore property options across different categories.</p>
            </div>
            <div className="value-item">
              <span>02</span>
              <h3>Local perspective</h3>
              <p>Discover opportunities across Delhi NCR.</p>
            </div>
            <div className="value-item">
              <span>03</span>
              <h3>Personal assistance</h3>
              <p>Get support while exploring your property options.</p>
            </div>
            <div className="value-item">
              <span>04</span>
              <h3>Clear information</h3>
              <p>Understand property details before making an enquiry.</p>
            </div>
          </div>
        </section>

        {/* SELL PROPERTY CTA */}
        <section className="sell-section" id="sell">
          <div className="sell-content">
            <p className="eyebrow">FOR PROPERTY OWNERS</p>
            <h2>Have a property <em>worth discovering?</em></h2>
            <p>
              Speak with BRICK about listing your residential, commercial or
              land property.
            </p>
            <a href="#contact" className="gold-button">
              Discuss your property <span>↗</span>
            </a>
          </div>
          <div className="sell-decoration">B.</div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer" id="contact">
        <div className="footer-main">
          <div className="footer-brand">
            <a href="#home" className="logo footer-logo">
              BRICK<span>.</span>
            </a>
            <p>
              Thoughtful property discovery. A clearer way to find your place
              across Delhi NCR.
            </p>
          </div>

          <div className="footer-column">
            <h3>Explore</h3>
            <a href="#properties">Buy property</a>
            <a href="#properties">Rent property</a>
            <a href="#categories">Categories</a>
            <a href="#sell">List a property</a>
          </div>

          <div className="footer-column">
            <h3>Discover</h3>
            <a href="#locations">Locations</a>
            <a href="#about">About BRICK</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="footer-column footer-contact">
            <h3>Get in touch</h3>
            <p>Delhi NCR, India</p>
            <a href="tel:+918168024546" aria-label="Call BRICK at +91 81680 24546">
              +91 81680 24546
            </a>
            <a
              href="https://wa.me/918168024546"
              target="_blank"
              rel="noreferrer"
              aria-label="Chat with BRICK on WhatsApp"
            >
              WhatsApp us ↗
            </a>
            <a href="mailto:Abhishekgujjarr0002@gmail.com">
              Abhishekgujjarr0002@gmail.com
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} BRICK. All rights reserved.</p>
          <p>Property. Perspective. Possibility.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
