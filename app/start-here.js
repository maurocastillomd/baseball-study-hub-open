/* "Start here": one page for a first-time visitor. What the hub is, how it is
   laid out, how one week runs, and what to expect. Numbers come from the study
   plan so they stay true when the plan changes. */
const SEEN = 'baseball-performance-hub.start-seen';
export function startSeen() { try { return !!localStorage.getItem(SEEN); } catch { return true; } }
export function markStartSeen() { try { localStorage.setItem(SEEN, '1'); } catch { /* private window */ } }

const ico = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const I = {
  today: ico('M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z'),
  theory: ico('M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10'),
  applied: ico('M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8'),
  anatomy: ico('M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 11h12M12 8v7M12 15l-4 6M12 15l4 6'),
  recall: ico('M4 12a8 8 0 0 1 14-5l2 2M20 5v4h-4M20 12a8 8 0 0 1-14 5l-2-2M4 19v-4h4'),
  library: ico('M5 4v16M9 4v16M13 5l5 14M4 20h16'),
  progress: ico('M4 20V10M10 20V4M16 20v-7M21 20H3'),
  saved: ico('M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1z'),
  talk: ico('M20 5H4v11h4v4l5-4h7z'),
};

export function startPage({ plan, esc, open }) {
  const weeks = plan.weeks, parts = plan.parts || [];
  const chapters = weeks.reduce((n, w) => n + w.theory.length, 0);
  const first = weeks[0];
  const weekNo = id => weeks.findIndex(w => w.id === id) + 1;
  const range = p => { const a = weekNo(p.weeks[0]), b = weekNo(p.weeks[p.weeks.length - 1]); return a === b ? `Week ${a}` : `Weeks ${a} to ${b}`; };
  const steps = [
    ['Learn', 'Read the chapter and its diagrams.'],
    ['Connect', 'Link it to the body in the Anatomy Lab.'],
    ['Apply', 'Make a baseball decision before you see the reasoning.'],
    ['Explain', 'Say it in your own words, then check.'],
    ['Review', 'Recall it again later so it sticks.'],
  ];
  const places = [
    ['#overview', I.today, 'Today', 'Your current week and what to do next.'],
    ['#theory', I.theory, 'Theory', `All ${chapters} chapters of the path, in reading order.`],
    ['#applied', I.applied, 'Applied', 'Labs, cases and exercises that use the theory.'],
    ['#joints', I.anatomy, 'Anatomy Lab', '3D structures, joint ranges, the pitching delivery and the swing.'],
    ['#review', I.recall, 'Daily recall', 'A short queue of questions from what you have studied.'],
    ['#library', I.library, 'Source library', 'Every paper and book behind the lessons, with its limits.'],
    ['#progress', I.progress, 'Progress', 'What you have finished, plus backup and restore.'],
    ['#saved', I.saved, 'Saved reading', 'Your bookmarks and highlights.'],
  ];
  return `<div class="page-heading start-heading"><span class="eyebrow">START HERE</span><h1>How this hub works.</h1><p class="lede">A ${weeks.length}-week study path in baseball strength and conditioning and sports science. Read this page once, then start week 1.</p><div class="actions"><a class="button primary" href="#week/${esc(first.id)}">Start week 1 →</a><a class="button" href="#overview">Go to Today</a></div></div>
<section class="start-block" aria-labelledby="start-what"><h2 id="start-what">What it is</h2><div class="start-facts">
<div><strong>Who it is for</strong><p>S&C coaches, sports scientists and students who work in college or professional baseball, or want to.</p></div>
<div><strong>What is inside</strong><p>${weeks.length} weeks, ${chapters} theory chapters, applied labs and cases, and an Anatomy Lab with 3D figures.</p></div>
<div><strong>${open ? 'What it costs' : 'How to pace it'}</strong><p>${open ? 'Nothing. No account, no sign-up. Your progress stays in this browser.' : 'One block per week is the plan. Take longer on any block that needs it.'}</p></div>
</div></section>
<section class="start-block" aria-labelledby="start-path"><h2 id="start-path">The path, in ${parts.length} parts</h2><p>The weeks build on each other. Start at the top unless you already know a part well.</p><ol class="start-path">${parts.map((p, i) => `<li data-part="${esc(p.id)}"><a href="#week/${esc(p.weeks[0])}"><span class="start-path-n">${i + 1}</span><span class="start-path-text"><strong>${esc(p.title)}</strong><span>${esc(p.summary || '')}</span></span><span class="start-path-weeks">${range(p)}</span></a></li>`).join('')}</ol></section>
<section class="start-block" aria-labelledby="start-week"><h2 id="start-week">How one week runs</h2><p>Each week has five sessions. The order matters more than the calendar, so take more than one week whenever you need it.</p><ol class="start-steps">${steps.map(([t, d], i) => `<li><span class="start-step-n">${i + 1}</span><strong>${t}</strong><span>${d}</span></li>`).join('')}</ol></section>
<section class="start-block" aria-labelledby="start-map"><h2 id="start-map">Where things are</h2><p>The menu has the same names. On a phone, tap Menu at the top.</p><div class="start-map">${places.map(([href, icon, name, text]) => `<a href="${href}">${icon}<span><strong>${name}</strong><span>${text}</span></span></a>`).join('')}</div><p class="small muted">While you read: select any text to highlight it, tap the bookmark to save a chapter, use Aa to change the text size, and use the search box to find a topic.</p></section>
<section class="start-block" aria-labelledby="start-expect"><h2 id="start-expect">What to expect</h2><ul class="start-expect">
<li><strong>The lessons were drafted with AI tools from cited sources.</strong> They have not had an independent practitioner or clinical review yet. Check the source before you act on a number.</li>
<li><strong>It is for study, not for care.</strong> Nothing here replaces an athlete’s own medical plan or a clinician’s decision.</li>
<li><strong>The 3D figures are teaching models.</strong> They are built from published descriptions and joint angles. They are not motion capture of a real player.</li>
<li><strong>Your work is saved in this browser.</strong> Clearing site data erases it, so export a backup from Progress now and then.</li>
</ul></section>
<section class="start-block" aria-labelledby="start-doors"><h2 id="start-doors">Three ways to begin</h2><div class="start-doors">
<a href="#week/${esc(first.id)}"><strong>Follow the path</strong><span>Start at week 1 and let the hub tell you what is next.</span></a>
<a href="#delivery"><strong>See the pitching delivery</strong><span>Six phases with joints, muscles and tissue load. The swing is next to it.</span></a>
<a href="#theory"><strong>Pick a topic</strong><span>Browse every chapter and open the one you need today.</span></a>
</div>${open ? `<p class="start-feedback">${I.talk}<span>Found a mistake or have an idea? Tap the speech-bubble button at the bottom right of any page. No account needed.</span></p>` : ''}</section>`;
}
