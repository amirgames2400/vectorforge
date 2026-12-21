import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Bug,
  Check,
  Clock,
  Copy,
  Heart,
  Lightbulb,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, buttonClass } from '@/components/common/Button';
import { Notice } from '@/components/common/primitives';
import { SupportWallets } from '@/components/common/SupportWallets';
import { useToast } from '@/contexts/ToastContext';
import { useSeo } from '@/hooks/useSeo';
import { copyToClipboard } from '@/utils/clipboard';
import { CONTACT_EMAIL } from '@/config/support';

const TOPICS = [
  { value: 'general', label: 'General question' },
  { value: 'bug', label: 'Bug report' },
  { value: 'feature', label: 'Feature request' },
  { value: 'privacy', label: 'Privacy or security' },
  { value: 'other', label: 'Something else' },
];

const HELP_CARDS = [
  {
    icon: MessageSquare,
    title: 'Questions about a tool',
    text: 'Check the documentation first — most answers about presets, exports, and limits are there.',
    link: { to: '/docs', label: 'Browse the docs' },
  },
  {
    icon: Bug,
    title: 'Found a bug?',
    text: 'Include the browser you use, the file size, and what you expected to happen. Do not attach confidential artwork unless you are comfortable emailing it.',
    link: null,
  },
  {
    icon: Lightbulb,
    title: 'Have an idea?',
    text: 'Feature requests are welcome. Tell us which workflow is slow today and what a better version looks like.',
    link: null,
  },
];

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function ContactPage() {
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [preparedLink, setPreparedLink] = useState<string | null>(null);

  useSeo({
    title: 'Contact — Questions, Bug Reports, and Feedback',
    description:
      'Get in touch about VectorForge. This site has no contact backend: the form prepares an email in your own mail app so your message is never stored on a server.',
    path: '/contact',
  });

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim()) next.name = 'Please tell us your name.';
    if (!email.trim()) next.email = 'An email address is required so we can reply.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address, such as name@example.com.';
    if (message.trim().length < 10) next.message = 'Please add a little more detail (at least 10 characters).';
    return next;
  };

  const buildMailto = () => {
    const topicLabel = TOPICS.find((item) => item.value === topic)?.label ?? 'General question';
    const subject = `[VectorForge] ${topicLabel}`;
    const body = `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}\n`;
    return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setPreparedLink(null);
      return;
    }
    const link = buildMailto();
    setPreparedLink(link);
    window.location.href = link;
    toast.info('Your email app should open with the message prefilled.', 'Draft ready');
  };

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(CONTACT_EMAIL);
    if (ok) toast.success(`${CONTACT_EMAIL} copied to clipboard.`);
    else toast.error('Could not copy the address. Select it manually instead.');
  };

  const handleCopyMessage = async () => {
    const ok = await copyToClipboard(`To: ${CONTACT_EMAIL}\nSubject: ${TOPICS.find((item) => item.value === topic)?.label ?? 'General question'}\n\n${message}`);
    if (ok) toast.success('Message text copied to clipboard.');
    else toast.error('Could not copy the message.');
  };

  const fillTemplate = (template: 'bug' | 'feature') => {
    if (template === 'bug') {
      setTopic('bug');
      setMessage(
        'What happened:\n\n\nWhat I expected:\n\n\nSteps to reproduce:\n1. \n2. \n3. \n\nBrowser and version:\n\nFile size (do not paste confidential content):\n',
      );
    } else {
      setTopic('feature');
      setMessage('The workflow I am trying to improve:\n\n\nWhat I would like to see:\n\n\n');
    }
    setErrors({});
    setPreparedLink(null);
  };

  return (
    <>
      <section className="page-hero page-hero--contact">
        <div className="container page-hero__inner">
          <div className="page-hero__copy">
            <span className="eyebrow">
              <Mail size={14} aria-hidden="true" />
              Contact
            </span>
            <h1 className="page-hero__title">Get in touch</h1>
            <p className="page-hero__lead">
              Questions, bug reports, and ideas are all welcome. Because VectorForge has no backend, the
              form below composes an email in your own mail app — nothing is submitted to or stored on a
              server.
            </p>
            <div className="contact-email-row">
              <a href={`mailto:${CONTACT_EMAIL}`} className="contact-email mono">
                {CONTACT_EMAIL}
              </a>
              <Button variant="secondary" size="sm" icon={Copy} onClick={handleCopyEmail}>
                Copy address
              </Button>
            </div>
            <p className="field__hint">
              <Clock size={13} aria-hidden="true" /> Replies usually go out within two business days.
              Prefer crypto? Optional tip addresses are listed below.
            </p>
          </div>
          <div className="page-hero__aside">
            <div className="aside-fact">
              <ShieldCheck size={18} aria-hidden="true" />
              <div>
                <strong>No server, no stored messages</strong>
                <span>This page only opens a mailto: link in your email client.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--flush-top">
        <div className="container contact-layout">
          <div className="panel contact-form-panel">
            <div className="panel__head">
              <h2 className="panel__title">Send a message</h2>
              <span className="field__hint">All fields except topic are required</span>
            </div>
            <div className="panel__body">
              <form
                className="contact-form"
                onSubmit={handleSubmit}
                noValidate
                aria-label="Contact form"
              >
                <div className="form-row">
                  <div className="field">
                    <label className="field__label" htmlFor="contact-name">
                      Your name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      className="input"
                      autoComplete="name"
                      placeholder="Alex Rivera"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      required
                    />
                    {errors.name ? (
                      <span className="field__error" id="contact-name-error" role="alert">
                        {errors.name}
                      </span>
                    ) : null}
                  </div>
                  <div className="field">
                    <label className="field__label" htmlFor="contact-email">
                      Email address
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      className="input"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'contact-email-error' : undefined}
                      required
                    />
                    {errors.email ? (
                      <span className="field__error" id="contact-email-error" role="alert">
                        {errors.email}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="field">
                  <label className="field__label" htmlFor="contact-topic">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    name="topic"
                    className="select"
                    value={topic}
                    onChange={(event) => {
                      setTopic(event.target.value);
                      setPreparedLink(null);
                    }}
                  >
                    {TOPICS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <div className="field__label-row">
                    <label className="field__label" htmlFor="contact-message">
                      Message
                    </label>
                    <span className="field__hint">{message.trim().length} characters</span>
                  </div>
                  <textarea
                    id="contact-message"
                    name="message"
                    className="textarea"
                    rows={8}
                    placeholder="Tell us what you are trying to do, what happened, and which tool you were using."
                    value={message}
                    onChange={(event) => {
                      setMessage(event.target.value);
                      if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                      setPreparedLink(null);
                    }}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : 'contact-message-hint'}
                    required
                  />
                  {errors.message ? (
                    <span className="field__error" id="contact-message-error" role="alert">
                      {errors.message}
                    </span>
                  ) : (
                    <span className="field__hint" id="contact-message-hint">
                      Do not include passwords or confidential client artwork. If you need to share a
                      sample SVG, describe its structure or paste only the relevant snippet.
                    </span>
                  )}
                </div>

                {preparedLink ? (
                  <Notice
                    tone="success"
                    icon={<Check size={18} />}
                    title="Your email draft is ready"
                  >
                    If your mail app did not open,{' '}
                    <a href={preparedLink} className="text-link">
                      open the draft again
                    </a>{' '}
                    or email <span className="mono">{CONTACT_EMAIL}</span> directly.{" "}
                    <button type="button" className="link-btn" onClick={handleCopyMessage}>
                      Copy message text
                    </button>
                  </Notice>
                ) : null}

                <div className="contact-form__actions">
                  <Button type="submit" variant="primary" size="lg" icon={Send}>
                    Open email draft
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setName('');
                      setEmail('');
                      setTopic('general');
                      setMessage('');
                      setErrors({});
                      setPreparedLink(null);
                    }}
                  >
                    Clear form
                  </Button>
                  <span className="field__hint contact-form__note">
                    This opens your default email app with the subject and message prefilled.
                  </span>
                </div>
              </form>
            </div>
          </div>

          <aside className="contact-aside">
            {HELP_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="contact-card">
                  <span className="contact-card__icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h2 className="contact-card__title">{card.title}</h2>
                    <p className="contact-card__text">{card.text}</p>
                    {card.link ? (
                      <Link to={card.link.to} className="text-link">
                        {card.link.label}
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                </div>
              );
            })}
            <div className="contact-card contact-card--templates">
              <h2 className="contact-card__title">Start from a template</h2>
              <p className="contact-card__text">Pre-fill the message with the details we usually need.</p>
              <div className="contact-card__buttons">
                <Button variant="secondary" size="sm" icon={Bug} onClick={() => fillTemplate('bug')}>
                  Bug report template
                </Button>
                <Button variant="secondary" size="sm" icon={Lightbulb} onClick={() => fillTemplate('feature')}>
                  Feature request template
                </Button>
              </div>
            </div>
            <div className="contact-card contact-card--quiet">
              <h2 className="contact-card__title">Prefer reading first?</h2>
              <p className="contact-card__text">
                The documentation covers every tool, plan limits, security, and troubleshooting.
              </p>
              <Link to="/docs" className={buttonClass({ variant: 'secondary', size: 'sm' })}>
                Open documentation
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="section section--alt" id="support">
        <div className="container">
          <div className="section-head section-head--center">
            <span className="eyebrow eyebrow--center">
              <Heart size={14} aria-hidden="true" />
              Support VectorForge
            </span>
            <h2 className="section-head__title">Help keep the tools free and online</h2>
            <p className="section-head__text">
              VectorForge has no server and no required subscription. If you would like to support
              hosting and future development, you can send a voluntary crypto tip below. Tips are
              optional and do not unlock Pro features or create an account.
            </p>
          </div>
          <SupportWallets />
          <p className="support-wallets__disclaimer">
            Crypto transfers are irreversible. Double-check the address and the network in your wallet
            before sending, and never send an asset on a network not listed above.
          </p>
        </div>
      </section>
    </>
  );
}
