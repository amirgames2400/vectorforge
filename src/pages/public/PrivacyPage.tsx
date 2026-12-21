import { ArrowRight, Database, EyeOff, Lock, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSeo } from '@/hooks/useSeo';
import { useAuthOptional } from '@/contexts/AuthContext';
import { CONTACT_EMAIL } from '@/config/support';

const STORAGE_KEYS = [
  {
    key: 'vf.settings.v1',
    stores: 'Theme (dark or light), checkerboard, auto-optimize, and save-recent-files preferences.',
    why: 'Remembers your workspace preferences between visits.',
  },
  {
    key: 'vf.recent.v1',
    stores: 'Up to 8 recently opened valid SVG files, including filename, size, and SVG source text; capped at roughly 320,000 characters total.',
    why: 'Lets you reopen files from the dashboard. You can disable this in Settings or clear it at any time.',
  },
];

export function PrivacyPage() {
  const auth = useAuthOptional();
  const accountsEnabled = auth?.configured ?? false;

  useSeo({
    title: 'Privacy Policy — Local-First by Design',
    description:
      'VectorForge processes files entirely in your browser. Read what stays on your device, what is stored in localStorage, and what this site does not collect.',
    path: '/privacy',
  });

  return (
    <>
      <section className="page-hero page-hero--compact">
        <div className="container container--narrow">
          <span className="eyebrow">
            <ShieldCheck size={14} aria-hidden="true" />
            Legal
          </span>
          <h1 className="page-hero__title">Privacy policy</h1>
          <p className="page-hero__lead">
            The short version: your SVG files are processed in your browser, and VectorForge does not
            operate a server that receives them. This page explains the details.
          </p>
          <p className="legal-updated">Last updated: December 2026</p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container container--narrow legal-layout">
          <nav className="legal-toc" aria-label="On this page">
            <span className="legal-toc__title">On this page</span>
            <a href="#overview">Overview</a>
            <a href="#files">Your files</a>
            <a href="#local-storage">Local storage</a>
            <a href="#analytics">Analytics, cookies, and third parties</a>
            <a href="#plan">Free plan and Pro access</a>
            <a href="#contact-data">Email and contact</a>
            <a href="#hosting">Hosting</a>
            <a href="#rights">Your choices and rights</a>
            <a href="#changes">Changes to this policy</a>
          </nav>

          <div className="legal-body prose">
            <section id="overview" className="legal-section">
              <div className="legal-section__head">
                <EyeOff size={18} aria-hidden="true" />
                <h2>1. Overview</h2>
              </div>
              <p>
                VectorForge is a client-side web application (“the app”). When you open, optimize,
                preview, recolor, convert, or inspect SVG files, that processing happens locally in your
                browser using the File API, the DOM parser, the HTML Canvas API, and bundled JavaScript
                libraries. No SVG file or workspace content is ever uploaded to a server.
              </p>
              <p>
                Accounts and payments are optional and only exist when the site operator has connected a
                Supabase project for this deployment. Without that configuration the app is a pure static
                site with no backend, database, or account system. When accounts are enabled, section 5
                explains exactly what is stored.
              </p>
            </section>

            <section id="files" className="legal-section">
              <div className="legal-section__head">
                <Lock size={18} aria-hidden="true" />
                <h2>2. Your files</h2>
              </div>
              <p>
                Files you add to the workspace never leave your device as part of VectorForge’s
                processing. They are read into browser memory, sanitized, processed, and offered for
                download. VectorForge does not upload them, does not store them in any cloud service,
                and cannot access them from another device.
              </p>
              <ul>
                <li>
                  <strong>Session workspace:</strong> files added from the dashboard or tools stay in
                  memory for the current browser tab. They are cleared when the tab or page is closed.
                </li>
                <li>
                  <strong>Recent files:</strong> if “Save recent files” is on (the default), up to eight
                  valid SVGs are saved in your browser’s localStorage so you can reopen them later on
                  this device. They are never transmitted. Turn the setting off or clear recent files in
                  Settings, or clear site data in your browser.
                </li>
                <li>
                  <strong>Downloads:</strong> exports are generated in the browser and saved directly to
                  your device.
                </li>
              </ul>
            </section>

            <section id="local-storage" className="legal-section">
              <div className="legal-section__head">
                <Database size={18} aria-hidden="true" />
                <h2>3. Information stored on your device</h2>
              </div>
              <p>
                VectorForge uses browser localStorage — not cookies — for a small number of preferences.
                These values stay on your device and are readable only by this site in this browser
                profile.
              </p>
              <div className="table-scroll legal-table-wrap">
                <table className="data-table data-table--wrap">
                  <thead>
                    <tr>
                      <th scope="col">Key</th>
                      <th scope="col">What it stores</th>
                      <th scope="col">Why</th>
                    </tr>
                  </thead>
                  <tbody>
                    {STORAGE_KEYS.map((entry) => (
                      <tr key={entry.key}>
                        <td>
                          <code>{entry.key}</code>
                        </td>
                        <td>{entry.stores}</td>
                        <td>{entry.why}</td>
                      </tr>
                    ))}
                    {accountsEnabled ? (
                      <>
                        <tr>
                          <td>
                            <code>vf.auth.v1</code>
                          </td>
                          <td>Your Supabase sign-in session token and email, if you choose to sign in.</td>
                          <td>Keeps you signed in across visits. Never stored unless you sign in.</td>
                        </tr>
                        <tr>
                          <td>
                            <code>vf.zarinpal.callback</code>
                          </td>
                          <td>
                            A temporary Zarinpal payment authority while a returning payment waits for
                            sign-in.
                          </td>
                          <td>Lets the billing page finish verifying your payment after sign-in.</td>
                        </tr>
                      </>
                    ) : null}
                  </tbody>
                </table>
              </div>
              <p>
                You can clear these values at any time using the buttons in Settings, or by clearing site
                data for this origin in your browser. If storage is blocked (for example in strict
                private browsing modes), the app continues to work for the current session without
                persistence.
              </p>
            </section>

            <section id="analytics" className="legal-section">
              <div className="legal-section__head">
                <EyeOff size={18} aria-hidden="true" />
                <h2>4. Analytics, cookies, and third parties</h2>
              </div>
              <p>
                This build includes no analytics service, no advertising network, no social media pixels,
                and no third-party request for fonts or icons. Fonts (Inter and JetBrains Mono) and all
                scripts are bundled with the app. No cookie consent banner is needed because no tracking
                cookies are set.
              </p>
              {accountsEnabled ? (
                <p>
                  When you choose to sign in or pay, the app talks directly to Supabase (authentication
                  and database) and, if you pay with Zarinpal, to Zarinpal’s payment gateway. If you pay
                  with crypto, your transaction is recorded on a public blockchain. These providers
                  process data under their own privacy policies.
                </p>
              ) : null}
              <p>
                If you follow an external link or open a <code>mailto:</code> link, the destination site
                or your email provider applies its own privacy policy.
              </p>
            </section>

            <section id="plan" className="legal-section">
              <div className="legal-section__head">
                <ShieldCheck size={18} aria-hidden="true" />
                <h2>5. Free plan and Pro access</h2>
              </div>
              {accountsEnabled ? (
                <>
                  <p>
                    Creating an account is optional: every tool works on the Free plan without signing
                    in. If you sign in, Supabase Auth stores your email address and sends a one-time
                    sign-in link (or handles Google sign-in if enabled). A row in our profiles table
                    stores only your user id, email, plan (<code>free</code> or <code>pro</code>), plan
                    expiry time, and plan source. The browser never stores your plan; it is read from
                    the server after sign-in and cannot be edited by the browser.
                  </p>
                  <p>
                    If you buy Pro, we store a payment request containing your email, the payment method
                    (Zarinpal or crypto), the amount, plan length, status, and — for crypto — the public
                    transaction hash you submit. For Zarinpal we store the payment authority and
                    reference number, not your card details; card details are entered only on Zarinpal’s
                    site. Payment records may be kept where needed for accounting and fraud prevention.
                    SVG files are never part of any account or payment record.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Pro features are gated in this build. No billing provider is connected, so Pro cannot
                    be purchased or enabled locally, and no plan flag is stored in your browser. Pro
                    sections stay blurred and inactive on the Free plan. No payment information is
                    collected, processed, or stored.
                  </p>
                  <p>
                    Accounts and payments can be enabled by the site operator later by connecting a
                    Supabase project. If that happens, this policy will be updated before any account or
                    payment details are collected.
                  </p>
                </>
              )}
              <p>
                Optional crypto tips: wallet addresses shown on the Pricing and Contact pages are public
                blockchain addresses. Sending a tip is voluntary and does not unlock Pro. Crypto
                transactions are processed on public blockchains and are visible to anyone; VectorForge
                does not receive your name, email address, or card details from a transfer, and cannot
                reverse a transaction. The same applies to Pro payments made in crypto: the transfer is
                public and irreversible.
              </p>
            </section>

            <section id="contact-data" className="legal-section">
              <div className="legal-section__head">
                <Mail size={18} aria-hidden="true" />
                <h2>6. Email and contact</h2>
              </div>
              <p>
                The contact page does not submit data to a server. It builds a <code>mailto:</code> link
                so your own email application can send a message. If you choose to email us, your email
                provider and ours process the message under their own terms. Please do not send
                confidential artwork or personal data you do not want handled by email.
              </p>
            </section>

            <section id="hosting" className="legal-section">
              <div className="legal-section__head">
                <Database size={18} aria-hidden="true" />
                <h2>7. Hosting and server logs</h2>
              </div>
              <p>
                If you access VectorForge on a hosted website, the hosting provider may automatically
                receive standard technical information that any web request carries, such as IP address,
                browser user agent, requested URL, and timestamp, in server logs used for security and
                operations. The VectorForge application itself does not send your files or workspace
                contents in network requests.
              </p>
            </section>

            <section id="rights" className="legal-section">
              <div className="legal-section__head">
                <Trash2 size={18} aria-hidden="true" />
                <h2>8. Your choices and rights</h2>
              </div>
              <ul>
                <li>Turn off “Save recent files” in Settings to stop new recent files from being stored.</li>
                <li>Clear recent files or workspace files from Settings or the dashboard at any time.</li>
                <li>Clear all VectorForge data by clearing site data for this origin in your browser.</li>
                <li>
                  {accountsEnabled ? (
                    <>
                      Your SVG files are never sent to our servers. If you have an account, you can ask
                      us to export or delete your account row (email and plan entitlement) and related
                      payment-request records by emailing{' '}
                      <a href={`mailto:${CONTACT_EMAIL}`} className="text-link">
                        {CONTACT_EMAIL}
                      </a>{' '}
                      from the address you signed up with. Records we must keep for accounting or fraud
                      prevention are kept only as long as required.
                    </>
                  ) : (
                    <>
                      Because this build has no accounts and no server-side copy of your files, there is
                      no server-side profile to request, export, or delete. If accounts are enabled for
                      this deployment later, you will be able to request export or deletion of your
                      account data by email.
                    </>
                  )}
                </li>
              </ul>
              <p>
                Depending on where you live, data protection laws such as the GDPR or CCPA may give you
                rights over personal data. Questions can be sent to{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-link">
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>

            <section id="changes" className="legal-section">
              <div className="legal-section__head">
                <ShieldCheck size={18} aria-hidden="true" />
                <h2>9. Changes to this policy</h2>
              </div>
              <p>
                If we change how account or payment data is handled — for example by adding a new payment
                provider or optional cloud sync — this policy will be updated before those changes take
                effect, and the “Last updated” date above will change.
              </p>
            </section>

            <div className="legal-footer">
              <Link to="/terms" className="text-link">
                Read the terms of use
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link to="/docs/privacy-security" className="text-link">
                How SVG sanitization works
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
