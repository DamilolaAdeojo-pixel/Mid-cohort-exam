import { useEffect, useRef, useState } from "react";

const BUSINESS_TYPES = [
  "Digital Marketing Agency",
  "E-commerce Brand",
  "Technology Startup",
  "Health & Wellness",
  "Real Estate",
  "Education",
  "Hospitality",
  "Local Service Business"
];

const WHATSAPP_NUMBER = "2348000000000";
const CONTACT_EMAIL = "hello@brandlaunch.example";

const starterSite = {
  name: "Northstar Growth Collective",
  description:
    "A strategy-led marketing partner helping ambitious brands sharpen their message, attract qualified leads, and turn attention into steady revenue growth.",
  services: [
    "Brand Positioning Strategy",
    "Search & Social Campaign Management",
    "Conversion-Focused Website Copy",
    "Lead Nurture Email Sequences"
  ],
  cta: {
    whatsapp:
      "Hello Northstar Growth Collective, I would like to explore a marketing plan for my business.",
    email:
      "Hello Northstar Growth Collective, I am interested in discussing your digital marketing services and next steps.",
    formMessage:
      "Thanks for reaching out. We would love to learn about your goals and prepare a tailored marketing roadmap."
  }
};

function buildWhatsAppLink(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function buildEmailLink(site) {
  const subject = `${site.name} Inquiry`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(site.cta.email)}`;
}

function App() {
  const [description, setDescription] = useState("");
  const [businessType, setBusinessType] = useState("Digital Marketing Agency");
  const [siteContent, setSiteContent] = useState(starterSite);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    message: starterSite.cta.formMessage
  });

  const previewRef = useRef(null);

  useEffect(() => {
    document.title = `${siteContent.name} | AI Website Generator`;
  }, [siteContent]);

  useEffect(() => {
    setContactForm((current) => ({
      ...current,
      message: siteContent.cta.formMessage
    }));
  }, [siteContent]);

  useEffect(() => {
    if (hasGenerated && previewRef.current) {
      previewRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [hasGenerated, siteContent]);

  async function handleGenerate(event) {
    event.preventDefault();
    const trimmedDescription = description.trim();

    if (!trimmedDescription) {
      setError("Please describe the business before generating the website.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          description: trimmedDescription,
          businessType
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to generate website content right now.");
      }

      setSiteContent(data);
      setHasGenerated(true);
    } catch (requestError) {
      setError(requestError.message || "Something went wrong while generating the website.");
    } finally {
      setLoading(false);
    }
  }

  function handleContactChange(event) {
    const { name, value } = event.target;
    setContactForm((current) => ({
      ...current,
      [name]: value
    }));
  }

  function handleContactSubmit(event) {
    event.preventDefault();

    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      window.alert("Please complete the contact form before submitting.");
      return;
    }

    window.alert(`Message sent successfully. ${siteContent.cta.formMessage}`);
    setContactForm({
      name: "",
      email: "",
      message: siteContent.cta.formMessage
    });
  }

  return (
    <div className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="topbar">
        <div>
          <p className="eyebrow">AI Digital Marketing Website Generator</p>
          <h1>Generate a polished agency-style landing page from one idea.</h1>
        </div>
        <a className="ghost-link" href="#contact">
          Contact Section
        </a>
      </header>

      <main className="layout">
        <section className="generator-panel">
          <div className="panel-copy">
            <p className="eyebrow">Brief Builder</p>
            <h2>Turn a rough business concept into client-ready website copy.</h2>
            <p>
              Describe the business, choose its type, and generate a clear brand story,
              service offers, and conversion-ready calls to action.
            </p>
          </div>

          <form className="generator-form" onSubmit={handleGenerate}>
            <label className="field">
              <span>Describe the business</span>
              <textarea
                name="description"
                placeholder="Example: A premium digital marketing agency helping fashion brands scale through paid ads, email campaigns, and conversion-focused strategy."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={6}
              />
            </label>

            <label className="field">
              <span>Business type</span>
              <select
                name="businessType"
                value={businessType}
                onChange={(event) => setBusinessType(event.target.value)}
              >
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <button className="primary-button" type="submit" disabled={loading}>
              {loading ? "Generating Website..." : "Generate Website"}
            </button>

            {error ? <p className="error-banner">{error}</p> : null}
          </form>
        </section>

        <section className="site-preview" ref={previewRef}>
          <section className="hero-card">
            <div className="hero-copy">
              <p className="eyebrow">Generated Brand</p>
              <h2>{siteContent.name}</h2>
              <p className="hero-description">{siteContent.description}</p>
            </div>

            <div className="hero-actions">
              <a
                className="primary-button"
                href={buildWhatsAppLink(siteContent.cta.whatsapp)}
                target="_blank"
                rel="noreferrer"
              >
                Chat on WhatsApp
              </a>
              <a className="secondary-button" href={buildEmailLink(siteContent)}>
                Send Email
              </a>
              <a className="ghost-button" href="#contact">
                Contact Us
              </a>
            </div>
          </section>

          <section className="content-section">
            <div className="section-heading">
              <p className="eyebrow">Services</p>
              <h3>What this business can offer</h3>
            </div>

            <div className="services-grid">
              {siteContent.services.map((service, index) => (
                <article className="service-card" key={`${service}-${index}`}>
                  <span className="service-index">0{index + 1}</span>
                  <h4>{service}</h4>
                  <p>
                    Built to communicate value clearly, support trust, and move prospects
                    closer to a confident buying decision.
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="content-section contact-grid" id="contact">
            <div className="contact-card">
              <p className="eyebrow">Direct Contact</p>
              <h3>Meet prospects where they already are.</h3>
              <p>
                Use the generated prompts below to start conversations quickly on
                WhatsApp or email.
              </p>

              <div className="contact-links">
                <a
                  className="primary-button"
                  href={buildWhatsAppLink(siteContent.cta.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp Button
                </a>
                <a className="secondary-button" href={buildEmailLink(siteContent)}>
                  Email Button
                </a>
              </div>

              <div className="message-preview">
                <h4>WhatsApp message</h4>
                <p>{siteContent.cta.whatsapp}</p>
              </div>

              <div className="message-preview">
                <h4>Email text</h4>
                <p>{siteContent.cta.email}</p>
              </div>
            </div>

            <form className="contact-form" onSubmit={handleContactSubmit}>
              <p className="eyebrow">Contact Form</p>
              <h3>Start the conversation</h3>

              <label className="field">
                <span>Your name</span>
                <input
                  type="text"
                  name="name"
                  value={contactForm.name}
                  onChange={handleContactChange}
                  placeholder="Jane Doe"
                />
              </label>

              <label className="field">
                <span>Email address</span>
                <input
                  type="email"
                  name="email"
                  value={contactForm.email}
                  onChange={handleContactChange}
                  placeholder="jane@example.com"
                />
              </label>

              <label className="field">
                <span>Message</span>
                <textarea
                  name="message"
                  rows={6}
                  value={contactForm.message}
                  onChange={handleContactChange}
                />
              </label>

              <button className="primary-button" type="submit">
                Send Contact Message
              </button>
            </form>
          </section>
        </section>
      </main>
    </div>
  );
}

export default App;
