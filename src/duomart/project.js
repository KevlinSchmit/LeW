import checkIn from './personalized-proficiency-poster.jpg';
import prompt from './nfc-phone-prompt-poster.jpg';
import feedback from './01-success.jpg';
import saved from './sharing-outfit-poster.jpg';
import './project.css';


const deckURL = 'https://ifg15duolingo.vercel.app/';

export function mountDuoMart(paper) {
  const project = document.createElement('section');
  project.className = 'duomart';
  project.innerHTML = `
    <header><small>Installation Design</small>
      <h2 id="duomart-title">DuoMart</h2>
      <p class="dm-lead">The brief was to turn a Duolingo lesson into a physical installation that teaches something in ten minutes or less, without a teacher. DuoMart is our pop-up clothing shop: visitors learn French clothing words by finding and scanning the pieces of an outfit.</p>
    </header>
    <section aria-labelledby="duomart-visit"><h3 id="duomart-visit">The ten-minute visit</h3>
      <ol class="dm-steps">
        <li><strong>Check in</strong><p>Scan your Duolingo account at the kiosk for a challenge at your French level.</p><img class="dm-step-image" src="${checkIn}" alt="A visitor taps their phone on the check-in kiosk." loading="lazy"></li>
        <li><strong>Get a prompt</strong><p>Your phone names a piece to find: <i lang="fr">le t-shirt blanc</i>, the white T-shirt.</p><img class="dm-step-image" src="${prompt}" alt="The phone displays the French prompt alongside the clothing rack." loading="lazy"></li>
        <li><strong>Scan a garment</strong><p>Tap its tag to see it on your avatar if it matches, or try another piece.</p><img class="dm-step-image" src="${feedback}" alt="The scan result shows Camille wearing the white T-shirt and confirms the match." loading="lazy"></li>
        <li><strong>Save your outfit</strong><p>Keep the look and revisit the French words for each piece.</p><img class="dm-step-image" src="${saved}" alt="Camille wears her completed outfit above the Save and Share controls." loading="lazy"></li>
      </ol>
    </section>
    <section><h3>Original pitch deck</h3><p>Duolingo × French Fashion Challenge · Leanne Wang, Beatrice Madden, Makeda West, Thomas Du and Reagan Sacks</p>
      <div class="dm-links"><button class="dm-play">Play the presentation</button><a href="${deckURL}" target="_blank" rel="noopener">Open in a new tab ↗</a></div>
      <dialog class="dm-viewer" aria-label="DuoMart presentation"><button type="button">Back to DuoMart</button><div class="dm-stage"></div></dialog>
    </section>`;
  paper.querySelector('.paper-exit').before(project);
  const get = selector => project.querySelector(selector);
  const viewer = get('.dm-viewer');
  const stage = get('.dm-stage');
  // Give the remote slides a stable desktop layout, then fit the entire canvas.
  const slideWidth = 1440;
  const slideHeight = 900;
  function fitDeck() {
    const scale = Math.min(stage.clientWidth / slideWidth, stage.clientHeight / slideHeight);
    stage.style.setProperty('--deck-scale', scale);
  }
  const resize = new ResizeObserver(fitDeck);
  get('.dm-play').onclick = () => {
    viewer.showModal();
    fitDeck();
    resize.observe(stage);
    const frame = document.createElement('iframe');
    frame.title = 'Original Duolingo × French Fashion Challenge slide deck';
    frame.width = slideWidth;
    frame.height = slideHeight;
    frame.allowFullscreen = true;
    frame.src = deckURL;
    stage.replaceChildren(frame);
    frame.focus();
  };
  function stopDeck() {
    if (viewer.open) viewer.close();
    resize.disconnect();
    stage.replaceChildren();
  }
  viewer.querySelector('button').onclick = stopDeck;
  viewer.addEventListener('cancel', event => {event.preventDefault(); stopDeck();});
  viewer.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.stopPropagation();
  });
  project.hidden = true;
  return {
    select(selected) {
      project.hidden = !selected;
      paper.classList.toggle('has-duomart', selected);
      paper.setAttribute('aria-labelledby', selected ? 'duomart-title' : 'sushi-heading');
    },
    stopDeck,
  };
}
