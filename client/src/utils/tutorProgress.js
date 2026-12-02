// How complete a "Become a tutor" application is.
// Shared by the registration page and the "your profile is X% complete" banner,
// so both always show the same number.

const filled = (v) => typeof v === 'string' ? v.trim().length > 0 : v !== null && v !== undefined && v !== '';

// step: index into the registration steps the item belongs to
// required: needed before the application can be submitted
export const TUTOR_CHECKLIST = [
  { key: 'headline',     step: 0, required: true,  label: 'Headline',            done: (f) => (f.headline || '').trim().length >= 10 },
  { key: 'bio',          step: 0, required: true,  label: 'Bio',                 done: (f) => (f.bio || '').trim().length >= 50 },
  { key: 'experience',   step: 0, required: false, label: 'Experience or qualifications',
    done: (f) => Number(f.yearsExperience) > 0 || (f.qualifications || []).some((q) => filled(q?.title)) },
  { key: 'subjects',     step: 1, required: true,  label: 'Subjects',            done: (f) => (f.subjects || []).length > 0 },
  { key: 'levels',       step: 1, required: true,  label: 'Student levels',      done: (f) => (f.levels || []).length > 0 },
  { key: 'teachingMode', step: 1, required: true,  label: 'Teaching mode',       done: (f) => (f.teachingMode || []).length > 0 },
  { key: 'location',     step: 1, required: false, label: 'Location',            done: (f) => filled(f.state) || filled(f.city) },
  { key: 'photo',        step: 2, required: false, label: 'Profile photo',       done: (f) => filled(f.profilePhotoUrl) },
  { key: 'idDoc',        step: 2, required: true,  label: 'Means of identification', done: (f) => !!f.idDoc },
  { key: 'addressDoc',   step: 2, required: true,  label: 'Proof of address',    done: (f) => !!f.addressDoc },
  { key: 'rate',         step: 3, required: false, label: 'Hourly rate',         done: (f) => Number(f.hourlyRateNaira) > 0 },
  { key: 'terms',        step: 4, required: true,  label: 'Signed terms',
    done: (f) => !!f.termsAccepted && (f.termsFullName || '').trim().length >= 3 },
];

export function tutorProgress(form = {}) {
  const done = TUTOR_CHECKLIST.filter((item) => item.done(form));
  const missing = TUTOR_CHECKLIST.filter((item) => !item.done(form));
  return {
    percent: Math.round((done.length / TUTOR_CHECKLIST.length) * 100),
    done,
    missing,
    missingRequired: missing.filter((item) => item.required),
  };
}
