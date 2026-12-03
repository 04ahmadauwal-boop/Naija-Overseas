import { useState, useEffect } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  Globe, BookOpen, CheckCircle, ArrowRight,
  Users, Award, Shield, GraduationCap, MapPin, TrendingUp, Clock, Star,
  X, ChevronLeft, ChevronRight, Mail, Phone
} from 'lucide-react';
import api from '../utils/api';
import PageHero from '../components/PageHero';
import { ConsultAside, ConsultMobileHeader, ConsultSteps } from '../components/ConsultModalParts';
import { Section, SectionHead, RuledList, Quotes, pillPrimary, pillOutline, pillMarigold, textLink } from '../components/Editorial';
import toast from 'react-hot-toast';
import { initializePaystack } from '../utils/paystack';

/* ─── HELPERS ────────────────────────────────────────────────── */

function FlagImg({ code, w = 40, className = '' }) {
  return (
    <img
      src={`https://flagcdn.com/w${w}/${code}.png`}
      alt={code}
      className={`inline-block ${className}`}
    />
  );
}

/* ─── UNIVERSITY LOGOS ───────────────────────────────────────── */
/* ─── COUNTRY DATA ───────────────────────────────────────────── */

const COUNTRY_DATA = {
  'united-kingdom': {
    country: 'United Kingdom', code: 'gb',
    heroImage: 'https://images.unsplash.com/photo-1612563958093-2c3bcfbd8760?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-blue-950/90 to-blue-950/90',
    tagline: 'World-Class Education, Centuries of Excellence',
    intro: 'The United Kingdom is home to some of the world\'s most prestigious universities, including Oxford and Cambridge, which have shaped global leaders, Nobel laureates, and industry pioneers for over 800 years. A UK degree is globally recognised and respected by employers across every industry and continent. With 3-year undergraduate degrees and a 2-year post-study work visa, the UK remains one of the most practical international study destinations for Nigerian students.',
    quickStats: [['130+', 'Universities'], ['£10k–£25k', 'Tuition/Year'], ['3–4 Weeks', 'Visa Processing'], ['2 Years', 'Post-Study Visa']],
    whyStudyHere: [
      { icon: Award, title: 'Global Top 10 Universities', desc: 'Oxford, Cambridge, Imperial, UCL and LSE consistently rank in the global top 20, offering degrees that open doors to every career worldwide.' },
      { icon: Clock, title: 'Shorter Degree Duration', desc: '3-year undergraduate and 1-year postgraduate degrees mean less time in study and lower total costs compared to the US or Australia.' },
      { icon: Shield, title: 'Post-Study Work Visa', desc: 'The Graduate Route Visa allows you to work in the UK for 2 years (3 for PhDs) after graduation with no job offer required.' },
      { icon: Users, title: 'Multicultural Environment', desc: 'Over 600,000 international students study in the UK annually, creating a rich, diverse, and welcoming campus environment.' },
      { icon: TrendingUp, title: 'Strong Alumni Network', desc: 'UK university alumni networks span every continent and industry, providing unparalleled career connections globally.' },
      { icon: MapPin, title: 'London Access', desc: 'Many top UK universities are in London — the world\'s leading financial, cultural, and technology hub — giving students unmatched internship access.' },
    ],
    topUniversities: [
      { name: 'University of Oxford', rank: '#1 UK / Top 5 World', location: 'Oxford', type: 'Research University', programs: ['Medicine', 'Law', 'PPE', 'Engineering', 'Computer Science'], tuition: '£28,000–£45,000/yr' },
      { name: 'University of Cambridge', rank: '#2 UK / Top 5 World', location: 'Cambridge', type: 'Research University', programs: ['Natural Sciences', 'Mathematics', 'Law', 'Architecture', 'Medicine'], tuition: '£25,000–£45,000/yr' },
      { name: 'Imperial College London', rank: '#3 UK / Top 10 World', location: 'London', type: 'STEM University', programs: ['Engineering', 'Medicine', 'Business', 'Computer Science', 'Chemistry'], tuition: '£32,000–£45,000/yr' },
      { name: 'University College London', rank: 'Top 15 World', location: 'London', type: 'Research University', programs: ['Architecture', 'Laws', 'Medical Sciences', 'Social Sciences', 'Engineering'], tuition: '£22,000–£35,000/yr' },
      { name: 'London School of Economics', rank: 'Top 5 Social Sciences', location: 'London', type: 'Social Sciences', programs: ['Economics', 'Finance', 'Law', 'Political Science', 'Management'], tuition: '£20,000–£28,000/yr' },
      { name: 'University of Manchester', rank: 'Top 30 World', location: 'Manchester', type: 'Russell Group', programs: ['Business', 'Engineering', 'Medicine', 'Science', 'Arts'], tuition: '£18,000–£26,000/yr' },
    ],
    visa: {
      name: 'UK Student Visa',
      processingTime: '3 weeks (standard)',
      workRights: '20 hours/week during term',
      postStudy: 'Graduate Route Visa — 2 years (3 for PhD)',
      requirements: ['Confirmed CAS reference from your university', 'Proof of funds: £1,334/month (London) or £1,023/month (elsewhere)', 'IELTS 5.5–7.0+ depending on course', 'IHS (Immigration Health Surcharge) payment', 'Valid passport (6 months+ remaining)', 'Biometric Residence Permit on arrival'],
    },
    costs: { tuition: '£10,000 – £25,000 per year', accommodation: '£500 – £900/month', food: '£150 – £250/month', transport: '£80 – £150/month', totalEstimate: '£18,000 – £35,000/year' },
    requirements: ['WAEC/NECO with minimum B/C grades in relevant subjects', 'IELTS 6.0–7.0 overall (or equivalent)', 'Personal Statement (500–600 words)', 'Two academic references', 'UCAS application (UG) or direct application (PG)', 'Proof of financial capability', 'Academic transcripts and certificates'],
    intakes: 'September (main) and January (limited)',
    popularCourses: ['Medicine', 'Law', 'Computer Science', 'Business & Finance', 'Engineering', 'Architecture', 'Nursing', 'MBA', 'Data Science', 'Public Health'],
    testimonials: [
      { name: 'Fatima Al-Hassan', uni: "King's College London", course: 'LLM International Law', text: 'My visa was approved first attempt. Their document checklist and interview coaching made all the difference. Now studying my Masters in London.', init: 'FA', col: 'bg-green-700' },
      { name: 'Tunde Adesanya', uni: 'University of Manchester', course: 'MSc Data Science', text: 'I never thought I could afford a UK degree. The team found me a scholarship covering 40% of my tuition. Now earning in pounds on my graduate visa.', init: 'TA', col: 'bg-blue-700' },
    ],
  },

  'canada': {
    country: 'Canada', code: 'ca',
    heroImage: 'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-red-950/90 to-red-950/90',
    tagline: 'Quality Education with Permanent Residency Pathway',
    intro: 'Canada is a global leader in higher education, innovation, and quality of life. With world-class universities, affordable tuition compared to the US and UK, and one of the clearest pathways to Permanent Residency through the Post-Graduate Work Permit (PGWP), Canada is the top choice for Nigerian students looking to build a long-term future abroad. Over 400,000 study permits are issued annually.',
    quickStats: [['100+', 'Universities'], ['CAD 15k–35k', 'Tuition/Year'], ['4–8 Weeks', 'Visa Processing'], ['Up to 3 Years', 'Post-Study PGWP']],
    whyStudyHere: [
      { icon: Award, title: 'World-Class Universities', desc: 'University of Toronto, UBC, McGill, and McMaster rank in the global top 100, recognised by employers worldwide.' },
      { icon: Shield, title: 'Clear PR Pathway', desc: 'Canada offers one of the most transparent Permanent Residency pathways via the Canadian Experience Class (CEC) and Provincial Nominee Programs (PNP).' },
      { icon: Clock, title: 'Up to 3-Year PGWP', desc: 'The Post-Graduate Work Permit allows you to work full-time in Canada for up to 3 years after graduation — building Canadian experience toward PR.' },
      { icon: TrendingUp, title: 'Affordable vs US & UK', desc: 'Canadian tuition is typically 30–40% cheaper than equivalent US or UK programs, with a lower cost of living outside major cities.' },
      { icon: Users, title: 'Welcoming Immigration Policy', desc: 'Canada actively welcomes international students and graduates. Strong Nigerian diaspora communities exist across Toronto, Calgary, and Vancouver.' },
      { icon: MapPin, title: 'Safe, Multicultural Society', desc: 'Canada consistently ranks as one of the safest, most inclusive countries in the world — ideal for Nigerian students and families.' },
    ],
    topUniversities: [
      { name: 'University of Toronto', rank: '#21 World', location: 'Toronto, Ontario', type: 'Research University', programs: ['Medicine', 'Computer Science', 'Engineering', 'Business', 'Law'], tuition: 'CAD 30,000–55,000/yr' },
      { name: 'University of British Columbia', rank: '#34 World', location: 'Vancouver, BC', type: 'Research University', programs: ['Forestry', 'Medicine', 'Computer Science', 'Arts', 'Science'], tuition: 'CAD 28,000–45,000/yr' },
      { name: 'McGill University', rank: '#37 World', location: 'Montreal, Quebec', type: 'Research University', programs: ['Medicine', 'Law', 'Engineering', 'Management', 'Science'], tuition: 'CAD 17,000–40,000/yr' },
      { name: 'McMaster University', rank: 'Top 100 World', location: 'Hamilton, Ontario', type: 'Medical/Science Focus', programs: ['Medicine', 'Engineering', 'Business', 'Social Sciences'], tuition: 'CAD 28,000–38,000/yr' },
      { name: 'University of Waterloo', rank: 'Top Tech School Canada', location: 'Waterloo, Ontario', type: 'STEM University', programs: ['Computer Science', 'Engineering', 'Mathematics', 'Accounting'], tuition: 'CAD 30,000–52,000/yr' },
      { name: 'York University', rank: 'Top 500 World', location: 'Toronto, Ontario', type: 'Comprehensive University', programs: ['Business', 'Law', 'Arts', 'Science', 'Education'], tuition: 'CAD 25,000–32,000/yr' },
    ],
    visa: {
      name: 'Canadian Study Permit',
      processingTime: '4–8 weeks (varies by season)',
      workRights: '20 hours/week off-campus, full-time during breaks',
      postStudy: 'PGWP — up to 3 years based on program length',
      requirements: ['Letter of Acceptance from a Designated Learning Institution (DLI)', 'Proof of funds: CAD 10,000+ for living expenses', 'IELTS 6.0+ or equivalent English test', 'Biometrics enrollment at nearest Canadian visa office', 'Medical examination (if applicable)', 'Police clearance certificate'],
    },
    costs: { tuition: 'CAD 15,000 – 35,000 per year', accommodation: 'CAD 700 – 1,400/month', food: 'CAD 300 – 500/month', transport: 'CAD 80 – 150/month', totalEstimate: 'CAD 25,000 – 55,000/year' },
    requirements: ['WAEC/NECO with minimum 5 credits including English and Maths', 'IELTS Academic 6.0+ overall (or TOEFL 80+)', 'Statement of Purpose (SOP)', 'Two academic or professional references', 'Academic transcripts', 'GRE/GMAT (for some graduate programs)'],
    intakes: 'January, May, and September (September is main intake)',
    popularCourses: ['Computer Science', 'Engineering', 'Business', 'Medicine', 'Nursing', 'Data Science', 'MBA', 'Public Health', 'Finance', 'Law'],
    testimonials: [
      { name: 'Chukwuemeka Obi', uni: 'University of Toronto', course: 'MSc Computer Science', text: 'After two failed solo applications, the team identified my mistakes and fixed my personal statement. I was admitted with a partial scholarship. Starting September!', init: 'CO', col: 'bg-blue-700' },
      { name: 'Sade Ogundimu', uni: 'University of British Columbia', course: 'BSc Nursing', text: 'They helped me navigate credential recognition, IELTS waiver eligibility, and the complex UBC process. Responded to every message promptly. Highly professional.', init: 'SO', col: 'bg-teal-700' },
    ],
  },

  'united-states': {
    country: 'United States', code: 'us',
    heroImage: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-indigo-950/90 to-indigo-950/90',
    tagline: "Home to the World's Most Prestigious Universities",
    intro: 'The United States hosts more top-ranked universities than any other country in the world. From Ivy League institutions to state universities with world-leading research facilities, the US offers unmatched academic excellence, strong alumni networks, and life-changing scholarship opportunities. Billions in financial aid are awarded annually to international students, making the US accessible beyond its headline tuition costs.',
    quickStats: [['4,000+', 'Universities'], ['USD 20k–55k', 'Tuition/Year'], ['3–5 Months', 'Visa Processing'], ['OPT/CPT', 'Work Authorization']],
    whyStudyHere: [
      { icon: Award, title: "World's Best Universities", desc: 'Harvard, MIT, Stanford, Yale — the US dominates global university rankings with more top-100 institutions than any other country.' },
      { icon: TrendingUp, title: 'Scholarship Opportunities', desc: 'US universities offer billions in scholarships, grants, and assistantships annually. Many Nigerian students receive partial to full funding.' },
      { icon: Shield, title: 'OPT Work Authorization', desc: 'Optional Practical Training (OPT) allows STEM graduates to work for up to 3 years in the US after graduation.' },
      { icon: BookOpen, title: 'Flexible Education System', desc: 'The US credit system allows you to change majors, take diverse courses, and tailor your degree to your interests.' },
      { icon: Users, title: 'Global Alumni Network', desc: 'US university alumni dominate Fortune 500 boardrooms, Silicon Valley, and global governments. The network is unmatched.' },
      { icon: GraduationCap, title: 'Research & Innovation Hub', desc: 'US universities receive over $50 billion in research funding annually, giving students access to cutting-edge labs and research opportunities.' },
    ],
    topUniversities: [
      { name: 'Harvard University', rank: '#3 World', location: 'Cambridge, Massachusetts', type: 'Ivy League', programs: ['Medicine', 'Law', 'Business (MBA)', 'Government', 'Computer Science'], tuition: 'USD 54,000–58,000/yr' },
      { name: 'Massachusetts Institute of Technology', rank: '#1 World', location: 'Cambridge, Massachusetts', type: 'STEM Powerhouse', programs: ['Engineering', 'Computer Science', 'Physics', 'Architecture', 'Management'], tuition: 'USD 57,000–60,000/yr' },
      { name: 'Stanford University', rank: '#5 World', location: 'Stanford, California', type: 'Research University', programs: ['Computer Science', 'Engineering', 'Business', 'Medicine', 'Social Sciences'], tuition: 'USD 57,000–62,000/yr' },
      { name: 'Yale University', rank: 'Top 20 World', location: 'New Haven, Connecticut', type: 'Ivy League', programs: ['Law', 'Drama', 'Medicine', 'Social Sciences', 'Architecture'], tuition: 'USD 59,000–63,000/yr' },
      { name: 'Columbia University', rank: 'Top 25 World', location: 'New York City', type: 'Ivy League', programs: ['Journalism', 'Business', 'Engineering', 'Law', 'Architecture'], tuition: 'USD 61,000–65,000/yr' },
      { name: 'University of Michigan', rank: 'Top 30 World (Public)', location: 'Ann Arbor, Michigan', type: 'Public Research University', programs: ['Business', 'Engineering', 'Medicine', 'Law', 'Social Work'], tuition: 'USD 31,000–54,000/yr' },
    ],
    visa: {
      name: 'F-1 Student Visa',
      processingTime: '3–5 months (apply early)',
      workRights: 'On-campus 20 hrs/week; OPT after graduation',
      postStudy: 'OPT: 12 months (3 years for STEM graduates)',
      requirements: ['I-20 form from your SEVIS-registered university', 'DS-160 visa application form', 'SEVIS fee payment (USD 350)', 'US embassy visa interview', 'Proof of financial support (USD 40,000–70,000/year)', 'TOEFL 80+ or IELTS 6.5+', 'Academic transcripts and SAT/GRE/GMAT (program dependent)'],
    },
    costs: { tuition: 'USD 20,000 – 55,000 per year', accommodation: 'USD 800 – 1,800/month', food: 'USD 300 – 600/month', transport: 'USD 100 – 300/month', totalEstimate: 'USD 35,000 – 75,000/year' },
    requirements: ['WAEC/NECO with minimum 5 credits', 'SAT scores (UG): 1200+ recommended', 'GRE/GMAT (for graduate programs)', 'TOEFL 80+ or IELTS 6.5+', 'Statement of Purpose / Personal Essay', 'Three letters of recommendation', 'Academic transcripts'],
    intakes: 'August/September (Fall) and January (Spring)',
    popularCourses: ['Computer Science', 'Engineering', 'Business (MBA)', 'Medicine', 'Data Science', 'Finance', 'Law', 'Architecture', 'Public Health', 'Film & Media'],
    testimonials: [
      { name: 'Oluwaseun Adeyemi', uni: 'University of Michigan', course: 'MSc Computer Science', text: 'The team guided me through Common App essays, recommendation letters, and my F-1 visa. I got into Michigan with a graduate assistantship covering half my tuition.', init: 'OA', col: 'bg-indigo-700' },
      { name: 'Ngozi Eze', uni: 'Columbia University', course: 'MPA Public Administration', text: 'Columbia was my dream school. Their team knew exactly what the admissions committee was looking for. I was accepted and received a partial scholarship.', init: 'NE', col: 'bg-purple-700' },
    ],
  },

  'australia': {
    country: 'Australia', code: 'au',
    heroImage: 'https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-yellow-950/90 to-yellow-950/90',
    tagline: 'World-Class Education with Post-Study Work Rights',
    intro: 'Australia is the third most popular destination for international students, offering exceptional education quality, a relaxed lifestyle, stunning natural landscapes, and generous post-study work rights. With 8 world-class research universities (the Group of Eight) and 40+ institutions, Australia offers globally recognised programs in medicine, engineering, business, and the sciences — alongside one of the highest minimum wages in the world.',
    quickStats: [['43+', 'Universities'], ['AUD 20k–45k', 'Tuition/Year'], ['4–6 Weeks', 'Visa Processing'], ['2–4 Years', 'Post-Study Visa']],
    whyStudyHere: [
      { icon: Award, title: 'Group of Eight Universities', desc: "Australia's Go8 — including Melbourne, ANU, and Sydney — are globally ranked and renowned for research excellence." },
      { icon: Shield, title: 'Generous Post-Study Visas', desc: 'Temporary Graduate Visa (subclass 485) allows 2–4 years of work in Australia after graduation, depending on your qualification level.' },
      { icon: Users, title: 'Welcoming Culture', desc: 'Australia is one of the safest, most multicultural countries in the world. Over 700,000 international students study there annually.' },
      { icon: TrendingUp, title: 'High Graduate Salaries', desc: 'Australia has one of the highest minimum wages globally. Students can work 48 hours/fortnight while studying and full-time during holidays.' },
      { icon: MapPin, title: 'Quality of Life', desc: 'Australian cities consistently rank in the global top 10 for quality of life. Sydney, Melbourne, and Brisbane offer a fantastic student lifestyle.' },
      { icon: Clock, title: 'Fast Visa Processing', desc: 'Australian student visas are typically processed within 4–6 weeks, with a high approval rate for genuine students.' },
    ],
    topUniversities: [
      { name: 'University of Melbourne', rank: '#33 World', location: 'Melbourne, Victoria', type: 'Research University', programs: ['Medicine', 'Law', 'Engineering', 'Business', 'Science'], tuition: 'AUD 35,000–48,000/yr' },
      { name: 'Australian National University', rank: '#34 World', location: 'Canberra, ACT', type: 'Research University', programs: ['Politics & IR', 'Science', 'Law', 'Economics', 'Engineering'], tuition: 'AUD 35,000–45,000/yr' },
      { name: 'University of Sydney', rank: '#41 World', location: 'Sydney, NSW', type: 'Sandstone University', programs: ['Medicine', 'Law', 'Business', 'Architecture', 'Arts'], tuition: 'AUD 38,000–50,000/yr' },
      { name: 'University of Queensland', rank: 'Top 60 World', location: 'Brisbane, QLD', type: 'Research University', programs: ['Medicine', 'Mining Engineering', 'Business', 'Science', 'Law'], tuition: 'AUD 32,000–44,000/yr' },
      { name: 'Monash University', rank: 'Top 60 World', location: 'Melbourne, Victoria', type: 'Research University', programs: ['Medicine', 'Engineering', 'Business', 'Pharmacy', 'Education'], tuition: 'AUD 30,000–45,000/yr' },
      { name: 'UNSW Sydney', rank: 'Top 70 World', location: 'Sydney, NSW', type: 'STEM Focus', programs: ['Engineering', 'Medicine', 'Business', 'Law', 'Science'], tuition: 'AUD 35,000–48,000/yr' },
    ],
    visa: {
      name: 'Student Visa (Subclass 500)',
      processingTime: '4–6 weeks',
      workRights: '48 hours/fortnight during study, unlimited during breaks',
      postStudy: 'Temporary Graduate Visa — 2–4 years',
      requirements: ['Confirmation of Enrolment (CoE) from your institution', 'Genuine Temporary Entrant (GTE) statement', 'IELTS 5.5–7.0+ depending on course', 'Proof of funds: AUD 21,041/year', 'Overseas Student Health Cover (OSHC)', 'Police clearance & character assessment'],
    },
    costs: { tuition: 'AUD 20,000 – 45,000 per year', accommodation: 'AUD 700 – 1,500/month', food: 'AUD 400 – 700/month', transport: 'AUD 100 – 200/month', totalEstimate: 'AUD 35,000 – 60,000/year' },
    requirements: ['WAEC/NECO minimum 5 credits including English and Maths', 'IELTS Academic 6.0+ overall', 'Personal Statement', 'Academic transcripts and certificates', 'Work experience (for postgraduate)', 'Reference letters (2)'],
    intakes: 'February (main) and July (second intake)',
    popularCourses: ['Nursing', 'Medicine', 'Engineering', 'Business', 'Computer Science', 'MBA', 'Accounting', 'Architecture', 'Data Science', 'Education'],
    testimonials: [
      { name: 'Adaeze Nwosu', uni: 'University of Melbourne', course: 'MBA', text: 'They found me a scholarship worth AUD 8,000. Their knowledge of Australian admissions is exceptional. I\'m now working in Melbourne on my graduate visa.', init: 'AN', col: 'bg-yellow-600' },
      { name: 'Kola Babarinde', uni: 'UNSW Sydney', course: 'MEng Petroleum Engineering', text: 'The team made my Australian dream a reality. From COE to visa, they handled everything professionally. I start work next month!', init: 'KB', col: 'bg-orange-600' },
    ],
  },

  'germany': {
    country: 'Germany', code: 'de',
    heroImage: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-black/90 to-black/90',
    tagline: 'Tuition-Free World-Class Education in the Heart of Europe',
    intro: 'Germany offers one of the world\'s most remarkable study opportunities: public universities that charge little or no tuition fees for international students. With world-class engineering, science, and business schools — and as the economic powerhouse of Europe — Germany offers exceptional career opportunities alongside affordable education. Most German public universities charge only a semester contribution of €100–€350, covering transport and administration.',
    quickStats: [['380+', 'Universities'], ['€0–€3,000', 'Public Tuition/Year'], ['6–12 Weeks', 'Visa Processing'], ['18 Months', 'Job-Seeker Visa']],
    whyStudyHere: [
      { icon: Award, title: 'Tuition-Free Education', desc: 'Most German public universities charge no tuition for international students — only a semester contribution of €100–€350 covering transport and admin.' },
      { icon: TrendingUp, title: 'Engineering & Tech Hub', desc: 'Germany is home to BMW, Mercedes, Bosch, and SAP. Its engineering and technology programs are globally unmatched with direct industry connections.' },
      { icon: Shield, title: '18-Month Job Seeker Visa', desc: 'After graduation, you get an 18-month visa to find work in Germany — with access to the entire EU job market and some of Europe\'s highest salaries.' },
      { icon: Globe, title: 'English-Medium Programs', desc: 'Over 1,500 master\'s programs in Germany are taught entirely in English, making it accessible without German language skills.' },
      { icon: Users, title: 'Central European Location', desc: 'Germany borders 9 countries. Studying there gives you access to travel, internships, and networks across the entire European Union.' },
      { icon: MapPin, title: 'Affordable Living', desc: 'Despite being Western Europe\'s largest economy, Germany has a surprisingly affordable cost of living, especially outside Munich and Frankfurt.' },
    ],
    topUniversities: [
      { name: 'TU Munich', rank: '#37 World', location: 'Munich, Bavaria', type: 'Technical University', programs: ['Engineering', 'Computer Science', 'Natural Sciences', 'Medicine', 'Management'], tuition: '€0 (public university)' },
      { name: 'LMU Munich', rank: '#54 World', location: 'Munich, Bavaria', type: 'Research University', programs: ['Medicine', 'Law', 'Business', 'Physics', 'Psychology'], tuition: '€0 (public university)' },
      { name: 'Heidelberg University', rank: '#65 World', location: 'Heidelberg', type: 'Research University', programs: ['Medicine', 'Natural Sciences', 'Humanities', 'Law', 'Social Sciences'], tuition: '€0 (public university)' },
      { name: 'RWTH Aachen', rank: 'Top Engineering EU', location: 'Aachen, NRW', type: 'Technical University', programs: ['Engineering', 'Computer Science', 'Natural Sciences', 'Business', 'Medicine'], tuition: '€0 (public university)' },
      { name: 'Freie Universität Berlin', rank: 'Top 100 World', location: 'Berlin', type: 'Research University', programs: ['Social Sciences', 'Natural Sciences', 'Law', 'Humanities', 'Medicine'], tuition: '€0 (public university)' },
      { name: 'ESMT Berlin', rank: 'Top European Business School', location: 'Berlin', type: 'Business School', programs: ['MBA', 'Executive MBA', 'Management', 'Finance', 'Leadership'], tuition: '€25,000–€40,000/yr (private)' },
    ],
    visa: {
      name: 'German Student Visa (Type D)',
      processingTime: '6–12 weeks',
      workRights: '120 full days or 240 half days per year',
      postStudy: '18-month Job Seeker Visa to find work in Germany/EU',
      requirements: ['University admission letter or blocked account confirmation', 'Blocked account (Sperrkonto): minimum €11,208/year', 'German health insurance or international coverage', 'IELTS 6.0+ or German B1/B2 (program dependent)', 'APS certificate (for Nigerian qualifications)', 'Motivation letter and CV', 'Police clearance certificate'],
    },
    costs: { tuition: '€0 – €1,500/year (public)', accommodation: '€300 – €700/month', food: '€200 – €350/month', transport: 'Included in semester ticket', totalEstimate: '€8,000 – €15,000/year' },
    requirements: ['WAEC/NECO with university entrance qualification (min B in core subjects)', 'IELTS 6.0+ or German B2 (for German-taught programs)', 'APS Certificate (Academic Evaluation Centre for Nigerian qualifications)', 'Motivation letter and CV/Resume', 'Blocked account (Sperrkonto) with €11,208'],
    intakes: 'Winter Semester (October) and Summer Semester (April)',
    popularCourses: ['Mechanical Engineering', 'Computer Science', 'Electrical Engineering', 'MBA', 'Data Science', 'Chemical Engineering', 'Architecture', 'Economics', 'Medicine', 'Physics'],
    testimonials: [
      { name: 'Ibrahim Musa', uni: 'TU Munich', course: 'MEng Mechanical Engineering', text: "Germany wasn't even on my radar until they suggested it. Tuition-free at one of the world's best engineering schools — I would never have found this path without them.", init: 'IM', col: 'bg-gray-700' },
      { name: 'Bola Okafor', uni: 'RWTH Aachen', course: 'MSc Computer Science', text: 'Zero tuition, excellent education, and an 18-month job seeker visa. I\'m now working at a top German tech company. Best decision I ever made.', init: 'BO', col: 'bg-blue-700' },
    ],
  },

  'ireland': {
    country: 'Ireland', code: 'ie',
    heroImage: 'https://images.unsplash.com/photo-1530608031805-8e170c1b793a?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-green-950/90 to-green-950/90',
    tagline: 'English-Speaking EU Gateway with 2-Year Stay-Back Permission',
    intro: 'Ireland is a hidden gem for international students — an English-speaking country within the European Union, home to Google, Meta, Apple, and Amazon European HQs, with world-class universities and a generous 2-year stay-back permission after graduation. Ireland offers an exceptional balance of academic quality, tech career opportunity, and quality of life, all in a welcoming, English-speaking environment.',
    quickStats: [['30+', 'Universities & Colleges'], ['€10k–€25k', 'Tuition/Year'], ['6–8 Weeks', 'Visa Processing'], ['2 Years', 'Graduate Stay-Back']],
    whyStudyHere: [
      { icon: Globe, title: 'English-Speaking EU Country', desc: 'Ireland is the only English-speaking country in the EU after Brexit — ideal for students who want EU access without a language barrier.' },
      { icon: TrendingUp, title: 'Tech Industry Hub', desc: 'Google, Meta, Apple, Amazon, Microsoft — virtually every global tech giant has its European HQ in Dublin, creating massive job opportunities.' },
      { icon: Shield, title: '2-Year Stay-Back Permission', desc: "After completing a degree of 1+ years, international students get a 2-year permission to live and work in Ireland with no job offer required." },
      { icon: Award, title: 'Quality University System', desc: 'Trinity College Dublin and University College Dublin rank globally. Ireland produces world-class graduates in STEM, business, and humanities.' },
      { icon: Users, title: 'Welcoming Community', desc: 'Ireland has a warm, welcoming culture with a growing African community. It\'s consistently rated as one of the most friendly countries for international students.' },
      { icon: MapPin, title: 'Gateway to Europe', desc: "Ireland's EU membership means your Irish degree opens doors across 27 EU member states and the entire European job market." },
    ],
    topUniversities: [
      { name: 'Trinity College Dublin', rank: 'Top 100 World', location: 'Dublin', type: 'Research University', programs: ['Computer Science', 'Medicine', 'Law', 'Business', 'Engineering'], tuition: '€15,000–€25,000/yr' },
      { name: 'University College Dublin', rank: 'Top 200 World', location: 'Dublin', type: 'Research University', programs: ['Business', 'Engineering', 'Medicine', 'Architecture', 'Science'], tuition: '€14,000–€22,000/yr' },
      { name: 'NUI Galway', rank: 'Top 250 World', location: 'Galway', type: 'Research University', programs: ['Engineering', 'Medicine', 'Business', 'Arts', 'Science'], tuition: '€12,000–€20,000/yr' },
      { name: 'University College Cork', rank: 'Top 300 World', location: 'Cork', type: 'Research University', programs: ['Pharmacy', 'Medicine', 'Business', 'Law', 'Science'], tuition: '€12,000–€19,000/yr' },
      { name: 'Dublin City University', rank: 'Young University Top 50', location: 'Dublin', type: 'Modern University', programs: ['Communications', 'Computing', 'Business', 'Engineering', 'Science'], tuition: '€12,000–€18,000/yr' },
      { name: 'Maynooth University', rank: 'Top Young Universities', location: 'Maynooth, Co. Kildare', type: 'Liberal Arts University', programs: ['Mathematics', 'Computer Science', 'Humanities', 'Business', 'Social Sciences'], tuition: '€11,000–€17,000/yr' },
    ],
    visa: {
      name: 'Irish Study Visa (Type D)',
      processingTime: '6–8 weeks',
      workRights: '20 hours/week during term, 40 hours/week during holidays',
      postStudy: '2-year stay permission (Third Level Graduate Programme)',
      requirements: ['Letter of acceptance from an Irish higher education institution', 'Proof of financial means: €7,000/year minimum', 'Private health insurance', 'Evidence of pre-paid accommodation', 'IELTS 5.5+ or equivalent', 'Bank statements for last 6 months'],
    },
    costs: { tuition: '€10,000 – €25,000 per year', accommodation: '€600 – €1,400/month', food: '€200 – €400/month', transport: '€100 – €150/month', totalEstimate: '€20,000 – €35,000/year' },
    requirements: ['WAEC/NECO minimum 5 credits', 'IELTS Academic 5.5–6.5 depending on course', 'Statement of Purpose', 'Academic transcripts', 'Reference letters (1–2)', 'CV/Resume (for postgraduate)'],
    intakes: 'September (main) and January (limited courses)',
    popularCourses: ['Computer Science', 'Data Analytics', 'Business', 'MBA', 'Nursing', 'Finance', 'Engineering', 'Media & Communications', 'Social Work', 'Architecture'],
    testimonials: [
      { name: 'Emeka Eze', uni: 'NUI Galway', course: 'MSc Data Analytics', text: 'Ireland was a great choice — affordable, English-speaking, EU access. Their counsellor gave me three options fitting my budget. Got into my first choice!', init: 'EE', col: 'bg-green-700' },
      { name: 'Yinka Adeleke', uni: 'Trinity College Dublin', course: 'MSc Computer Science', text: 'Working at Google Dublin 6 months after graduation on my stay-back visa. The 2-year permission is the best thing about Ireland for tech graduates.', init: 'YA', col: 'bg-blue-700' },
    ],
  },

  'netherlands': {
    country: 'Netherlands', code: 'nl',
    heroImage: 'https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-orange-950/90 to-orange-950/90',
    tagline: '2,200+ English Programs in the Heart of Europe',
    intro: 'The Netherlands offers over 2,200 programs taught entirely in English — more than any other non-English-speaking country in the world. With world-class universities, a highly international student community, and excellent quality of life in Amsterdam, Rotterdam, and Delft, the Netherlands delivers a full European education experience with outstanding career prospects across the EU.',
    quickStats: [['50+', 'Universities'], ['€8k–€20k', 'Tuition/Year'], ['4–8 Weeks', 'Visa Processing'], ['1 Year', 'Orientation Permit']],
    whyStudyHere: [
      { icon: Globe, title: '2,200+ English Programs', desc: 'More English-medium programs than any non-English-speaking country. No Dutch language required for most master\'s degrees.' },
      { icon: TrendingUp, title: 'EU Job Market Access', desc: 'Netherlands-based companies include Philips, Shell, Unilever, and KPMG. Your Dutch degree gives EU-wide career access.' },
      { icon: Shield, title: '1-Year Orientation Permit', desc: "After graduation, you get a 1-year permit to stay and find work in the Netherlands — no job offer needed upfront." },
      { icon: Award, title: 'World-Class Universities', desc: 'University of Amsterdam, Delft, and Erasmus Rotterdam consistently rank in the global top 200, known for research and innovation.' },
      { icon: Users, title: 'Most International Campus', desc: 'Over 100,000 international students study in the Netherlands — one of the most diverse student communities in Europe.' },
      { icon: MapPin, title: 'Heart of Europe', desc: 'Amsterdam is 2 hours from London and 4 from Paris by train. The Netherlands is the perfect base for exploring Western Europe.' },
    ],
    topUniversities: [
      { name: 'University of Amsterdam', rank: 'Top 60 World', location: 'Amsterdam', type: 'Research University', programs: ['Social Sciences', 'Business', 'Law', 'Natural Sciences', 'Humanities'], tuition: '€10,000–€18,000/yr' },
      { name: 'Delft University of Technology', rank: 'Top Engineering EU', location: 'Delft', type: 'Technical University', programs: ['Engineering', 'Architecture', 'Computer Science', 'Applied Mathematics', 'Industrial Design'], tuition: '€14,000–€20,000/yr' },
      { name: 'Erasmus University Rotterdam', rank: 'Top Business EU', location: 'Rotterdam', type: 'Business/Research', programs: ['Business', 'Economics', 'Law', 'Medicine', 'Social Sciences'], tuition: '€9,000–€18,000/yr' },
      { name: 'Utrecht University', rank: 'Top 100 World', location: 'Utrecht', type: 'Research University', programs: ['Science', 'Humanities', 'Law', 'Medicine', 'Social Sciences'], tuition: '€9,000–€17,000/yr' },
      { name: 'Leiden University', rank: 'Top 150 World', location: 'Leiden', type: 'Research University', programs: ['Law', 'Social Sciences', 'Arts', 'Natural Sciences', 'Medicine'], tuition: '€9,000–€16,000/yr' },
      { name: 'Wageningen University', rank: 'Top Agricultural World', location: 'Wageningen', type: 'Research University', programs: ['Agriculture', 'Life Sciences', 'Environmental Sciences', 'Food Technology', 'Biotechnology'], tuition: '€11,000–€16,000/yr' },
    ],
    visa: {
      name: 'MVV Visa + Residence Permit',
      processingTime: '4–8 weeks',
      workRights: '16 hours/week during study',
      postStudy: '1-year Orientation Year Permit (Zoekjaar)',
      requirements: ['Admission letter from an accredited Dutch university', 'Proof of funds: €900–€1,000/month', 'Health insurance', 'Accommodation confirmation', 'TB test (for Nigerian nationals)', 'Clean criminal record'],
    },
    costs: { tuition: '€8,000 – €20,000 per year', accommodation: '€500 – €1,200/month', food: '€200 – €400/month', transport: '€100 – €150/month', totalEstimate: '€15,000 – €30,000/year' },
    requirements: ['WAEC/NECO minimum 5 credits', 'IELTS Academic 6.0–6.5+', 'Motivation letter', 'Academic transcripts', 'CV/Resume', 'References (1–2)'],
    intakes: 'September (main) and February (some programs)',
    popularCourses: ['Business', 'Data Science', 'Engineering', 'Computer Science', 'Economics', 'International Law', 'Architecture', 'MBA', 'Finance', 'Social Sciences'],
    testimonials: [
      { name: 'Amara Okafor', uni: 'University of Amsterdam', course: 'MSc Business Analytics', text: 'Amsterdam is incredible and the university has 100% English programs. The team helped me from application to finding accommodation. Love it here!', init: 'AO', col: 'bg-orange-600' },
    ],
  },

  'new-zealand': {
    country: 'New Zealand', code: 'nz',
    heroImage: 'https://images.unsplash.com/photo-1595125989588-36d745a2a828?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-teal-950/90 to-teal-950/90',
    tagline: 'Safe, Welcoming & Beautiful — Study in Paradise',
    intro: 'New Zealand is the perfect destination for students seeking world-class education in a safe, stunning natural environment. With 8 universities, a relaxed and welcoming culture, and post-study work rights of 1–3 years, New Zealand offers a fantastic balance of academic excellence and quality of life. Auckland consistently ranks among the world\'s most liveable cities, and the country is globally recognised for its warmth toward international students.',
    quickStats: [['8', 'Universities'], ['NZD 22k–40k', 'Tuition/Year'], ['4–8 Weeks', 'Visa Processing'], ['1–3 Years', 'Post-Study Visa']],
    whyStudyHere: [
      { icon: Award, title: 'Quality Education System', desc: 'New Zealand has 8 universities, all government-funded and quality-assured. Auckland ranks in the global top 100.' },
      { icon: Shield, title: 'Post-Study Work Visa', desc: 'Graduates receive 1–3 years of post-study work rights depending on qualification level, allowing career building in New Zealand.' },
      { icon: Users, title: 'Safe & Welcoming', desc: "New Zealand is one of the world's safest countries, known for its friendly, inclusive culture and low crime rates." },
      { icon: MapPin, title: 'Stunning Environment', desc: "Study amidst world-famous landscapes — from Auckland's harbours to Queenstown's mountains, fiords, and national parks." },
      { icon: TrendingUp, title: 'Work While Studying', desc: 'International students can work 20 hours/week during semester and full-time during scheduled breaks to fund living costs.' },
      { icon: Globe, title: 'Unique Program Strengths', desc: 'NZ is globally recognised for agriculture, viticulture, marine biology, and environmental science — unique programs hard to find elsewhere.' },
    ],
    topUniversities: [
      { name: 'University of Auckland', rank: 'Top 100 World', location: 'Auckland', type: 'Research University', programs: ['Engineering', 'Medicine', 'Business', 'Law', 'Arts'], tuition: 'NZD 30,000–45,000/yr' },
      { name: 'University of Otago', rank: 'Top 200 World', location: 'Dunedin', type: 'Research University', programs: ['Medicine', 'Dentistry', 'Pharmacy', 'Science', 'Commerce'], tuition: 'NZD 28,000–40,000/yr' },
      { name: 'Victoria University of Wellington', rank: 'Top 250 World', location: 'Wellington', type: 'Research University', programs: ['Law', 'Business', 'Architecture', 'Science', 'Music'], tuition: 'NZD 25,000–38,000/yr' },
      { name: 'University of Canterbury', rank: 'Top 300 World', location: 'Christchurch', type: 'Research University', programs: ['Engineering', 'Science', 'Arts', 'Commerce', 'Education'], tuition: 'NZD 24,000–35,000/yr' },
      { name: 'Massey University', rank: 'Top 500 World', location: 'Palmerston North / Auckland', type: 'Applied University', programs: ['Agriculture', 'Business', 'Design', 'Aviation', 'Veterinary Science'], tuition: 'NZD 22,000–32,000/yr' },
      { name: 'Auckland University of Technology', rank: 'Young University Top 100', location: 'Auckland', type: 'Modern University', programs: ['Business', 'Engineering', 'Communications', 'Health Sciences', 'Computer Science'], tuition: 'NZD 22,000–32,000/yr' },
    ],
    visa: {
      name: 'New Zealand Student Visa',
      processingTime: '4–8 weeks',
      workRights: '20 hours/week during study, full-time during breaks',
      postStudy: 'Post-Study Work Visa: 1–3 years',
      requirements: ['Offer of place from a New Zealand institution', 'Proof of funds: NZD 15,000/year for living costs', 'Return ticket evidence', 'Health and character requirements', 'Medical and chest X-ray (some nationalities)', 'IELTS 5.5+'],
    },
    costs: { tuition: 'NZD 22,000 – 40,000 per year', accommodation: 'NZD 700 – 1,400/month', food: 'NZD 300 – 500/month', transport: 'NZD 100 – 200/month', totalEstimate: 'NZD 35,000 – 60,000/year' },
    requirements: ['WAEC/NECO minimum 5 credits', 'IELTS Academic 5.5–6.5+', 'Statement of Purpose', 'Academic transcripts', 'References'],
    intakes: 'February and July',
    popularCourses: ['Engineering', 'Business', 'Medicine', 'Computer Science', 'Agriculture', 'Tourism', 'Nursing', 'Architecture', 'Film & Media', 'MBA'],
    testimonials: [
      { name: 'Chioma Obi', uni: 'University of Auckland', course: 'MSc Engineering', text: 'New Zealand is beautiful and the people are incredibly welcoming. The team made my admission and visa process stress-free. Loving life in Auckland!', init: 'CO', col: 'bg-teal-700' },
    ],
  },
};

/* ─── MAIN COMPONENT ────────────────────────────────────────── */

export default function StudyAbroadCountry() {
  const { countrySlug } = useParams();
  const data = COUNTRY_DATA[countrySlug];

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState(1);
  const [, setPayRef] = useState('');
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '',
    destinationCountry: data?.country || '',
    program: '', educationLevel: '',
    consultDate: '', consultTime: '',
  });
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [availability, setAvailability] = useState(null);
  const [slotData, setSlotData] = useState(null);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  useEffect(() => {
    if (!showForm) return;
    api.get('/study-abroad/availability')
      .then(({ data: d }) => setAvailability(d))
      .catch(() => {});
  }, [showForm]);

  if (!data) return <Navigate to="/study-abroad" />;

  const handleDateSelect = async (dateStr) => {
    setForm((f) => ({ ...f, consultDate: dateStr, consultTime: '' }));
    setSlotData(null);
    setSlotsLoading(true);
    try {
      const { data: sd } = await api.get(`/study-abroad/slots?date=${dateStr}`);
      setSlotData(sd);
    } catch {
      setSlotData({ enabled: false, slots: [] });
    } finally {
      setSlotsLoading(false);
    }
  };

  const isDayUnavailable = (dateStr, dayOfWeek) => {
    if (!availability) return false;
    const override = availability.dateOverrides?.find((o) => o.date === dateStr);
    if (override) return !override.enabled;
    const key = DAY_KEYS[dayOfWeek];
    return !availability.weeklySchedule?.[key]?.enabled;
  };

  const handleStep1 = async (e) => {
    e.preventDefault();
    if (!form.consultDate) { toast.error('Please select a consultation date.'); return; }
    if (!form.consultTime) { toast.error('Please select a consultation time.'); return; }
    setLoading(true);
    try {
      await api.post('/study-abroad/check-email', { email: form.email });
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError('');
    setCoupon(null);
    try {
      const { data: couponData } = await api.post('/coupons/validate', { code });
      setCoupon(couponData);
    } catch (err) {
      setCouponError(err.response?.data?.message || 'Invalid coupon code.');
    } finally {
      setCouponLoading(false);
    }
  };

  const saveBooking = async (reference, finalAmount) => {
    setPayRef(reference);
    await api.post('/study-abroad/consultation', {
      ...form,
      destinationCountry: data.country,
      reference,
      couponCode: coupon ? couponInput.trim().toUpperCase() : undefined,
      finalAmount,
    });
  };

  const handlePayment = async () => {
    const finalAmount = coupon ? coupon.finalAmount : 10000;

    if (finalAmount === 0) {
      setLoading(true);
      try {
        await saveBooking(`FREE-${couponInput.trim().toUpperCase()}-${Date.now()}`, 0);
        setSubmitted(true);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Booking failed. Please contact us.');
      } finally {
        setLoading(false);
      }
      return;
    }

    initializePaystack({
      email: form.email,
      amount: finalAmount,
      metadata: {
        name: form.fullName,
        phone: form.phone,
        educationLevel: form.educationLevel,
        destination: data.country,
        program: form.program,
        consultDate: form.consultDate,
        consultTime: form.consultTime,
        couponCode: coupon ? couponInput.trim().toUpperCase() : undefined,
      },
      onSuccess: async (reference) => {
        setLoading(true);
        try {
          await saveBooking(reference, finalAmount);
          setSubmitted(true);
        } catch (err) {
          toast.error(
            err.response?.data?.message ||
            'Payment received but booking failed. Contact us with reference: ' + reference
          );
        } finally {
          setLoading(false);
        }
      },
      onClose: () => {},
    });
  };

  const resetForm = () => {
    setShowForm(false);
    setSubmitted(false);
    setStep(1);
    setPayRef('');
    setForm({ fullName: '', email: '', phone: '', destinationCountry: data?.country || '', program: '', educationLevel: '', consultDate: '', consultTime: '' });
    setCouponInput('');
    setCoupon(null);
    setCouponError('');
    setSlotData(null);
    setAvailability(null);
  };



  return (
    <div>

      <PageHero
        label={<><Link to="/study-abroad" className="underline underline-offset-4 decoration-gray-400 hover:text-gray-900">Study abroad</Link> <span aria-hidden="true">/</span> {data.country}</>}
        title={<>Study in <span className="italic">{data.country}</span></>}
        intro={data.tagline}
        image={data.heroImage}
        imageAlt={`Campus scene in ${data.country}`}
      >
        <dl className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5 max-w-2xl">
          {data.quickStats.map(([n, l]) => (
            <div key={l} className="pt-2 border-t border-gray-900 flex flex-col-reverse">
              <dt className="mt-1 text-[13px] text-gray-600">{l}</dt>
              <dd className="font-display text-[1.6rem] leading-none text-gray-900 tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors">
            Book a consultation <ArrowRight size={16} aria-hidden="true" />
          </button>
          <Link to="/study-abroad" className="min-h-11 inline-flex items-center text-[15px] font-semibold text-gray-900 underline underline-offset-4 decoration-gray-400 hover:decoration-gray-900">
            All destinations
          </Link>
        </div>
      </PageHero>

      {/* ── WHY STUDY HERE (with intro) ──────────────────────── */}
      <Section tone="white">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10 mb-14">
          <div className="lg:col-span-5">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-gray-900">
              Why {data.country} <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
          </div>
          <p className="ph-clamp3 lg:col-span-7 text-[17px] sm:text-[18px] leading-relaxed text-gray-700 max-w-[64ch]">{data.intro}</p>
        </div>
        <RuledList items={data.whyStudyHere} />
      </Section>

      {/* ── TOP UNIVERSITIES ─────────────────────────────────── */}
      <Section tone="paper">
        <SectionHead title="Universities" label={`Top picks in ${data.country}`}
          intro="Universities our counsellors recommend most often for Nigerian applicants. Fees are per year for international students." />
        <div className="border-t border-gray-900">
          {data.topUniversities.map(({ name, rank, location, type, programs, tuition }) => (
            <div key={name} className="grid sm:grid-cols-12 gap-x-6 gap-y-2 py-6 border-b border-gray-900/15 items-baseline max-md:grid-cols-[1fr_auto] max-md:gap-y-0.5 max-md:py-3 max-md:items-end">
              <div className="sm:col-span-5 max-md:col-span-2">
                <h3 className="font-display text-[1.45rem] leading-tight text-gray-900">{name}</h3>
                <p className="mt-1 text-[14px] text-gray-600">{location} · {type}</p>
              </div>
              <p className="sm:col-span-3 max-md:col-span-2 text-[14px] text-gray-700">{programs.slice(0, 3).join(', ')}{programs.length > 3 ? ` +${programs.length - 3}` : ''}</p>
              <div className="sm:col-span-3 text-[14px]">
                <span className="block text-gray-900 font-medium tabular-nums">{tuition}</span>
                <span className="block text-gray-600 max-md:text-[12px]">{rank}</span>
              </div>
              <div className="sm:col-span-1 sm:text-right">
                <button type="button" onClick={() => setShowForm(true)} className={`${textLink} text-gray-900`}>Apply</button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setShowForm(true)} className={`mt-12 ${pillPrimary}`}>
          Get a personalised shortlist <ArrowRight size={16} aria-hidden="true" />
        </button>
      </Section>

      {/* ── VISA + COSTS ─────────────────────────────────────── */}
      <Section tone="white">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-16">
          <div className="lg:col-span-6">
            <h2 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-[1] tracking-[-0.03em] text-gray-900">
              The visa <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <p className="mt-3 text-[15px] font-semibold text-gray-900">{data.visa.name}</p>
            <dl className="mt-6 border-t border-gray-900">
              {[['Processing time', data.visa.processingTime], ['Work while studying', data.visa.workRights], ['After graduation', data.visa.postStudy]].map(([k, v]) => (
                <div key={k} className="grid grid-cols-5 gap-4 py-3.5 border-b border-gray-900/15">
                  <dt className="col-span-2 text-[14px] text-gray-600">{k}</dt>
                  <dd className="col-span-3 text-[15px] text-gray-900">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600">What you will need</p>
            <ul className="mt-3">
              {data.visa.requirements.map((req) => (
                <li key={req} className="py-2.5 border-b border-gray-900/10 text-[15px] text-gray-800">— {req}</li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <h2 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-[1] tracking-[-0.03em] text-gray-900">
              The cost <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <p className="mt-3 text-[15px] text-gray-700">Estimated yearly costs for a Nigerian student. Scholarships can reduce tuition significantly.</p>
            <dl className="mt-6 border-t border-gray-900">
              {[['Tuition', data.costs.tuition], ['Accommodation', data.costs.accommodation], ['Food and groceries', data.costs.food], ['Transport', data.costs.transport]].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-3.5 border-b border-gray-900/15">
                  <dt className="text-[15px] text-gray-700">{k}</dt>
                  <dd className="text-[15px] text-gray-900 tabular-nums text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 bg-yellow-400 text-gray-900 p-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em]">Estimated total per year</p>
              <p className="mt-2 font-display font-light text-[2.25rem] leading-none tracking-[-0.02em] tabular-nums">{data.costs.totalEstimate}</p>
            </div>
            <p className="mt-3 text-[13px] text-gray-600">Estimates vary by city, lifestyle and university. We give you a personal breakdown in your consultation.</p>
          </div>
        </div>
      </Section>

      {/* ── REQUIREMENTS + COURSES ───────────────────────────── */}
      <Section tone="deep">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
          <div className="lg:col-span-6">
            <h2 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-[1] tracking-[-0.03em] text-gray-900">
              Entry requirements <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <ul className="mt-6 border-t border-gray-900">
              {data.requirements.map((req) => (
                <li key={req} className="py-3 border-b border-gray-900/15 text-[15px] text-gray-800">{req}</li>
              ))}
            </ul>
            <p className="mt-6 text-[15px] text-gray-800"><span className="font-semibold">Intakes:</span> {data.intakes}</p>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <h2 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-[1] tracking-[-0.03em] text-gray-900">
              Popular courses <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <p className="mt-6 font-display text-[1.35rem] leading-[1.55] text-gray-900">
              {data.popularCourses.join(' · ')}
            </p>
            <button type="button" onClick={() => setShowForm(true)} className={`mt-8 ${pillOutline}`}>
              Get course guidance <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </Section>

      {/* ── TESTIMONIALS ─────────────────────────────────────── */}
      {data.testimonials?.length > 0 && (
        <Section tone="paper">
          <SectionHead title="In their words" label={`Nigerian students in ${data.country}`} />
          <Quotes items={data.testimonials.map((t) => ({ text: t.text, name: t.name, role: `${t.course}, ${t.uni}` }))} />
        </Section>
      )}

      {/* ── CTA ──────────────────────────────────────────────── */}
      <Section tone="forest">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-8 items-end">
          <div className="lg:col-span-8">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.3rem] leading-[1] tracking-[-0.035em] text-white max-w-[18ch]">
              Ready to study in {data.country}?
            </h2>
            <p className="mt-6 text-[17px] leading-relaxed text-white/80 max-w-[54ch]">
              Book a consultation with our {data.country} counsellors. We review your profile and tell you which universities you can realistically get into.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap items-center gap-x-6 gap-y-3 lg:justify-end">
            <button type="button" onClick={() => setShowForm(true)} className={pillMarigold}>
              Book a consultation <ArrowRight size={16} aria-hidden="true" />
            </button>
            <Link to="/study-abroad" className={`${textLink} text-white`}>All destinations</Link>
          </div>
        </div>
      </Section>

      {/* ── CONSULTATION BOOKING MODAL ───────────────────────── */}
      {showForm && (() => {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
        const calYear = calMonth.getFullYear();
        const calMonthIdx = calMonth.getMonth();
        const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();
        const firstDay = new Date(calYear, calMonthIdx, 1).getDay();
        const canGoPrev = calMonth > new Date(today.getFullYear(), today.getMonth(), 1);
        const fmtDate = (ds) => {
          if (!ds) return '';
          const [y, m, d] = ds.split('-');
          return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        };
        const totalAmount = coupon ? coupon.finalAmount : 10000;

        return (
          <div className="fixed inset-0 bg-black/70 z-[70] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div role="dialog" aria-modal="true" aria-label="Book a consultation" className="relative bg-white w-full max-w-4xl my-auto overflow-hidden flex flex-col md:flex-row">

              {/* ── Close button ── */}
              <button onClick={resetForm}
                aria-label="Close" className="absolute top-3 right-3 z-20 w-11 h-11 flex items-center justify-center rounded-full text-white md:text-gray-900 hover:bg-black/10 transition">
                <X size={16} />
              </button>

              {/* ── LEFT SIDEBAR ── */}
              <ConsultAside country={data.country} />

              {/* ── RIGHT PANEL ── */}
              <div className="flex-1 min-w-0 flex flex-col max-h-[92vh] md:max-h-none overflow-y-auto">

                <ConsultMobileHeader country={data.country} />
                {!submitted && <ConsultSteps step={step} />}

                {/* ── SUCCESS ── */}
                {submitted && (
                  <div className="flex flex-col items-center justify-center p-8 text-center flex-1">
                    <div className="w-16 h-16 bg-green-700 text-white rounded-full flex items-center justify-center mx-auto mb-5">
                      <CheckCircle size={30} className="text-white" />
                    </div>
                    <h3 className="font-display font-light text-[2.2rem] leading-none tracking-[-0.02em] text-gray-900 mb-3">Booking confirmed</h3>
                    <p className="text-gray-500 text-sm mb-5">Thank you, <strong className="text-gray-800">{form.fullName}</strong>. Your slot has been reserved.</p>
                    <div className="w-full max-w-sm bg-gray-50 border border-gray-100 rounded-2xl overflow-hidden mb-5 text-left">
                      <div className="border-b border-gray-900 px-5 py-3">
                        <p className="text-gray-600 text-[12px] font-semibold uppercase tracking-[0.16em]">Booking details</p>
                      </div>
                      <div className="divide-y divide-gray-100">
                        {[
                          [Clock, fmtDate(form.consultDate)],
                          [Star, form.consultTime],
                          [MapPin, data.country],
                          [Mail, form.email],
                        ].map(([Icon, val], i) => (
                          <div key={i} className="flex items-center gap-3 px-5 py-3">
                            <div className="w-7 h-7 border border-gray-900/15 rounded-lg flex items-center justify-center shrink-0">
                              <Icon size={13} className="text-green-700" />
                            </div>
                            <span className="text-sm text-gray-700 font-medium">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-400 text-xs max-w-xs mb-6">
                      A confirmation has been sent to <strong className="text-gray-600">{form.email}</strong> and via WhatsApp to <strong className="text-gray-600">{form.phone}</strong>.
                    </p>
                    <button onClick={resetForm}
                      className="bg-gray-900 text-white px-10 h-12 rounded-full font-semibold hover:bg-green-700 transition text-[15px]">
                      Done
                    </button>
                  </div>
                )}

                {/* ── STEP 1 ── */}
                {!submitted && step === 1 && (
                  <form onSubmit={handleStep1} className="p-5 sm:p-6">
                    <div className="grid md:grid-cols-2 gap-5 lg:gap-6">

                      {/* Left — personal info */}
                      <div className="space-y-3">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em]">Your Information</p>
                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Full Name <span className="text-red-400">*</span></label>
                          <input type="text" required value={form.fullName}
                            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                            placeholder="e.g. Chukwuemeka Obi" />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-bold text-gray-600 mb-1.5">Email <span className="text-red-400">*</span></label>
                            <input type="email" required value={form.email}
                              onChange={(e) => setForm({ ...form, email: e.target.value })}
                              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                              placeholder="you@email.com" />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-gray-600 mb-1.5">Phone <span className="text-red-400">*</span></label>
                            <input type="tel" required value={form.phone}
                              onChange={(e) => setForm({ ...form, phone: e.target.value })}
                              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                              placeholder="+234 800..." />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Destination</label>
                          <div className="flex items-center gap-2 border border-green-200 bg-green-50 rounded-xl px-4 py-2.5">
                            <FlagImg code={data.code} w={40} className="h-4 rounded-sm shrink-0" />
                            <span className="text-sm font-bold text-green-800">{data.country}</span>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Program / Course of Interest</label>
                          <input value={form.program}
                            onChange={(e) => setForm({ ...form, program: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                            placeholder="e.g. Computer Science, MBA, Nursing" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Highest Education Level <span className="text-red-400">*</span></label>
                          <select required value={form.educationLevel}
                            onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition text-gray-700 appearance-none">
                            <option value="">Select level</option>
                            <option>WAEC / SSCE (Secondary School)</option>
                            <option>OND (Ordinary National Diploma)</option>
                            <option>HND (Higher National Diploma)</option>
                            <option>B.Sc / B.A (Bachelor's Degree)</option>
                            <option>M.Sc / M.A (Master's Degree)</option>
                            <option>PhD</option>
                            <option>Other</option>
                          </select>
                        </div>
                      </div>

                      {/* Right — calendar + time slots */}
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em] mb-3">Select Date & Time <span className="text-red-400">*</span></p>
                        <div className="bg-gray-50 border border-gray-100 rounded-2xl p-3.5">
                          <div className="flex items-center justify-between mb-3">
                            <button type="button" onClick={() => setCalMonth(new Date(calYear, calMonthIdx - 1, 1))}
                              disabled={!canGoPrev}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white border border-transparent hover:border-gray-200 disabled:opacity-25 transition">
                              <ChevronLeft size={14} className="text-gray-500" />
                            </button>
                            <span className="text-sm font-bold text-gray-800">
                              {calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                            </span>
                            <button type="button" onClick={() => setCalMonth(new Date(calYear, calMonthIdx + 1, 1))}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white border border-transparent hover:border-gray-200 transition">
                              <ChevronRight size={14} className="text-gray-500" />
                            </button>
                          </div>
                          <div className="grid grid-cols-7 mb-1">
                            {['S','M','T','W','T','F','S'].map((d, i) => (
                              <div key={i} className="text-center text-[10px] font-bold text-gray-400 py-1">{d}</div>
                            ))}
                          </div>
                          <div className="grid grid-cols-7 gap-0.5">
                            {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
                            {Array.from({ length: daysInMonth }).map((_, i) => {
                              const day = i + 1;
                              const date = new Date(calYear, calMonthIdx, day);
                              const isPast = date < today;
                              const dateStr = `${calYear}-${String(calMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                              const isSelected = form.consultDate === dateStr;
                              const isToday = dateStr === todayStr;
                              const isUnavail = !isPast && isDayUnavailable(dateStr, date.getDay());
                              const disabled = isPast || isUnavail;
                              return (
                                <button key={day} type="button" disabled={disabled}
                                  onClick={() => handleDateSelect(dateStr)}
                                  title={isUnavail ? 'Not available' : undefined}
                                  className={`aspect-square rounded-full text-[11px] font-semibold transition-all flex items-center justify-center
 ${isPast ? 'text-gray-300 cursor-not-allowed' :
                                      isUnavail ? 'text-gray-300 cursor-not-allowed' :
                                      isSelected ? 'bg-green-600 text-white shadow-md scale-110' :
                                      isToday ? 'ring-2 ring-green-500 text-green-700 font-bold' :
                                      'hover:bg-green-100 text-gray-700 hover:text-green-700'}`}>
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        {form.consultDate && (
                          <div className="mt-2 px-1">
                            <p className="text-[11px] text-green-700 font-semibold">{fmtDate(form.consultDate)}</p>
                          </div>
                        )}
                        {form.consultDate && (
                          <div className="mt-3">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em] mb-2">Available Times</p>
                            {slotsLoading ? (
                              <div className="flex items-center justify-center gap-2 py-5 text-gray-400 text-xs bg-gray-50 rounded-xl">
                                <span className="w-4 h-4 border-2 border-gray-200 border-t-green-500 rounded-full animate-spin" />
                                Fetching available times…
                              </div>
                            ) : !slotData?.enabled || !slotData?.slots?.length ? (
                              <div className="py-4 px-4 bg-amber-50 border border-amber-100 rounded-xl text-center">
                                <p className="text-xs text-amber-700 font-semibold">No slots available on this date</p>
                                <p className="text-[11px] text-amber-500 mt-0.5">Please select a different date</p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-3 gap-1.5">
                                {slotData.slots.map(({ time, booked }) => (
                                  <button key={time} type="button" disabled={booked}
                                    onClick={() => !booked && setForm({ ...form, consultTime: time })}
                                    className={`py-2 px-1 rounded-xl text-[11px] font-bold border transition-all flex flex-col items-center gap-0.5
 ${booked
                                        ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed'
                                        : form.consultTime === time
                                          ? 'bg-green-600 text-white border-green-600 shadow-md scale-105'
                                          : 'bg-white border-gray-200 text-gray-600 hover:border-green-400 hover:text-green-700 hover:bg-green-50'}`}>
                                    <Clock size={10} className={booked ? 'text-gray-300' : form.consultTime === time ? 'text-green-200' : 'text-gray-400'} />
                                    {booked ? <span className="text-[9px]">Booked</span> : time}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-gray-100 flex gap-3">
                      <button type="button" onClick={resetForm}
                        className="px-5 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition">
                        Cancel
                      </button>
                      <button type="submit" disabled={loading}
                        className="flex-1 bg-gray-900 text-white rounded-full min-h-12 py-3 text-[15px] font-semibold hover:bg-green-700 disabled:opacity-60 transition-all flex items-center justify-center gap-2 shadow-lg ">
                        {loading
                          ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Checking…</>
                          : <>Continue to Review <ArrowRight size={15} /></>}
                      </button>
                    </div>
                  </form>
                )}

                {/* ── STEP 2 ── */}
                {!submitted && step === 2 && (
                  <div className="p-5 sm:p-6">
                    <div className="border border-gray-100 rounded-2xl overflow-hidden mb-4 shadow-sm">
                      <div className="bg-green-800 px-5 py-3 flex items-center justify-between">
                        <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">Booking Summary</p>
                        <button type="button" onClick={() => setStep(1)}
                          className="text-green-300 text-[10px] font-semibold hover:text-white transition">
                          Edit details
                        </button>
                      </div>
                      <div className="divide-y divide-gray-50 bg-white">
                        {[
                          [GraduationCap, 'Consultation', `${data.country} Advisory Session`],
                          [Clock, 'Date & Time', `${fmtDate(form.consultDate)} · ${form.consultTime}`],
                          [MapPin, 'Destination', data.country],
                          [BookOpen, 'Program', form.program || '—'],
                          [Globe, 'Education', form.educationLevel || '—'],
                          [Mail, 'Email', form.email],
                          [Phone, 'WhatsApp', form.phone],
                        ].map(([Icon, label, value]) => (
                          <div key={label} className="flex items-start gap-3 px-5 py-2.5">
                            <div className="w-6 h-6 rounded-lg border border-gray-900/15 flex items-center justify-center shrink-0 mt-0.5">
                              <Icon size={11} className="text-green-700" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] text-gray-400 font-semibold">{label}</p>
                              <p className="text-xs text-gray-800 font-semibold truncate">{value}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em] mb-2">Have a coupon code?</label>
                      <div className="flex gap-2">
                        <input
                          value={couponInput}
                          onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCoupon(null); setCouponError(''); }}
                          onKeyDown={(e) => e.key === 'Enter' && applyCoupon()}
                          className={`flex-1 border rounded-xl px-4 py-2.5 text-sm font-mono tracking-[0.2em] focus:outline-none focus:ring-2 transition
 ${coupon ? 'border-green-400 bg-green-50 text-green-800 focus:ring-green-400'
                              : couponError ? 'border-red-300 bg-red-50 focus:ring-red-400'
                              : 'border-gray-200 bg-gray-50 focus:ring-green-500'}`}
                          placeholder="ENTER CODE"
                          disabled={!!coupon}
                        />
                        {coupon ? (
                          <button type="button" onClick={() => { setCoupon(null); setCouponInput(''); setCouponError(''); }}
                            className="px-4 py-2.5 text-xs font-bold border border-gray-200 rounded-xl text-gray-500 hover:bg-gray-100 transition whitespace-nowrap">
                            Remove
                          </button>
                        ) : (
                          <button type="button" onClick={applyCoupon} disabled={couponLoading || !couponInput.trim()}
                            className="px-5 py-2.5 text-xs font-bold bg-gray-900 text-white rounded-full hover:bg-gray-700 disabled:opacity-40 transition whitespace-nowrap">
                            {couponLoading ? '…' : 'Apply'}
                          </button>
                        )}
                      </div>
                      {coupon && (
                        <p className="mt-1.5 text-xs font-semibold text-green-700 flex items-center gap-1">
                          <CheckCircle size={11} /> {coupon.message}
                        </p>
                      )}
                      {couponError && (
                        <p className="mt-1.5 text-xs font-semibold text-red-500">{couponError}</p>
                      )}
                    </div>

                    <div className="bg-green-50 border border-green-100 rounded-2xl p-4 mb-5">
                      <div className="flex justify-between items-center text-sm mb-2">
                        <span className="text-gray-500">Consultation Fee</span>
                        <span className={coupon ? 'line-through text-gray-400' : 'font-semibold text-gray-900'}>₦10,000</span>
                      </div>
                      {coupon && coupon.discountAmount > 0 && (
                        <div className="flex justify-between items-center text-sm mb-2">
                          <span className="text-green-700 font-medium">Discount {coupon.type === 'full' ? '(100%)' : `(${coupon.value}%)`}</span>
                          <span className="font-semibold text-green-700">− ₦{coupon.discountAmount.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center pt-3 border-t border-green-200">
                        <span className="font-bold text-gray-900">Total Due</span>
                        <span className="text-2xl font-extrabold text-green-700">
                          {totalAmount === 0 ? 'FREE' : `₦${totalAmount.toLocaleString()}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button type="button" onClick={() => setStep(1)}
                        className="flex items-center gap-1.5 px-5 py-3.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition">
                        <ChevronLeft size={14} /> Back
                      </button>
                      <button type="button" onClick={handlePayment} disabled={loading}
                        className="flex-1 bg-gray-900 text-white rounded-full min-h-12 py-3 text-[15px] font-semibold hover:bg-green-700 disabled:opacity-60 transition-all flex items-center justify-center gap-2 shadow-lg ">
                        {loading
                          ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Processing…</>
                          : totalAmount === 0
                            ? <>Confirm Free Booking <ArrowRight size={15} /></>
                            : <><Shield size={14} /> Pay ₦{totalAmount.toLocaleString()} <ArrowRight size={15} /></>}
                      </button>
                    </div>
                    <p className="text-center text-[10px] text-gray-400 mt-3">
                      {totalAmount === 0 ? 'No payment required — coupon covers the full fee' : 'Payments are secured and encrypted by Paystack'}
                    </p>
                  </div>
                )}

              </div>{/* end right panel */}
            </div>{/* end modal card */}
          </div>
        );
      })()}
    </div>
  );
}
