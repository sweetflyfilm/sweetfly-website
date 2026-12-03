// Both Follow and the shared search read the same public, published records.
export const COMMUNITY_APIS = ['https://os.sweetflyfilm.org/api/community'];

export async function readCommunityBoard() {
  for (const endpoint of COMMUNITY_APIS) {
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) continue;
      const data = await response.json();
      if (data.ok && Array.isArray(data.posts)) return { endpoint, posts: data.posts };
    } catch { /* Read fallback only; never retry a submission. */ }
  }
  throw new Error('The board could not load. Try again in a minute.');
}

export function communityCategory(value) {
  if (!value) return 'Seeking Crew';
  try { const parsed = JSON.parse(value); if (Array.isArray(parsed)) value = parsed.join(', '); } catch { /* Plain text. */ }
  return value === 'Playground' ? 'Seeking Crew' : value;
}

export function communitySearchFields(post) {
  return {
    id: `board:${post.id}`, type: 'board', title: post.project_name,
    body: [post.description, post.roles_needed, post.shoot_dates, post.compensation, post.website].filter(Boolean).join(' '),
    people: [post.contact_name, post.contact_email].filter(Boolean),
    tags: [communityCategory(post.category)], source: post,
  };
}

// Festivals & Comps (Grant 2026-12-02): festivals and screenplay competitions taking
// entries now, from the OS. They sit on the Follow board as cards and in site search.
export const FESTIVALS_API = 'https://os.sweetflyfilm.org/api/festivals';

export async function readFestivals() {
  const response = await fetch(FESTIVALS_API, { signal: AbortSignal.timeout(8000) });
  const data = await response.json();
  if (!response.ok || !data.ok || !Array.isArray(data.festivals)) throw new Error('Festivals could not load.');
  return { today: data.today, festivals: data.festivals };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 'Dec 11' from '2026-12-11'. */
export function festivalDay(ymd) {
  const [, m, d] = String(ymd).split('-').map(Number);
  return m ? `${MONTHS[m - 1]} ${d}` : '';
}
export const festivalKindLabel = f => (f.type === 'competition' ? 'Competition' : 'Festival');

export function festivalSearchFields(f) {
  const tags = ['festival', 'festivals', 'comps', festivalKindLabel(f).toLowerCase(), ...(f.type === 'competition' ? ['screenplay', 'contest'] : []),
    ...(f.heavyweight ? ['heavyweight'] : []), ...(f.local ? ['local', 'colorado'] : []), ...(f.lists || [])];
  return {
    id: `festival:${f.id}`, type: 'festival', title: f.name,
    body: [f.full_name, f.place, f.accepts, f.festival_dates, `${f.deadline.label} deadline ${festivalDay(f.deadline.date)}`, f.deadline.fee].filter(Boolean).join(' '),
    tags, source: f,
  };
}
