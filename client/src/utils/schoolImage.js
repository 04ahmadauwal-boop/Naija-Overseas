// Cover photo for a school.
// Schools that have uploaded photos always use their own. Schools without photos get an
// ILLUSTRATIVE photo — a real Nigerian / West African school scene, not that school — and
// callers must label it as such so parents are never misled.
//
// All photos: Unsplash License (free for commercial use). Source pages listed per entry.

const U = (path) => `https://images.unsplash.com/${path}?auto=format&fit=crop`;

// Secondary-age classrooms, uniforms and school compounds
const SECONDARY = [
  U('photo-1665586510498-4d2e5d29e2f4'), // Port Harcourt classroom — Dike Darion (G5usPDdPF1M)
  U('photo-1627423896085-e3e694d88e40'), // Port Harcourt, hands raised — (M-4lFg1Xfag)
  U('photo-1473649085228-583485e6e4d7'), // Lagos classroom — Doug Linstedt (jEEYZsaxbH4)
  U('photo-1567057419565-4349c49d8a04'), // classroom, green uniforms — Annie Spratt (OIuCXxx08yg)
  U('photo-1783378991689-af835c4d991f'), // Lagos students in uniform — Ben Iwara (opqtsWkjVTw)
  U('photo-1783378996092-6b6d4962c270'), // Lagos students in uniform — Ben Iwara (3zt8-lNAoBI)
  U('photo-1744809482817-9a9d4fc280af'), // Accra, teacher at the board — (CXa6E3krENE)
  U('photo-1744809495173-217ca4faa8bc'), // Accra, maths with a ruler — (zzcHmwBaG0w)
  U('photo-1761039808159-f02b58f07032'), // school assembly ground — Valdhy Mbemba (4mrCB4rStMo)
  U('photo-1529390079861-591de354faf5'), // students writing — Santi Vedrí (O5EMzfdxedg)
  U('photo-1623743995364-03fbd84dbaf3'), // students with school bags — Udeh Ebenezer (R6FR3Mcudkk)
];

// Younger pupils — used for primary schools, and mixed into "both"
const PRIMARY = [
  U('photo-1617056239820-8ce90ba48193'), // pupils in uniform — Abubakar Balogun (OlJk99PX0Os)
  U('photo-1617057119499-aea7d3eaef02'), // pupils in uniform — Abubakar Balogun (AmKMFcROG9o)
  U('photo-1744809463771-dca1b7bf46ac'), // Accra, walking to school — (ycaYQ9qn2pE)
  U('photo-1666281269793-da06484657e8'), // pupils with primary textbooks — Fatima Yusuf (0sljWIZH4IQ)
];

const isVideo = (src = '') => /youtube\.com|youtu\.be|\.(mp4|webm|mov|m4v)(\?|$)/i.test(src);

function hash(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * @returns {{ src: string, illustrative: boolean }}
 * width: requested pixel width for the image CDN (only applies to illustrative photos)
 */
export function schoolCover(school = {}, width = 800) {
  const own = (school.images || []).find((src) => src && !isVideo(src));
  if (own) return { src: own, illustrative: false };

  const level = String(school.level || '').toLowerCase();
  const pool = level === 'primary' ? PRIMARY : level === 'both' ? [...SECONDARY, ...PRIMARY] : SECONDARY;
  const key = String(school._id || school.slug || school.name || '');
  // MongoDB ids end in an incrementing counter, so schools created one after another (and
  // therefore listed next to each other) get different photos. Other keys fall back to a hash.
  const n = /^[0-9a-f]{24}$/i.test(key) ? parseInt(key.slice(-6), 16) : hash(key);
  return { src: `${pool[n % pool.length]}&w=${width}&q=70`, illustrative: true };
}
