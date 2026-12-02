// Analytics blocks for each role dashboard. Every number comes from records the user
// already owns (bookings, subscriptions, applications, payroll, school stats) — nothing is invented.
import { useEffect, useMemo, useState } from 'react';
import api from '../../utils/api';
import {
  ChartCard, ColumnChart, columnTable, StatTile, SegmentedBar, BarList, RangeTabs, Meter,
} from '../charts/Charts';
import { bucketize, rowsFromRecords, fmtNum, isoDay } from '../charts/chartUtils';

const PERIOD = { 30: '30 days', 90: '90 days', 365: '12 months' };
const RANGE_OPTIONS = [[30, '30 days'], [90, '90 days'], [365, '12 months']];
const DAY = 86400000;

const sumBuckets = (b) => b.map((x) => Object.values(x.values).reduce((s, v) => s + v, 0));
const allZero = (b) => sumBuckets(b).every((v) => !v);
const inRange = (d, from, to) => { const t = +new Date(d); return t >= from && t < to; };

/** Section heading + range filter in one row, above everything it scopes. */
export function ActivityHeader({ title = 'Your activity', days, setDays, note }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-[1.6rem] leading-none text-gray-900">{title}</h2>
        {note && <p className="mt-1.5 text-[13px] text-gray-600">{note}</p>}
      </div>
      {setDays && <RangeTabs value={days} onChange={setDays} options={RANGE_OPTIONS} />}
    </div>
  );
}

/** Splits records into the current window and the window before it, for deltas. */
function windows(records, days, dateOf) {
  const end = new Date(); end.setHours(24, 0, 0, 0);
  const to = +end, from = to - days * DAY, prevFrom = from - days * DAY;
  const cur = records.filter((r) => dateOf(r) && inRange(dateOf(r), from, to));
  const prev = records.filter((r) => dateOf(r) && inRange(dateOf(r), prevFrom, from));
  return { cur, prev };
}

const STATUS_SERIES = [
  { key: 'completed', label: 'Completed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'pending', label: 'Pending' },
  { key: 'cancelled', label: 'Cancelled' },
];

/* ── Tutor ─────────────────────────────────────────────────────── */

export function TutorAnalytics({ bookings = [], profile }) {
  const [days, setDays] = useState(90);
  const [subs, setSubs] = useState([]);
  useEffect(() => {
    api.get('/subscriptions/tutor').then(({ data }) => setSubs(data.subscriptions || [])).catch(() => {});
  }, []);

  const created = windows(bookings, days, (b) => b.createdAt);
  const held = windows(bookings, days, (b) => b.date);
  const completedNow = held.cur.filter((b) => b.status === 'completed').length;
  const completedPrev = held.prev.filter((b) => b.status === 'completed').length;
  const students = new Set(held.cur.filter((b) => b.status !== 'cancelled').map((b) => b.user?._id || b.user || b.email)).size;
  const studentsPrev = new Set(held.prev.filter((b) => b.status !== 'cancelled').map((b) => b.user?._id || b.user || b.email)).size;
  const upcoming = bookings.filter((b) => new Date(b.date) >= new Date() && !['cancelled', 'completed'].includes(b.status)).length;
  const activeSubs = subs.filter((s) => s.status === 'active');
  const monthly = activeSubs.reduce((s, x) => s + (x.monthlyRate || 0), 0);

  const sessionB = bucketize(rowsFromRecords(bookings, { dateOf: (b) => b.date, keyOf: (b) => b.status }), { days });
  const bookedB = bucketize(rowsFromRecords(bookings, { keyOf: () => 'booked' }), { days });
  const mix = [
    { label: 'First sessions', value: held.cur.filter((b) => b.isTrial).length },
    { label: 'Subscription sessions', value: held.cur.filter((b) => b.subscriptionId).length },
    { label: 'Other sessions', value: held.cur.filter((b) => !b.isTrial && !b.subscriptionId).length },
  ];
  const cancelRate = held.cur.length ? held.cur.filter((b) => b.status === 'cancelled').length / held.cur.length * 100 : 0;
  const period = PERIOD[days];

  return (
    <section className="space-y-5" aria-label="Your teaching activity">
      <ActivityHeader title="Your teaching" days={days} setDays={setDays} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="New bookings" value={created.cur.length} previous={created.prev.length} periodLabel={period} trend={sumBuckets(bookedB)} />
        <StatTile label="Sessions completed" value={completedNow} previous={completedPrev} periodLabel={period} />
        <StatTile label="Students taught" value={students} previous={studentsPrev} periodLabel={period} />
        <StatTile label="Upcoming sessions" value={upcoming} note="Scheduled from today" />
      </div>
      <div className="grid xl:grid-cols-3 gap-4 xl:items-start">
        <ChartCard className="xl:col-span-2" title="Sessions by status" subtitle={`By session date, last ${period}`}
          empty={allZero(sessionB)} emptyText={`No sessions in the last ${period}. Share your profile link to get your first booking.`}
          table={columnTable(sessionB, STATUS_SERIES)}>
          <ColumnChart buckets={sessionB} series={STATUS_SERIES} label="Sessions by status" />
        </ChartCard>
        <div className="space-y-4">
          <ChartCard title="Session mix" subtitle={`Last ${period}`} empty={!held.cur.length} emptyText="No sessions yet."
            table={{ columns: [{ key: 'label', label: 'Type' }, { key: 'value', label: 'Sessions', format: fmtNum }], rows: mix }}>
            <SegmentedBar parts={mix} label="Session mix" />
          </ChartCard>
          <ChartCard title="Weekly plans">
            <p className="text-[2rem] leading-none font-semibold text-gray-900">{activeSubs.length}</p>
            <p className="mt-1.5 text-[13px] text-gray-600">active subscriber{activeSubs.length === 1 ? '' : 's'}{monthly > 0 && <> · ₦{fmtNum(monthly)} a month</>}</p>
            {held.cur.length > 0 && <div className="mt-5"><Meter label="Cancelled sessions" value={cancelRate} /></div>}
            {profile?.rating > 0 && <p className="mt-4 text-[13px] text-gray-700">Rating <span className="font-semibold text-gray-900">{profile.rating.toFixed(1)}</span> from {profile.reviewCount} review{profile.reviewCount === 1 ? '' : 's'}</p>}
          </ChartCard>
        </div>
      </div>
    </section>
  );
}

/** Earnings tab: net payroll by month, paid out vs still pending. */
export function TutorEarningsChart({ sym = '₦' }) {
  const [records, setRecords] = useState(null);
  useEffect(() => {
    api.get('/tutors/me/earnings', { params: { limit: 500 } })
      .then(({ data }) => setRecords(data.records || []))
      .catch(() => setRecords([]));
  }, []);
  const series = [{ key: 'paid', label: 'Paid out' }, { key: 'pending', label: 'Pending' }];
  const buckets = useMemo(() => bucketize(rowsFromRecords(records || [], {
    keyOf: (r) => (r.status === 'disbursed' ? 'paid' : r.status === 'rejected' ? 'rejected' : 'pending'),
    valueFn: (r) => r.netAmount || 0,
  }), { days: 365, field: 'total' }), [records]);
  const fmt = (v) => `${sym}${fmtNum(v)}`;
  const fmtAxis = (v) => `${sym}${v >= 10000 ? `${Math.round(v / 1000)}K` : fmtNum(v)}`;
  return (
    <ChartCard title="Earnings by month" subtitle="Net of platform fee, last 12 months" busy={records === null}
      empty={records !== null && allZero(buckets)} emptyText="No earnings recorded yet. They appear here after your first paid session."
      table={columnTable(buckets, series, fmt)}>
      <ColumnChart buckets={buckets} series={series} format={fmt} axisFormat={fmtAxis} label="Earnings by month" />
    </ChartCard>
  );
}

/* ── Student ───────────────────────────────────────────────────── */

const APP_LABELS = { submitted: 'Submitted', 'in-review': 'In review', 'documents-requested': 'Documents requested', admitted: 'Admitted', rejected: 'Rejected' };

export function StudentAnalytics({ applications = [], consultations = [] }) {
  const [days, setDays] = useState(90);
  const [sessions, setSessions] = useState(null);
  const [subs, setSubs] = useState([]);
  useEffect(() => {
    api.get('/bookings/my?service=tutoring-session').then(({ data }) => setSessions(data.bookings || [])).catch(() => setSessions([]));
    api.get('/subscriptions/my').then(({ data }) => setSubs(data.subscriptions || [])).catch(() => {});
  }, []);
  const list = sessions || [];
  const held = windows(list, days, (b) => b.date);
  const done = held.cur.filter((b) => b.status === 'completed').length;
  const donePrev = held.prev.filter((b) => b.status === 'completed').length;
  const upcoming = list.filter((b) => new Date(b.date) >= new Date() && !['cancelled', 'completed'].includes(b.status)).length;
  const tutors = new Set(held.cur.filter((b) => b.status !== 'cancelled').map((b) => b.tutorId?._id || b.tutorId)).size;
  const sessionB = bucketize(rowsFromRecords(list, { dateOf: (b) => b.date, keyOf: (b) => b.status }), { days });
  const appParts = Object.entries(applications.reduce((m, a) => ({ ...m, [a.status]: (m[a.status] || 0) + 1 }), {}))
    .map(([k, v]) => ({ label: APP_LABELS[k] || k, value: v }));
  const period = PERIOD[days];
  const hasTutoring = list.length > 0 || subs.length > 0;

  return (
    <section className="space-y-5" aria-label="Your learning activity">
      <ActivityHeader title="Your progress" days={days} setDays={setDays} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="Sessions completed" value={done} previous={donePrev} periodLabel={period} trend={sumBuckets(sessionB)} />
        <StatTile label="Upcoming sessions" value={upcoming} note="Scheduled from today" />
        <StatTile label="Tutors you learned with" value={tutors} note={`Last ${period}`} />
        <StatTile label="Study abroad applications" value={applications.length} note={`${consultations.length} consultation${consultations.length === 1 ? '' : 's'} booked`} />
      </div>
      <div className="grid xl:grid-cols-3 gap-4 xl:items-start">
        <ChartCard className="xl:col-span-2" title="Tutoring sessions" subtitle={`By session date, last ${period}`} busy={sessions === null}
          empty={sessions !== null && allZero(sessionB)}
          emptyText={hasTutoring ? `No sessions in the last ${period}.` : 'No tutoring sessions yet. Book a discounted first session to get started.'}
          table={columnTable(sessionB, STATUS_SERIES)}>
          <ColumnChart buckets={sessionB} series={STATUS_SERIES} label="Tutoring sessions" />
        </ChartCard>
        <ChartCard title="Applications" subtitle="All time" empty={!applications.length} emptyText="No study abroad applications yet."
          table={{ columns: [{ key: 'label', label: 'Status' }, { key: 'value', label: 'Applications', format: fmtNum }], rows: appParts }}>
          <SegmentedBar parts={appParts.slice(0, 5)} label="Applications by status" />
        </ChartCard>
      </div>
    </section>
  );
}

/* ── Parent ────────────────────────────────────────────────────── */

const ADMISSION_LABELS = { pending: 'Pending', under_review: 'Under review', admitted: 'Admitted', rejected: 'Not admitted' };

export function ParentAnalytics({ visits = [] }) {
  const [admissions, setAdmissions] = useState([]);
  useEffect(() => {
    api.get('/admission/my').then(({ data }) => setAdmissions(data.applications || data.admissions || [])).catch(() => {});
  }, []);
  const visitSeries = [{ key: 'confirmed', label: 'Confirmed' }, { key: 'pending', label: 'Pending' }, { key: 'completed', label: 'Completed' }, { key: 'cancelled', label: 'Cancelled' }];
  const visitB = bucketize(rowsFromRecords(visits, { dateOf: (v) => v.date, keyOf: (v) => v.status }), { days: 365 });
  const admissionParts = Object.entries(admissions.reduce((m, a) => ({ ...m, [a.status]: (m[a.status] || 0) + 1 }), {}))
    .map(([k, v]) => ({ label: ADMISSION_LABELS[k] || k, value: v }));
  const schools = new Set(visits.map((v) => v.schoolId?._id || v.schoolId).filter(Boolean)).size;
  const upcoming = visits.filter((v) => new Date(v.date) >= new Date() && v.status !== 'cancelled').length;
  const spent = admissions.reduce((s, a) => s + (a.paymentStatus === 'paid' ? a.amount || 0 : 0), 0);

  return (
    <section className="space-y-5" aria-label="Your school search">
      <ActivityHeader title="Your school search" note="Last 12 months" />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="School visits booked" value={visits.length} note="All time" />
        <StatTile label="Upcoming visits" value={upcoming} note="Scheduled from today" />
        <StatTile label="Schools visited or booked" value={schools} note="Distinct schools" />
        <StatTile label="Admission forms" value={admissions.length} note={spent ? `₦${fmtNum(spent)} in form fees` : 'Submitted online'} />
      </div>
      <div className="grid xl:grid-cols-3 gap-4 xl:items-start">
        <ChartCard className="xl:col-span-2" title="School visits by month" subtitle="By visit date" empty={allZero(visitB)}
          emptyText="No school visits yet. Book one from any school page." table={columnTable(visitB, visitSeries)}>
          <ColumnChart buckets={visitB} series={visitSeries} label="School visits by month" />
        </ChartCard>
        <ChartCard title="Admission applications" empty={!admissions.length} emptyText="No admission forms submitted yet."
          table={{ columns: [{ key: 'label', label: 'Status' }, { key: 'value', label: 'Applications', format: fmtNum }], rows: admissionParts }}>
          <SegmentedBar parts={admissionParts} label="Admission applications" />
        </ChartCard>
      </div>
    </section>
  );
}

/* ── School owner ──────────────────────────────────────────────── */

export function SchoolAnalytics({ school }) {
  const [days, setDays] = useState(90);
  const [visits, setVisits] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [reviewStats, setReviewStats] = useState({ total: 0, dist: {} });
  useEffect(() => {
    if (!school?._id) return;
    api.get('/bookings/school').then(({ data }) => setVisits(data.bookings || [])).catch(() => {});
    api.get(`/admission/school/${school._id}`).then(({ data }) => setAdmissions(data.applications || data.admissions || [])).catch(() => {});
    api.get(`/reviews/school/${school._id}`).then(({ data }) => setReviewStats({ total: data.total || 0, dist: data.dist || {} })).catch(() => {});
  }, [school?._id]);

  const viewRows = Object.entries(school?.viewsByDay || {}).map(([day, count]) => ({ day, key: 'views', count }));
  const viewB = bucketize(viewRows, { days });
  const viewsNow = sumBuckets(viewB).reduce((s, v) => s + v, 0);
  const prevStart = new Date(); prevStart.setDate(prevStart.getDate() - days * 2 + 1);
  const curStart = new Date(); curStart.setDate(curStart.getDate() - days + 1);
  const viewsPrev = viewRows.filter((r) => r.day >= isoDay(prevStart) && r.day < isoDay(curStart)).reduce((s, r) => s + r.count, 0);
  const tracked = viewRows.length > 0;

  const v = windows(visits, days, (x) => x.createdAt);
  const a = windows(admissions, days, (x) => x.createdAt);
  const visitSeries = [{ key: 'visits', label: 'Visit requests' }, { key: 'admissions', label: 'Admission forms' }];
  const demandB = bucketize([
    ...rowsFromRecords(visits, { keyOf: () => 'visits' }),
    ...rowsFromRecords(admissions, { keyOf: () => 'admissions' }),
  ], { days });
  const admissionParts = Object.entries(admissions.reduce((m, x) => ({ ...m, [x.status]: (m[x.status] || 0) + 1 }), {}))
    .map(([k, n]) => ({ label: ADMISSION_LABELS[k] || k, value: n }));
  const stars = [5, 4, 3, 2, 1].map((s) => ({ label: `${s} star${s > 1 ? 's' : ''}`, value: reviewStats.dist[s] || 0 }));
  const reviewCount = reviewStats.total || stars.reduce((t, x) => t + x.value, 0);
  const reviewAvg = reviewCount ? [5, 4, 3, 2, 1].reduce((t, s) => t + s * (reviewStats.dist[s] || 0), 0) / reviewCount : 0;
  const conv = school?.profileViews ? ((school.enquiryCount || 0) + visits.length) / school.profileViews * 100 : 0;
  const period = PERIOD[days];

  return (
    <section className="space-y-5" aria-label="School analytics">
      <ActivityHeader title="How your listing is doing" days={days} setDays={setDays} />
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="Profile views" value={tracked ? viewsNow : school?.profileViews || 0} previous={tracked ? viewsPrev : undefined}
          periodLabel={period} trend={sumBuckets(viewB)} note={tracked ? undefined : 'All time · daily tracking just started'} />
        <StatTile label="Visit requests" value={v.cur.length} previous={v.prev.length} periodLabel={period} />
        <StatTile label="Admission forms" value={a.cur.length} previous={a.prev.length} periodLabel={period} />
        <StatTile label="Reviews" value={reviewCount} note={reviewCount ? `Average ${reviewAvg.toFixed(1)} out of 5` : 'No reviews yet'} />
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <ChartCard title="Profile views" subtitle={`Last ${period}`} empty={allZero(viewB)}
          emptyText={tracked ? `No views in the last ${period}.` : 'Daily view tracking has just started. Your chart fills in as parents visit your page.'}
          table={columnTable(viewB, [{ key: 'views', label: 'Views' }])}>
          <ColumnChart buckets={viewB} series={[{ key: 'views', label: 'Views' }]} label="Profile views" />
        </ChartCard>
        <ChartCard title="Parent demand" subtitle={`Visit requests and admission forms, last ${period}`} empty={allZero(demandB)}
          emptyText={`No visit requests or admission forms in the last ${period}.`} table={columnTable(demandB, visitSeries)}>
          <ColumnChart buckets={demandB} series={visitSeries} label="Parent demand" />
        </ChartCard>
        <ChartCard title="Admissions pipeline" subtitle="All time" empty={!admissions.length} emptyText="No admission forms yet. Turn on online admission to receive them."
          table={{ columns: [{ key: 'label', label: 'Status' }, { key: 'value', label: 'Forms', format: fmtNum }], rows: admissionParts }}>
          <SegmentedBar parts={admissionParts} label="Admissions pipeline" />
        </ChartCard>
        <ChartCard title="Ratings" subtitle="All time" empty={!reviewCount} emptyText="No reviews yet."
          table={{ columns: [{ key: 'label', label: 'Rating' }, { key: 'value', label: 'Reviews', format: fmtNum }], rows: stars }}>
          <BarList items={stars} />
          {school?.profileViews > 0 && <div className="mt-6"><Meter label="Views that became an enquiry or visit" value={Math.min(100, conv)} format={(x) => `${x.toFixed(1)}%`} /></div>}
        </ChartCard>
      </div>
    </section>
  );
}
