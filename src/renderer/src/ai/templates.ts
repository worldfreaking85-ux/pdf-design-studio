/** Offline demo replies. Replace with a real provider call when one is chosen. */

export const AI_REPLY_DELAY_MS = 900

export function generateLayout(prompt: string): string {
  const p = prompt.toLowerCase()

  if (/3 column|three column/.test(p)) {
    return `<section class="news-grid">
  <article class="lead">Headline + image</article>
  <article>Story 2</article>
  <article>Story 3</article>
</section>
<style>.news-grid{display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px}</style>`
  }

  if (/image|photo/.test(p)) {
    return `<article class="story">
  <img src="{{image}}" alt="">
  <h2>{{headline}}</h2>
  <p>{{paragraph}}</p>
</article>
<style>.story img{width:100%;object-fit:cover}</style>`
  }

  return `<section class="layout">
  <article class="lead">{{headline}}</article>
  <article>{{paragraph}}</article>
</section>
<style>.layout{display:grid;grid-template-columns:2fr 1fr;gap:10px}</style>`
}

/** Steps shown in Plan mode before anything changes. */
export function planSteps(prompt: string): string[] {
  const p = prompt.toLowerCase()
  if (/image|photo/.test(p)) {
    return ['Put the photo at the top, full story width', 'Place the headline under the photo', 'Flow the story text below in one column']
  }
  if (/3 column|three column/.test(p)) {
    return ['Run the headline across the page', 'Split the stories into 3 columns', 'Keep equal gaps between the columns']
  }
  return ['Add a big headline at the top of the page', 'Place the story text under it', 'Keep the page margins and column gaps even']
}
