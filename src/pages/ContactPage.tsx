import { type FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import { BlurReveal } from '../components/motion/BlurReveal';
import { XIcon } from '../components/icons/XIcon';
import { usePageMeta } from '../hooks/usePageMeta';

interface FormState {
  name: string;
  email: string;
  topic: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

const initialForm: FormState = {
  name: '',
  email: '',
  topic: 'General Inquiry',
  message: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPage() {
  usePageMeta(
    'Contact — AxiomMap',
    'Get in touch with the AxiomMap team regarding questions, research workflows, or platform feedback.'
  );

  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedData, setSubmittedData] = useState<FormState | null>(null);

  const validate = (values: FormState): FormErrors => {
    const nextErrors: FormErrors = {};
    if (values.name.trim().length < 2) {
      nextErrors.name = 'Please enter your name (at least 2 characters).';
    }
    if (!EMAIL_PATTERN.test(values.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (values.message.trim().length < 15) {
      nextErrors.message =
        'Please share at least 15 characters so we understand your inquiry.';
    }
    return nextErrors;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmittedData({
      name: form.name.trim(),
      email: form.email.trim(),
      topic: form.topic,
      message: form.message.trim(),
    });
    setForm(initialForm);
  };

  return (
    <div className="bg-black text-white pt-28 sm:pt-32 pb-24">
      <section className="relative px-6 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.16)_0%,_transparent_68%)] pointer-events-none" />

        <div className="relative z-10 max-w-6xl mx-auto">
          <BlurReveal className="mb-14">
            <p className="text-sky-300/80 text-xs sm:text-sm tracking-widest uppercase mb-5">
              Contact
            </p>
            <h1
              className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white tracking-tight leading-[1.02] mb-6"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              Start a{' '}
              <em className="italic text-white/65">conversation.</em>
            </h1>
            <p className="text-white/65 text-base sm:text-lg leading-relaxed max-w-2xl">
              Have a question about AxiomMap, research source integrations, or
              ideas for connected discovery? Send a message below.
            </p>
          </BlurReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10">
            {/* Contact Form */}
            <BlurReveal delay={0.08} className="lg:col-span-7">
              <div className="liquid-glass rounded-3xl p-6 sm:p-9 bg-white/[0.015]">
                {submittedData ? (
                  <div className="py-6 space-y-6">
                    <div className="inline-flex items-center gap-3 text-sky-300">
                      <CheckCircle2 className="w-7 h-7" />
                      <span className="text-xs uppercase tracking-widest">
                        Message Validated &amp; Recorded
                      </span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl text-white tracking-tight">
                      Thank you, {submittedData.name}.
                    </h2>
                    <p className="text-white/65 text-sm sm:text-base leading-relaxed">
                      Your message under{' '}
                      <span className="text-white">{submittedData.topic}</span>{' '}
                      has been validated in the interface. Connect your backend
                      or form service endpoint to deliver submissions in
                      production.
                    </p>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-2 text-xs text-white/60">
                      <p>
                        <span className="text-white/40">Reply email:</span>{' '}
                        {submittedData.email}
                      </p>
                      <p>
                        <span className="text-white/40">Message:</span>{' '}
                        {submittedData.message}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSubmittedData(null)}
                      className="bg-white text-black rounded-full px-6 py-2.5 text-sm font-medium hover:bg-white/90 transition-colors"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label
                          htmlFor="contact-name"
                          className="block text-xs uppercase tracking-widest text-white/50"
                        >
                          Full Name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          value={form.name}
                          onChange={(event) => {
                            setForm({ ...form, name: event.target.value });
                            if (errors.name)
                              setErrors({ ...errors, name: undefined });
                          }}
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={
                            errors.name ? 'contact-name-error' : undefined
                          }
                          placeholder="Your name"
                          className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                        />
                        {errors.name && (
                          <p
                            id="contact-name-error"
                            role="alert"
                            className="text-xs text-sky-300"
                          >
                            {errors.name}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor="contact-email"
                          className="block text-xs uppercase tracking-widest text-white/50"
                        >
                          Email Address
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          value={form.email}
                          onChange={(event) => {
                            setForm({ ...form, email: event.target.value });
                            if (errors.email)
                              setErrors({ ...errors, email: undefined });
                          }}
                          aria-invalid={Boolean(errors.email)}
                          aria-describedby={
                            errors.email ? 'contact-email-error' : undefined
                          }
                          placeholder="you@example.com"
                          className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60"
                        />
                        {errors.email && (
                          <p
                            id="contact-email-error"
                            role="alert"
                            className="text-xs text-sky-300"
                          >
                            {errors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="contact-topic"
                        className="block text-xs uppercase tracking-widest text-white/50"
                      >
                        Topic
                      </label>
                      <select
                        id="contact-topic"
                        value={form.topic}
                        onChange={(event) =>
                          setForm({ ...form, topic: event.target.value })
                        }
                        className="w-full rounded-2xl bg-black/80 border border-white/15 px-4 py-3 text-sm text-white focus:outline-none focus:border-sky-400/60"
                      >
                        <option value="General Inquiry">General Inquiry</option>
                        <option value="Research Platform Feedback">
                          Research Platform Feedback
                        </option>
                        <option value="Feature Suggestion">
                          Feature Suggestion
                        </option>
                        <option value="Technical Question">
                          Technical Question
                        </option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="contact-message"
                          className="block text-xs uppercase tracking-widest text-white/50"
                        >
                          Message
                        </label>
                        <span className="text-[11px] text-white/35">
                          {form.message.trim().length} characters
                        </span>
                      </div>
                      <textarea
                        id="contact-message"
                        rows={5}
                        value={form.message}
                        onChange={(event) => {
                          setForm({ ...form, message: event.target.value });
                          if (errors.message)
                            setErrors({ ...errors, message: undefined });
                        }}
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={
                          errors.message ? 'contact-message-error' : undefined
                        }
                        placeholder="Tell us what you are exploring or how we can help..."
                        className="w-full rounded-2xl bg-black/70 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-sky-400/60 resize-y"
                      />
                      {errors.message && (
                        <p
                          id="contact-message-error"
                          role="alert"
                          className="text-xs text-sky-300"
                        >
                          {errors.message}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <button
                        type="submit"
                        className="bg-white text-black rounded-full px-8 py-3 text-sm font-medium hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2"
                      >
                        <span>Send Message</span>
                        <Send className="w-4 h-4" />
                      </button>
                      <p className="text-xs text-white/40">
                        Client-side validation active · Ready for backend
                        endpoint
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </BlurReveal>

            {/* Contact Information */}
            <BlurReveal delay={0.14} className="lg:col-span-5 space-y-6">
              <div className="liquid-glass rounded-3xl p-6 sm:p-8 bg-white/[0.015] space-y-6">
                <div>
                  <p className="text-xs uppercase tracking-widest text-white/40 mb-2">
                    Contact Details
                  </p>
                  <h2 className="text-xl text-white font-medium">
                    Reach Us Directly
                  </h2>
                  <p className="text-xs text-white/50 mt-1.5 leading-relaxed">
                    Connect with us by email or send a message using the form
                    during our availability hours.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-start gap-3.5">
                    <div className="liquid-glass rounded-xl p-2.5 text-sky-300 shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-widest text-white/40">
                        Email
                      </p>
                      <a
                        href="mailto:01.mabhusubhani@gmail.com"
                        className="text-sm text-white/85 hover:text-sky-300 transition-colors mt-0.5 inline-block break-all"
                      >
                        01.mabhusubhani@gmail.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="liquid-glass rounded-xl p-2.5 text-sky-300 shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-widest text-white/40">
                        Location
                      </p>
                      <p className="text-sm text-white/85 mt-0.5">
                        Yelahanka, Bengaluru, 560064, Karnataka, India
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="liquid-glass rounded-xl p-2.5 text-sky-300 shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-widest text-white/40">
                        Availability
                      </p>
                      <p className="text-sm text-white/85 mt-0.5">
                        5:00 PM – 11:00 PM IST
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-white/10">
                  <p className="text-xs uppercase tracking-widest text-white/40 mb-3">
                    Channels
                  </p>
                  <div className="flex items-center gap-3">
                    <a
                      href="https://github.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="AxiomMap on GitHub"
                      className="liquid-glass rounded-full p-3 text-white/80 hover:text-white hover:bg-white/5 transition-all"
                    >
                      <Github className="w-4 h-4" />
                    </a>
                    <a
                      href="https://linkedin.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="AxiomMap on LinkedIn"
                      className="liquid-glass rounded-full p-3 text-white/80 hover:text-white hover:bg-white/5 transition-all"
                    >
                      <Linkedin className="w-4 h-4" />
                    </a>
                    <a
                      href="https://x.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="AxiomMap on X"
                      className="liquid-glass rounded-full p-3 text-white/80 hover:text-white hover:bg-white/5 transition-all"
                    >
                      <XIcon className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            </BlurReveal>
          </div>
        </div>
      </section>
    </div>
  );
}
