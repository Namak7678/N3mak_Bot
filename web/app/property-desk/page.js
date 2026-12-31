"use client";

import { useState } from "react";

const styles = {
  page: { minHeight: "100vh", background: "#071528", color: "#f8fafc", fontFamily: "Arial, sans-serif" },
  wrap: { maxWidth: 1080, margin: "0 auto", padding: "32px 22px 72px" },
  nav: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", paddingBottom: 44 },
  brand: { color: "#5eead4", fontWeight: 900, letterSpacing: 2, fontSize: 14 },
  pill: { display: "inline-block", border: "1px solid #285e67", borderRadius: 999, padding: "7px 12px", color: "#99f6e4", fontSize: 12 },
  hero: { maxWidth: 790, padding: "36px 0 52px" },
  h1: { fontSize: "clamp(38px, 7vw, 68px)", lineHeight: 1.04, letterSpacing: -2, margin: "22px 0" },
  lead: { color: "#cbd5e1", fontSize: 19, lineHeight: 1.7, maxWidth: 700 },
  cta: { display: "inline-block", background: "#5eead4", color: "#06201e", padding: "15px 22px", borderRadius: 10, fontWeight: 800, textDecoration: "none", marginTop: 16 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, margin: "28px 0 52px" },
  card: { background: "#0d2038", border: "1px solid #203c57", borderRadius: 16, padding: 22 },
  h2: { fontSize: 27, margin: "0 0 14px" },
  muted: { color: "#b7c5d5", lineHeight: 1.7 },
  footer: { borderTop: "1px solid #203c57", paddingTop: 24, color: "#94a3b8", fontSize: 13, lineHeight: 1.7 },
};

export default function PropertyDeskPage() {
  const [language, setLanguage] = useState("de");
  const de = language === "de";
  const email = "n3mak.team@proton.me";
  const subject = encodeURIComponent("N3mak AI Property Desk — Pilotgespräch");
  const body = encodeURIComponent("Guten Tag N3mak Team,\n\nwir möchten den 14-tägigen N3mak AI Property Desk Validierungspilot zum Festpreis von 149 EUR besprechen.\n\nUnternehmen:\nAnsprechpartner:\nTelefon:\n\nMit freundlichen Grüßen");
  const mailto = `mailto:${email}?subject=${subject}&body=${body}`;
  const features = de
    ? [
        ["Anfragen strukturiert erfassen", "Mieteranliegen über einen klaren Eingang sammeln und nach Anliegen sortieren."],
        ["Schadensmeldungen vorsortieren", "Dringlichkeit und fehlende Angaben sichtbar machen, bevor ein Vorgang weitergeleitet wird."],
        ["Mehrsprachige Erstkommunikation", "Erste Antworten und Rückfragen in Deutsch, Englisch oder Arabisch vorbereiten."],
        ["Mitarbeiter behalten die Kontrolle", "Sensible und dringende Fälle werden an Ihr Team eskaliert. Keine automatische Entscheidung über Notfälle."],
      ]
    : [
        ["Structured request intake", "Collect tenant requests through one clear entry point and classify them by topic."],
        ["Triage maintenance reports", "Surface urgency and missing information before a case is routed to staff."],
        ["Multilingual first response", "Prepare first replies and follow-up questions in German, English or Arabic."],
        ["Your team stays in control", "Sensitive and urgent cases are escalated to your staff. No automated emergency decisions."],
      ];
  return (
    <main lang={de ? "de" : "en"} dir="ltr" style={styles.page}>
      <div style={styles.wrap}>
        <nav style={styles.nav}>
          <div style={styles.brand}>N3MAK · AI BUSINESS AUTOMATION</div>
          <button onClick={() => setLanguage(de ? "en" : "de")} style={{ background: "transparent", color: "#e2e8f0", border: "1px solid #36536d", borderRadius: 9, padding: "9px 13px", cursor: "pointer" }}>
            {de ? "English" : "Deutsch"}
          </button>
        </nav>
        <section style={styles.hero}>
          <span style={styles.pill}>{de ? "PILOTPROGRAMM FÜR HAUSVERWALTUNGEN" : "PILOT PROGRAM FOR PROPERTY MANAGERS"}</span>
          <h1 style={styles.h1}>{de ? "Weniger manuelle Mieterkommunikation. Mehr Überblick über jeden Vorgang." : "Less manual tenant communication. Clearer visibility across every case."}</h1>
          <p style={styles.lead}>{de
            ? "N3mak AI Property Desk ist ein kontrollierter KI-Service für die strukturierte Aufnahme, Vorsortierung und Weiterleitung wiederkehrender Mieteranfragen."
            : "N3mak AI Property Desk is a controlled AI service for structured intake, triage and routing of recurring tenant requests."}</p>
          <a style={styles.cta} href={mailto}>{de ? "Pilotgespräch anfragen" : "Request a pilot discussion"} →</a>
          <p style={{ ...styles.muted, fontSize: 13, marginTop: 12 }}>{de ? "14 Tage · einmalig 149 € · klar begrenzter Validierungspilot" : "14 days · one-time €149 · clearly scoped validation pilot"}</p>
        </section>
        <section>
          <h2 style={styles.h2}>{de ? "Ein klarer Ablauf statt zusätzlicher Komplexität" : "A clear workflow, not another layer of complexity"}</h2>
          <div style={styles.grid}>
            {features.map(([title, description], index) => (
              <article key={title} style={styles.card}>
                <div style={{ color: "#5eead4", fontWeight: 900, fontSize: 13, marginBottom: 14 }}>0{index + 1}</div>
                <h3 style={{ fontSize: 19, margin: "0 0 9px" }}>{title}</h3>
                <p style={{ ...styles.muted, margin: 0 }}>{description}</p>
              </article>
            ))}
          </div>
        </section>
        <section style={styles.grid}>\n          <article style={{ ...styles.card, borderColor: "#2c6970" }}>\n            <h2 style={styles.h2}>{de ? "Pilotpaket — 149 € einmalig" : "Pilot package — €149 one-time"}</h2>\n            <p style={styles.muted}>{de ? "14-tägige Validierung eines einzelnen Mieteranfrage-Prozesses." : "14-day validation of one tenant-request workflow."}</p>\n            <ul style={styles.muted}>\n              <li>{de ? "Ein abgegrenzter Anfrageprozess" : "One defined request workflow"}</li>\n              <li>{de ? "Bis zu 25 anonymisierte Beispielanfragen" : "Up to 25 anonymised sample requests"}</li>\n              <li>{de ? "KI-gestützte Antwortentwürfe mit menschlicher Prüfung" : "AI-assisted reply drafts with human review"}</li>\n              <li>{de ? "Abschlussbericht mit Empfehlungen" : "Final findings and recommendations"}</li>\n            </ul>\n          </article>\n          <article style={styles.card}>\n            <h2 style={styles.h2}>{de ? "Klare Pilotgrenzen" : "Clear pilot boundaries"}</h2>\n            <p style={styles.muted}>{de ? "Der Pilot ist eine betreute Validierung mit Beispieldaten oder freigegebenen anonymisierten Fällen. Keine Live-Integration, keine Verarbeitung echter Mieterdaten und keine garantierten Einsparungen sind enthalten. Eine produktive Einführung wird separat geplant und angeboten." : "This is a supervised validation using sample data or approved anonymised cases. It does not include live integrations, processing real tenant data or guaranteed savings. Any production rollout is scoped and quoted separately."}</p>\n          </article>\n        </section>\n        <section style={{ ...styles.card, borderColor: "#2c6970", marginBottom: 44 }}>
          <h2 style={styles.h2}>{de ? "So starten wir den Pilot" : "How the pilot starts"}</h2>
          <ol style={{ ...styles.muted, paddingLeft: 22 }}>
            <li>{de ? "Wir wählen gemeinsam einen klar abgegrenzten Anfrageprozess." : "We select one clearly defined request workflow together."}</li>
            <li>{de ? "Wir testen mit Beispieldaten oder freigegebenen, anonymisierten Fällen." : "We test with sample data or approved, anonymised cases."}</li>
            <li>{de ? "Sie prüfen Qualität, Eskalationen und Zeitersparnis vor jeder Einführung." : "You review quality, escalations and time savings before any rollout."}</li>
          </ol>
          <a style={styles.cta} href={mailto}>{de ? "Pilotprozess besprechen" : "Discuss a pilot workflow"} →</a>
        </section>
        <footer style={styles.footer}>
          <strong style={{ color: "#e2e8f0" }}>N3mak — AI Business Automation</strong><br />
          {email}<br />
          {de
            ? "Hinweis: Dies ist ein Pilotangebot. Es werden keine Integrationen, Reaktionszeiten oder Einsparungen garantiert, bevor Umfang und technische Voraussetzungen geprüft wurden."
            : "Note: This is a pilot proposal. No integrations, response times or savings are guaranteed before scope and technical requirements are reviewed."}
        </footer>
      </div>
    </main>
  );
}
