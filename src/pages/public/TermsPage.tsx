import { ArrowRight, FileCheck2, Gavel, Scale, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSeo } from '@/hooks/useSeo';
import { CONTACT_EMAIL } from '@/config/support';
import { PRO_BILLING_DAYS, PRO_PRICE } from '@/config/plans';

export function TermsPage() {
  useSeo({
    title: 'Terms of Use — VectorForge',
    description:
      'The terms that apply when you use VectorForge: licence, acceptable use, local processing, plans and payments, disclaimers, and liability.',
    path: '/terms',
  });

  return (
    <>
      <section className="page-hero page-hero--compact">
        <div className="container container--narrow">
          <span className="eyebrow">
            <Scale size={14} aria-hidden="true" />
            Legal
          </span>
          <h1 className="page-hero__title">Terms of use</h1>
          <p className="page-hero__lead">
            Plain-language terms for using VectorForge. By using the app, you agree to these terms.
          </p>
          <p className="legal-updated">Last updated: December 2026</p>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container container--narrow legal-layout">
          <nav className="legal-toc" aria-label="On this page">
            <span className="legal-toc__title">On this page</span>
            <a href="#service">1. The service</a>
            <a href="#licence">2. Licence and content</a>
            <a href="#acceptable-use">3. Acceptable use</a>
            <a href="#files">4. Your files and results</a>
            <a href="#plans">5. Plans and pricing</a>
            <a href="#availability">6. Availability and changes</a>
            <a href="#disclaimer">7. Disclaimers</a>
            <a href="#liability">8. Limitation of liability</a>
            <a href="#termination">9. Termination</a>
            <a href="#law">10. Governing law</a>
            <a href="#contact-terms">11. Contact</a>
          </nav>

          <div className="legal-body prose">
            <section id="service" className="legal-section">
              <div className="legal-section__head">
                <FileCheck2 size={18} aria-hidden="true" />
                <h2>1. The service</h2>
              </div>
              <p>
                VectorForge provides browser-based tools for working with Scalable Vector Graphics (SVG)
                files, including optimization, previewing, sprite sheet generation, color editing, raster
                conversion, and inspection. The application runs locally in your browser. We do not
                provide a server for storing or processing your files.
              </p>
            </section>

            <section id="licence" className="legal-section">
              <div className="legal-section__head">
                <ShieldCheck size={18} aria-hidden="true" />
                <h2>2. Licence and content</h2>
              </div>
              <p>
                Subject to these terms, you may use VectorForge for personal and commercial work. You
                keep all rights to the SVG files you open and to the results you generate. We claim no
                ownership or licence over your artwork or exports.
              </p>
              <p>
                The VectorForge name, interface design, documentation text, and application code are
                protected by applicable intellectual property laws. You may not resell or redistribute
                the application itself as a competing product without permission.
              </p>
            </section>

            <section id="acceptable-use" className="legal-section">
              <div className="legal-section__head">
                <Gavel size={18} aria-hidden="true" />
                <h2>3. Acceptable use</h2>
              </div>
              <p>You agree not to:</p>
              <ul>
                <li>use VectorForge to process files you do not have the right to handle;</li>
                <li>attempt to disrupt, overload, or interfere with the app or its hosting;</li>
                <li>remove or bypass attribution or licence notices in a redistributed copy;</li>
                <li>
                  submit a false payment claim, a transaction hash you do not control, or abuse a payment
                  or refund process;
                </li>
                <li>use the app in violation of any applicable law or regulation.</li>
              </ul>
              <p>
                VectorForge sanitizes SVG files before rendering or conversion, but you remain
                responsible for reviewing outputs before publishing or distributing them.
              </p>
            </section>

            <section id="files" className="legal-section">
              <div className="legal-section__head">
                <ShieldCheck size={18} aria-hidden="true" />
                <h2>4. Your files and results</h2>
              </div>
              <p>
                Files are validated, sanitized, and processed on your device, and downloads are saved
                directly to your device. You are responsible for keeping backups of original files.
                Optimization, color replacement, rasterization, and sanitization can change or remove
                content; always review results before relying on them. Browser storage (such as recent
                files) can be cleared by you or by your browser at any time.
              </p>
            </section>

            <section id="plans" className="legal-section">
              <div className="legal-section__head">
                <Scale size={18} aria-hidden="true" />
                <h2>5. Plans, pricing, and payments</h2>
              </div>
              <p>
                VectorForge offers a Free plan and a Pro plan. All six tools work on Free without an
                account. Pro is a one-time purchase that adds {PRO_BILLING_DAYS} days of access for
                US${PRO_PRICE.toFixed(2)} (or the equivalent shown at checkout). It does not renew
                automatically. Buying again extends access by {PRO_BILLING_DAYS} days from the later of
                the current time or your existing expiry. Accounts and payments are available only when
                the site operator has connected the optional billing backend; otherwise Pro cannot be
                purchased or unlocked locally and remains locked on the Free plan.
              </p>
              <p>
                Payments can be made through Zarinpal (Iranian bank cards; Pro activates automatically
                after Zarinpal confirms the payment) or in crypto such as USDT on Ethereum (ERC-20), ETH,
                or BTC (Pro activates after a manual on-chain review). Crypto amounts are measured in the
                US-dollar equivalent at the time of payment; you are responsible for sending the correct
                asset on the correct network and for network fees. Crypto transfers are irreversible.
                Payment requests that cannot be verified may be rejected, and Pro is not granted until a
                payment is verified or approved. If a verified payment was not credited because of a
                technical error, contact support with the transaction hash or Zarinpal reference and we
                will correct it.
              </p>
              <p>
                Optional crypto tips: the site may publish crypto wallet addresses for voluntary support.
                Any tip is voluntary, does not unlock Pro, does not create a subscription, and is
                non-refundable except where required by applicable law. Crypto transfers are irreversible
                — always verify the address and network before sending. Never share a seed phrase or
                private key with anyone.
              </p>
            </section>

            <section id="availability" className="legal-section">
              <div className="legal-section__head">
                <FileCheck2 size={18} aria-hidden="true" />
                <h2>6. Availability and changes</h2>
              </div>
              <p>
                VectorForge is provided as a static web application. We may update, change, or
                discontinue features at any time. Because processing happens in your browser, the app
                requires a modern browser with support for the File API, Blob URLs, localStorage, and
                the HTML Canvas API. We do not guarantee that every SVG feature (for example, certain
                filters, fonts, or animations) will render or convert identically in every browser.
              </p>
            </section>

            <section id="disclaimer" className="legal-section">
              <div className="legal-section__head">
                <ShieldCheck size={18} aria-hidden="true" />
                <h2>7. Disclaimers</h2>
              </div>
              <p>
                VectorForge is provided “as is” and “as available”, without warranties of any kind,
                express or implied, including merchantability, fitness for a particular purpose, and
                non-infringement. The SVG sanitizer reduces common risks but is not a guarantee that
                every file is safe or that every output meets a particular accessibility or compliance
                standard. The accessibility audit is a practical checklist, not a certification.
              </p>
            </section>

            <section id="liability" className="legal-section">
              <div className="legal-section__head">
                <Scale size={18} aria-hidden="true" />
                <h2>8. Limitation of liability</h2>
              </div>
              <p>
                To the fullest extent permitted by law, VectorForge and its contributors will not be
                liable for any indirect, incidental, special, consequential, or punitive damages, or for
                any loss of data, artwork, profits, or business opportunities arising from your use of
                or inability to use the app. Because VectorForge is provided free of charge in this
                build, its total liability to you is limited to the greater of the amount you paid for
                the app (zero) or the minimum amount required by applicable law.
              </p>
            </section>

            <section id="termination" className="legal-section">
              <div className="legal-section__head">
                <Gavel size={18} aria-hidden="true" />
                <h2>9. Termination</h2>
              </div>
              <p>
                You may stop using VectorForge at any time and clear its local data in Settings or your
                browser. We may suspend or discontinue the app. The sections on intellectual property,
                disclaimers, limitation of liability, and governing law survive termination.
              </p>
            </section>

            <section id="law" className="legal-section">
              <div className="legal-section__head">
                <Scale size={18} aria-hidden="true" />
                <h2>10. Governing law</h2>
              </div>
              <p>
                These terms are governed by the laws applicable at the operator’s principal place of
                business, without regard to conflict-of-law rules. Nothing in these terms limits
                mandatory consumer rights you have under the law of your country of residence.
              </p>
            </section>

            <section id="contact-terms" className="legal-section">
              <div className="legal-section__head">
                <FileCheck2 size={18} aria-hidden="true" />
                <h2>11. Contact</h2>
              </div>
              <p>
                Questions about these terms can be sent through the{' '}
                <Link to="/contact" className="text-link">
                  contact page
                </Link>{' '}
                or by email to{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-link">
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </section>

            <div className="legal-footer">
              <Link to="/privacy" className="text-link">
                Read the privacy policy
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link to="/docs/plans" className="text-link">
                How plans work
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
