'use client';

import { useRef, useState, ChangeEvent, FormEvent } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Copy, Check, Mail } from 'lucide-react';
import { socialLinks } from './socialLinks';
import { sendContactEmail } from '../app/actions/contact';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

function LetsTalk() {
  const phrase = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const words = phrase.current!.querySelectorAll('[data-word]');
      const split = SplitText.create(words, { type: 'chars', tag: 'span' });
      const box = words[1].parentElement!;
      // Keep the full phrase in the layout while the caret moves between letters.
      gsap.set([...split.chars, box], { opacity: 0 });
      const typing = gsap.timeline({
        scrollTrigger: { trigger: phrase.current, start: 'top 90%', toggleActions: 'play none none reset' },
      });
      split.chars.forEach((char, i) => {
        if (char === words[1].firstElementChild) {
          typing.set(box, { opacity: 1 }, '+=0.12');
        }
        typing.set(char, { opacity: 1, boxShadow: '2px 0 currentColor' }, i === 0 ? 0.05 : '>')
          .set(char, { boxShadow: 'none' }, i === split.chars.length - 1 ? '+=0.35' : '+=0.1');
      });
      return () => split.revert();
    });
    return () => media.revert();
  }, { scope: phrase });

  return (
    <span ref={phrase} className="inline-block whitespace-nowrap">
      <span data-word>Let&apos;s</span>{' '}
      <span className="inline-block border-4 border-black px-3 py-1 bg-white relative">
        <span data-word>talk</span>
        <span className="absolute inset-0 border-4 border-black translate-x-2 translate-y-2 bg-white -z-10" />
      </span>
    </span>
  );
}

interface ContactFormData {
  name: string;
  email: string;
  website: string;
  message: string;
}

interface StatusFeedback {
  type: 'success' | 'error';
  message: string;
}

const Contact = () => {
  const [formData, setFormData] = useState<ContactFormData>({
    name: '',
    email: '',
    website: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [status, setStatus] = useState<StatusFeedback | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText('izzanathmar.m@gmail.com');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy email:', err);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatus(null);

    try {
      const result = await sendContactEmail(formData);
      if (result.success) {
        setStatus({ type: 'success', message: result.message });
        setFormData({ name: '', email: '', website: '', message: '' });
      } else {
        setStatus({ type: 'error', message: result.message });
      }
    } catch {
      setStatus({
        type: 'error',
        message: 'Something went wrong. Please try again or reach out directly via email.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="flex scroll-mt-20 sm:scroll-mt-28 bg-white flex-col gap-12 px-4 py-10 md:px-6 md:flex-row md:items-start lg:px-24 lg:py-16"
    >
      <div className="flex flex-col-reverse md:flex-row items-start justify-between gap-12 w-full">
        {/* Form Column */}
        <div className="w-full md:w-1/2 max-w-lg">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Honeypot field - traps automated bots silently */}
            <div
              className="hidden"
              aria-hidden="true"
              style={{ display: 'none' }}
            >
              <label htmlFor="website">Website</label>
              <input
                id="website"
                type="text"
                name="website"
                value={formData.website}
                onChange={handleInputChange}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div>
              <label
                htmlFor="name"
                className="block text-xs font-bold uppercase tracking-wider text-black mb-2"
              >
                Name
              </label>
              <input
                id="name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Your name"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
                className="w-full border-2 border-black rounded-xl px-4 py-3.5 text-p2 bg-white focus:border-black transition-all shadow-[0px_3px_0px_0px_rgba(0,0,0,1)]"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-xs font-bold uppercase tracking-wider text-black mb-2"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="you@domain.com"
                autoComplete="email"
                maxLength={254}
                required
                className="w-full border-2 border-black rounded-xl px-4 py-3.5 text-p2 bg-white focus:border-black transition-all shadow-[0px_3px_0px_0px_rgba(0,0,0,1)]"
              />
            </div>

            <div>
              <label
                htmlFor="message"
                className="block text-xs font-bold uppercase tracking-wider text-black mb-2"
              >
                Message
              </label>
              <textarea
                data-lenis-prevent
                id="message"
                name="message"
                value={formData.message}
                onChange={handleInputChange}
                placeholder="How can I help you?"
                rows={5}
                minLength={5}
                maxLength={5000}
                required
                className="w-full border-2 border-black rounded-xl px-4 py-3.5 text-p2 bg-white focus:border-black transition-all resize-vertical shadow-[0px_3px_0px_0px_rgba(0,0,0,1)]"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              {socialLinks.map(({ href, label, path }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="p-3 border-2 border-black rounded-xl flex items-center justify-center text-black bg-white shadow-[0px_5px_0px_0px_rgba(0,0,0,1)] hover:shadow-[0px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[3px] transition-all duration-200"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d={path} />
                  </svg>
                </a>
              ))}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`btn-send flex items-center w-48 bg-black text-white text-[18px] font-semibold px-5 py-3.5 rounded-xl overflow-hidden border-2 border-black shadow-[0px_5px_0px_0px_rgba(0,0,0,1)] hover:shadow-[0px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[3px] transition-all duration-200 disabled:opacity-60 ${
                isSubmitting ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
            >
              <div className="flex items-center">
                <div className="svg-wrapper">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    width={22}
                    height={22}
                  >
                    <path fill="none" d="M0 0h24v24H0z"></path>
                    <path
                      fill="currentColor"
                      d="M1.946 9.315c-.522-.174-.527-.455.01-.634l19.087-6.362c.529-.176.832.12.684.638l-5.454 19.086c-.15.529-.455.547-.679.045L12 14l6-8-8 6-8.054-2.685z"
                    ></path>
                  </svg>
                </div>
              </div>
              <span>{isSubmitting ? 'Sending...' : 'Get in touch'}</span>
            </button>

            {status && (
              <div
                role="status"
                aria-live="polite"
                className={`p-4 rounded-xl border-2 text-sm font-semibold border-black shadow-[0_3px_0_black] ${
                  status.type === 'success'
                    ? 'bg-black text-white'
                    : 'bg-white text-black'
                }`}
              >
                {status.message}
              </div>
            )}
          </form>
        </div>

        {/* Right Info Column */}
        <div className="w-full desktop:w-1/2 desktop:pl-12">
          <h2 className="text-4xl md:text-5xl desktop:text-6xl font-bold mb-6 leading-tight">
            <LetsTalk /> for Something special
          </h2>
          <p className="text-lg text-gray-600 mb-8 leading-relaxed">
            I seek to push the limits of creativity to create high-engaging,
            user-friendly, and memorable interactive experiences.
          </p>

          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-600">
              Direct Contact
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <a
                href="mailto:izzanathmar.m@gmail.com"
                className="group inline-flex items-center gap-3 px-5 py-3.5 bg-white border-2 border-black rounded-xl font-semibold text-black shadow-[0px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[0px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[2px] transition-all"
              >
                <Mail size={18} className="text-black group-hover:scale-110 transition-transform" />
                <span className="truncate">izzanathmar.m@gmail.com</span>
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label="Copy email address"
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 bg-black text-white rounded-xl border-2 border-black font-semibold text-sm shadow-[0px_4px_0px_0px_rgba(0,0,0,1)] hover:shadow-[0px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[2px] transition-all active:scale-95"
              >
                {copied ? (
                  <>
                    <Check size={16} />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
