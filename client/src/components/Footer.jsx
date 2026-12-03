import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const COLS = [
  {
    heading: 'Schools',
    links: [
      ['/', 'Find a school'],
      ['/schools', 'All schools'],
      ['/compare', 'Compare schools'],
      ['/reviews', 'Parent reviews'],
      ['/videos', 'Video reviews'],
      ['/list-your-school', 'List your school'],
    ],
  },
  {
    heading: 'Study abroad',
    links: [
      ['/study-abroad/united-kingdom', 'United Kingdom'],
      ['/study-abroad/canada', 'Canada'],
      ['/study-abroad/united-states', 'United States'],
      ['/study-abroad/australia', 'Australia'],
      ['/study-abroad/germany', 'Germany'],
      ['/study-abroad', 'All destinations'],
    ],
  },
  {
    heading: 'Company',
    links: [
      ['/about', 'About us'],
      ['/blog', 'Journal'],
      ['/find-tutoring', 'Find a tutor'],
      ['/become-a-tutor', 'Become a tutor'],
      ['/contact', 'Contact'],
    ],
  },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subLoading, setSubLoading] = useState(false);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!email) return;
    setSubLoading(true);
    try {
      await api.post('/contact', { name: 'Newsletter', email, message: 'Newsletter subscription request', subject: 'Newsletter Signup' });
      toast.success('Subscribed. Welcome to Education Naija & Overseas.');
      setEmail('');
    } catch {
      toast.error('Could not subscribe. Please try again.');
    } finally {
      setSubLoading(false);
    }
  };

  return (
    <footer className="bg-yellow-400 text-gray-900">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">

        {/* Statement + contact */}
        <div className="grid lg:grid-cols-12 gap-10 pt-14 pb-12 lg:pt-20 lg:pb-16 border-b border-gray-900 max-md:gap-6 max-md:pt-7 max-md:pb-6">
          <div className="lg:col-span-7">
            <p className="font-display text-[2rem] sm:text-[2.6rem] lg:text-[3.25rem] leading-[1.02] tracking-tight text-gray-900 max-w-[16ch]">
              Choosing a school is a big decision. Talk it through with us.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[15px] max-md:gap-x-5 max-md:gap-y-0">
              <a href="https://wa.me/2347065896598" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4 decoration-1 hover:decoration-2">
                WhatsApp a counsellor
              </a>
              <a href="mailto:info@visiteno.com" className="underline underline-offset-4 decoration-1 hover:decoration-2">info@visiteno.com</a>
              <Link to="/contact" className="underline underline-offset-4 decoration-1 hover:decoration-2">Visit or write to us</Link>
            </div>
          </div>

          <div className="lg:col-span-4 lg:col-start-9">
            <h2 className="font-sans text-[12px] font-semibold uppercase tracking-[0.16em] mb-3">The monthly letter</h2>
            <p className="ph-hide text-[15px] text-gray-900/80 mb-5 max-w-sm max-md:mb-2">
              Admission windows, fee changes and scholarship deadlines for Nigerian and overseas schools. Once a month.
            </p>
            <form onSubmit={handleNewsletter} className="flex items-end gap-3 max-w-sm">
              <label className="flex-1 min-w-0">
                <span className="sr-only">Email address</span>
                <input
                  type="email" required value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="w-full bg-transparent border-0 border-b border-gray-900 rounded-none px-0 py-2.5 text-[16px] text-gray-900 placeholder-gray-900/55 focus:border-b-2 focus:shadow-none"
                />
              </label>
              <button type="submit" disabled={subLoading} aria-label="Subscribe"
                className="w-11 h-11 shrink-0 rounded-full bg-gray-900 text-yellow-400 flex items-center justify-center hover:bg-green-700 hover:text-white transition-colors">
                <ArrowRight size={18} />
              </button>
            </form>
          </div>
        </div>

        {/* Link columns */}
        <div className="ph-footcols grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-10 py-12 max-md:gap-y-5 max-md:py-6">
          <div className="col-span-2 md:col-span-3">
            <p className="font-display text-[1.375rem] leading-tight font-semibold">
              Naija <span className="italic font-normal">&amp;</span> Overseas
            </p>
            <p className="ph-hide mt-2 text-[14px] text-gray-900/75 max-w-[30ch]">
              School discovery and international admissions for families in Nigeria, Ghana, The Gambia and Cameroon.
            </p>
          </div>
          {COLS.map(({ heading, links }) => (
            <nav key={heading} aria-label={heading} className="md:col-span-3">
              <h2 className="font-sans text-[12px] font-semibold uppercase tracking-[0.16em] mb-4 max-md:mb-1">{heading}</h2>
              <ul className="space-y-1 max-md:space-y-0">
                {links.map(([to, label]) => (
                  <li key={label}>
                    <Link to={to} className="inline-block py-1 text-[15px] hover:underline underline-offset-4 max-md:flex max-md:items-center max-md:min-h-11 max-md:py-0">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-900/25 py-6 max-md:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]">
          <p>&copy; {new Date().getFullYear()} Education Naija &amp; Overseas. Lagos, Nigeria.</p>
          <div className="flex gap-5">
            <a href="#" className="hover:underline underline-offset-4">Privacy</a>
            <a href="#" className="hover:underline underline-offset-4">Terms</a>
            <a href="#" className="hover:underline underline-offset-4">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
