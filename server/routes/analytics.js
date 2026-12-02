// Admin analytics: one request returns everything the admin overview charts need.
// GET /api/admin/analytics?days=30   (7 | 30 | 90 | 365)
const express = require('express');
const { protect } = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Subscription = require('../models/Subscription');
const StudyAbroadApplication = require('../models/StudyAbroadApplication');
const AdmissionApplication = require('../models/AdmissionApplication');
const School = require('../models/School');
const TutorProfile = require('../models/TutorProfile');

const router = express.Router();
const TZ = 'Africa/Lagos';
const ALLOWED = [7, 30, 90, 365];

const dayKey = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: field, timezone: TZ } });

/** Daily counts (and optional sums) grouped by a category field, for docs created in [from, to). */
async function daily(Model, { from, to, dateField = 'createdAt', match = {}, groupBy, sum }) {
  const rows = await Model.aggregate([
    { $match: { ...match, [dateField]: { $gte: from, $lt: to } } },
    {
      $group: {
        _id: { day: dayKey(`$${dateField}`), key: groupBy ? `$${groupBy}` : 'all' },
        count: { $sum: 1 },
        ...(sum ? { total: { $sum: { $ifNull: [`$${sum}`, 0] } } } : {}),
      },
    },
  ]);
  return rows.map((r) => ({ day: r._id.day, key: r._id.key ?? 'unknown', count: r.count, total: r.total ?? 0 }));
}

async function countBy(Model, field, match = {}, limit = 0) {
  const pipeline = [
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ];
  if (limit) pipeline.push({ $limit: limit });
  const rows = await Model.aggregate(pipeline);
  return rows.map((r) => ({ key: r._id ?? 'unknown', count: r.count }));
}

const sumOf = (rows, f = 'count') => rows.reduce((s, r) => s + (r[f] || 0), 0);

router.get('/', protect, isAdmin, async (req, res) => {
  try {
    const days = ALLOWED.includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const now = new Date();
    const end = new Date(now); end.setHours(24, 0, 0, 0);                // end of today
    const from = new Date(end); from.setDate(from.getDate() - days);    // start of range
    const prevFrom = new Date(from); prevFrom.setDate(prevFrom.getDate() - days);

    const range = { from, to: end };
    const prev = { from: prevFrom, to: from };
    const notCancelled = { status: { $ne: 'cancelled' } };

    const [
      signups, signupsPrev,
      bookings, bookingsPrev,
      bookingPay, bookingPayPrev,
      subs, subsPrev,
      admissions, admissionsPrev,
      apps, appsPrev,
      bookingStatus, appStatus, appCountries,
      schoolStatus, schoolStates, tutorSubjects,
      usersByRole, activeTutors, pendingTutors, activeSubs,
    ] = await Promise.all([
      daily(User, { ...range, match: { role: { $ne: 'admin' } }, groupBy: 'role' }),
      daily(User, { ...prev, match: { role: { $ne: 'admin' } } }),
      daily(Booking, { ...range, groupBy: 'service' }),
      daily(Booking, { ...prev }),
      daily(Booking, { ...range, match: { ...notCancelled, amountPaid: { $gt: 0 } }, groupBy: 'service', sum: 'amountPaid' }),
      daily(Booking, { ...prev, match: { ...notCancelled, amountPaid: { $gt: 0 } }, sum: 'amountPaid' }),
      daily(Subscription, { ...range, dateField: 'startDate', match: { status: { $in: ['active', 'expired'] } }, sum: 'monthlyRate' }),
      daily(Subscription, { ...prev, dateField: 'startDate', match: { status: { $in: ['active', 'expired'] } }, sum: 'monthlyRate' }),
      daily(AdmissionApplication, { ...range, match: { paymentStatus: 'paid' }, sum: 'amount' }),
      daily(AdmissionApplication, { ...prev, match: { paymentStatus: 'paid' }, sum: 'amount' }),
      daily(StudyAbroadApplication, { ...range }),
      daily(StudyAbroadApplication, { ...prev }),
      countBy(Booking, 'status', { createdAt: { $gte: from, $lt: end } }),
      countBy(StudyAbroadApplication, 'status'),
      countBy(StudyAbroadApplication, 'destinationCountry', {}, 6),
      countBy(School, 'status'),
      countBy(School, 'state', { status: 'approved' }, 8),
      TutorProfile.aggregate([
        { $match: { isActive: true } },
        { $unwind: '$subjects' },
        { $group: { _id: '$subjects', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]).then((r) => r.map((x) => ({ key: x._id, count: x.count }))),
      countBy(User, 'role', { role: { $ne: 'admin' } }),
      TutorProfile.countDocuments({ isActive: true }),
      TutorProfile.countDocuments({ isActive: false }),
      Subscription.countDocuments({ status: 'active' }),
    ]);

    // Revenue, by day and source. Each source is labelled in the response so the UI can say what it covers.
    const revenue = [
      ...bookingPay.map((r) => ({ day: r.day, key: r.key === 'tutoring-session' ? 'first-sessions' : r.key === 'study-abroad-consultation' ? 'consultations' : 'other', total: r.total })),
      ...subs.map((r) => ({ day: r.day, key: 'subscriptions', total: r.total })),
      ...admissions.map((r) => ({ day: r.day, key: 'admission-forms', total: r.total })),
    ];
    const revenueTotal = sumOf(revenue, 'total');
    const revenuePrev = sumOf(bookingPayPrev, 'total') + sumOf(subsPrev, 'total') + sumOf(admissionsPrev, 'total');

    res.json({
      days,
      from, to: end, timezone: TZ,
      totals: {
        signups: { value: sumOf(signups), previous: sumOf(signupsPrev) },
        bookings: { value: sumOf(bookings), previous: sumOf(bookingsPrev) },
        revenue: { value: revenueTotal, previous: revenuePrev },
        applications: { value: sumOf(apps), previous: sumOf(appsPrev) },
      },
      series: {
        signups,          // [{day, key: role, count}]
        bookings,         // [{day, key: service, count}]
        revenue,          // [{day, key: source, total}]
        applications: apps,
      },
      breakdowns: {
        bookingStatus, appStatus, appCountries, schoolStatus, schoolStates, tutorSubjects, usersByRole,
      },
      snapshot: { activeTutors, pendingTutors, activeSubscriptions: activeSubs },
      notes: {
        revenue: 'Includes first-session and consultation payments recorded on bookings, subscription start payments (monthly rate) and paid admission forms. Booking payments are recorded from the date this field was added.',
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
