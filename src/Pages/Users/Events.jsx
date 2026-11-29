
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock3,
  MapPin,
  ArrowUpRight,
  Search,
  Heart,
  Users,
  Church,
  Music2,
  HandHeart,
} from "lucide-react";
import { supabase } from "../../supabaseClient";
import "./Events.css";

const categories = [
  "All Events",
  "Worship",
  "Prayer",
  "Youth",
  "Outreach",
  "Fellowship",
];

const categoryIcons = {
  Worship: Church,
  Prayer: Heart,
  Youth: Users,
  Outreach: HandHeart,
  Fellowship: Users,
};

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=1400&q=90";

function formatEventDate(dateString) {
  if (!dateString) {
    return { day: "--", month: "", full: "Date to be announced" };
  }

  const date = new Date(`${dateString}T12:00:00`);

  return {
    day: date.toLocaleDateString("en-US", { day: "2-digit" }),
    month: date.toLocaleDateString("en-US", { month: "short" }),
    full: date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
  };
}

export default function Events() {
  const [events, setEvents] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All Events");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchEvents() {
      setLoading(true);
      setError("");

      const { data, error: fetchError } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: true });

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
        setEvents([]);
      } else {
        setEvents(
          (data || []).map((event) => ({
            ...event,
            date: event.event_date,
            time: event.time || "",
            location: event.location || "",
            image: event.image || "",
            description: event.description || "",
            featured: Boolean(event.featured),
          })),
        );
      }

      setLoading(false);
    }

    fetchEvents();

    // Update the public page when database events change.
    const channel = supabase
      .channel("public-events-page")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "events",
        },
        () => fetchEvents(),
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const upcomingEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return events
      .filter((event) => {
        if (!event.date) return false;
        return new Date(`${event.date}T00:00:00`) >= today;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events]);

  const filteredEvents = upcomingEvents.filter((event) => {
    const matchesCategory =
      activeCategory === "All Events" ||
      event.category === activeCategory;

    const search = searchTerm.toLowerCase().trim();

    const matchesSearch =
      (event.title || "").toLowerCase().includes(search) ||
      (event.description || "").toLowerCase().includes(search) ||
      (event.location || "").toLowerCase().includes(search);

    return matchesCategory && matchesSearch;
  });

  const featuredEvent =
    upcomingEvents.find((event) => event.featured) ||
    upcomingEvents[0];

  return (
    <main className="events-page">
      {/* PAGE HERO */}
      <section className="events-hero">
        <div className="events-hero-pattern" />

        <div className="events-hero-content">
          <span className="events-eyebrow">
            <span />
            CONNECT · GROW · CELEBRATE
          </span>

          <h1>
            Life Is Better
            <br />
            <em>Together.</em>
          </h1>

          <p>
            Discover upcoming gatherings, worship experiences, and
            opportunities to connect with the Grace Love church family.
          </p>

          <a href="#upcoming-events" className="events-hero-button">
            Explore Events
            <ArrowUpRight size={18} />
          </a>

          <div className="events-hero-note">
            <CalendarDays size={17} />
            <span>MAKE ROOM FOR WHAT MATTERS</span>
          </div>
        </div>

        <div className="events-hero-visual">
          <img
            src={HERO_IMAGE}
            alt="Church community gathered for worship"
          />

          <div className="events-hero-image-shade" />

          <div className="events-hero-photo-caption">
            <span className="events-caption-icon">GL</span>
            <div>
              <strong>Gather in His Presence</strong>
              <span>THERE IS A PLACE FOR YOU HERE</span>
            </div>
          </div>

          <div className="events-hero-floating">
            <span className="events-floating-star">✦</span>
            <div>
              <strong>Faith. Hope. Community.</strong>
              <span>Growing together in God's love</span>
            </div>
          </div>

          <span className="events-hero-gold-frame" />
        </div>
      </section>

      {/* FEATURED EVENT */}
      {featuredEvent && (
        <section className="events-featured-section">
          <div className="events-section-heading">
            <div>
              <span className="events-section-eyebrow">
                SOMETHING SPECIAL
              </span>
              <h2>Featured Event</h2>
            </div>

            <span className="events-heading-decoration">✦</span>
          </div>

          <article className="events-featured-card">
            <div className="events-featured-image">
              {featuredEvent.image && (
                <img
                  src={featuredEvent.image}
                  alt={featuredEvent.title}
                />
              )}

              <span className="events-featured-badge">
                <span />
                FEATURED
              </span>
            </div>

            <div className="events-featured-content">
              <span className="events-category-label">
                {featuredEvent.category}
              </span>

              <h3>{featuredEvent.title}</h3>

              <p>{featuredEvent.description}</p>

              <div className="events-featured-details">
                <span>
                  <CalendarDays size={17} />
                  {formatEventDate(featuredEvent.date).full}
                </span>

                <span>
                  <Clock3 size={17} />
                  {featuredEvent.time}
                </span>

                <span>
                  <MapPin size={17} />
                  {featuredEvent.location}
                </span>
              </div>

              <button
                type="button"
                className="events-primary-button"
                onClick={() => setSelectedEvent(featuredEvent)}
              >
                Event Details
                <ArrowUpRight size={17} />
              </button>
            </div>
          </article>
        </section>
      )}

      {/* UPCOMING EVENTS */}
      <section
        className="events-list-section"
        id="upcoming-events"
      >
        <div className="events-section-heading events-list-heading">
          <div>
            <span className="events-section-eyebrow">
              MARK YOUR CALENDAR
            </span>
            <h2>Upcoming Events</h2>
            <p>
              Find your next opportunity to worship, connect, and serve.
            </p>
          </div>

          <span className="events-heading-decoration">✦</span>
        </div>

        <div className="events-filters">
          <div className="events-category-filters">
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={
                  activeCategory === category ? "active" : ""
                }
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <label className="events-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </label>
        </div>

        {loading ? (
          <div className="events-empty">
            <CalendarDays size={34} />
            <h3>Loading events...</h3>
            <p>Please wait while we load the latest events.</p>
          </div>
        ) : error ? (
          <div className="events-empty">
            <CalendarDays size={34} />
            <h3>Unable to load events</h3>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
            >
              Try Again
            </button>
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="events-grid">
            {filteredEvents.map((event) => {
              const eventDate = formatEventDate(event.date);
              const EventIcon =
                categoryIcons[event.category] || Music2;

              return (
                <article className="events-card" key={event.id}>
                  <div className="events-card-image">
                    {event.image && (
                      <img src={event.image} alt={event.title} />
                    )}

                    <div className="events-date-badge">
                      <strong>{eventDate.day}</strong>
                      <span>{eventDate.month}</span>
                    </div>

                    <span className="events-card-category">
                      <EventIcon size={13} />
                      {event.category}
                    </span>
                  </div>

                  <div className="events-card-content">
                    <span className="events-card-full-date">
                      <CalendarDays size={14} />
                      {eventDate.full}
                    </span>

                    <h3>{event.title}</h3>

                    <p>{event.description}</p>

                    <div className="events-card-meta">
                      <span>
                        <Clock3 size={15} />
                        {event.time}
                      </span>

                      <span>
                        <MapPin size={15} />
                        {event.location}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="events-card-link"
                      onClick={() => setSelectedEvent(event)}
                    >
                      View Event Details
                      <ArrowUpRight size={17} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="events-empty">
            <CalendarDays size={34} />
            <h3>No events found</h3>
            <p>
              Try another category or search term to discover more events.
            </p>

            <button
              type="button"
              onClick={() => {
                setActiveCategory("All Events");
                setSearchTerm("");
              }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>

      {/* INVITATION BANNER */}
      <section className="events-invitation">
        <div className="events-invitation-icon">
          <Heart size={27} />
        </div>

        <div className="events-invitation-text">
          <span>YOU HAVE A PLACE HERE</span>
          <h2>We would love to see you.</h2>
          <p>
            Whether it is your first visit or you have been with us for
            years, there is always room for you in our church family.
          </p>
        </div>

        <Link to="/visit" className="events-invitation-button">
          Plan Your Visit
          <ArrowUpRight size={18} />
        </Link>
      </section>

      {/* EVENT DETAILS MODAL */}
      {selectedEvent && (
        <div
          className="events-modal-backdrop"
          onClick={() => setSelectedEvent(null)}
        >
          <section
            className="events-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="events-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="events-modal-close"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close event details"
            >
              ×
            </button>

            {selectedEvent.image && (
              <img
                className="events-modal-image"
                src={selectedEvent.image}
                alt={selectedEvent.title}
              />
            )}

            <div className="events-modal-content">
              <span className="events-category-label">
                {selectedEvent.category}
              </span>

              <h2 id="events-modal-title">
                {selectedEvent.title}
              </h2>

              <p>{selectedEvent.description}</p>

              <div className="events-featured-details">
                <span>
                  <CalendarDays size={17} />
                  {formatEventDate(selectedEvent.date).full}
                </span>

                <span>
                  <Clock3 size={17} />
                  {selectedEvent.time}
                </span>

                <span>
                  <MapPin size={17} />
                  {selectedEvent.location}
                </span>
              </div>

              <Link
                to="/visit"
                className="events-primary-button events-modal-visit"
              >
                Plan Your Visit
                <ArrowUpRight size={17} />
              </Link>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
