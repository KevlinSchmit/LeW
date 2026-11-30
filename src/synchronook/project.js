import poster from './film-poster.jpg';
import './project.css';

const pages = Object.values(import.meta.glob('./slides/page-*.jpg', {
  eager: true, import: 'default', query: '?url'
}));
const slideTitles = ['Launch presentation','Meet Marc','Music sessions','Concept','Three beats',
  'Research interview','Demo video','Prototypes and sketches','Thank you','Privacy question',
  'Treatment center layout','Research background','Estimated cost'];

export function mountSynchroNook(paper) {
  const project = document.createElement('section');
  project.className = 'nook';
  project.hidden = true;
  project.innerHTML = `
    <header><small>Music &amp; Interaction Design</small>
      <h2 id="nook-title">SynchroNook × Telemidi</h2>
      <p class="nook-lead">Telemidi lets musicians in different places play together by sending the notes they play and when they play them. Our brief was to find a new use for that technology. We designed a music room where young people in residential treatment can take lessons with a remote instructor or play with residents at another center.</p>
      <a href="https://telemidi.com/tempo-protocol/" target="_blank" rel="noopener">How Telemidi works ↗</a>
    </header>
    <section><h3>Inside the music room</h3>
      <video controls playsinline preload="none" poster="${poster}" aria-label="SynchroNook concept film" src="./synchronook-media/concept-film.mp4"></video>
      <ol class="nook-scenes" aria-label="Scenes in the film">
        <li><button data-time="0" aria-label="Play from the start">0:00</button><p><strong>A quiet space of their own.</strong> Soft light, acoustic panels and a beanbag give each child a private place to settle in, take a break or make music at their own pace.</p></li>
        <li><button data-time="9" aria-label="Play from nine seconds">0:09</button><p><strong>A studio ready to explore.</strong> The keyboard, laptop, speakers and interactive projector are all within reach. Residents can choose an instrument, build a beat or see their music take shape on the wall.</p></li>
        <li><button data-time="21" aria-label="Play from twenty-one seconds">0:21</button><p><strong>Play together from separate rooms.</strong> Marc can learn from Sarah or play with another student while each stays in their own space. Remote sessions remove the opportunity for physical confrontation during the lesson and let teachers who are hesitant to visit in person still take part.</p></li>
      </ol>
    </section>
    <section><h3>Original slide deck</h3>
      <p>Leanne Wang, Ame Wang, Mikayla Wang, Nina Zhang and Hudsen Brodt</p>
      <button class="nook-open">View the slides</button> <a href="./synchronook-media/original-slides.pdf" target="_blank" rel="noopener">Open original PDF ↗</a>
      <dialog class="nook-viewer" aria-label="SynchroNook original slide deck">
        <nav aria-label="Slide controls"><button class="nook-prev">Previous</button><output aria-live="polite"></output><button class="nook-next">Next</button><button class="nook-close">Back to project</button></nav>
        <img alt="">
      </dialog>
    </section>`;
  paper.querySelector('.paper-exit').before(project);
  const get = selector => project.querySelector(selector);
  const video = get('video');
  for (const button of project.querySelectorAll('[data-time]')) {
    button.onclick = () => {
      video.currentTime = Number(button.dataset.time);
      video.scrollIntoView({block:'nearest'});
      video.play().catch(() => video.focus());
    };
  }
  const viewer = get('dialog');
  let index = 0;
  function show(i) {
    index = Math.max(0, Math.min(pages.length - 1, i));
    const image = viewer.querySelector('img');
    image.src = pages[index];
    image.alt = slideTitles[index];
    get('output').textContent = (index + 1) + ' / ' + pages.length;
    get('.nook-prev').disabled = index === 0;
    get('.nook-next').disabled = index === pages.length - 1;
  }
  get('.nook-open').onclick = () => {video.pause(); show(0); viewer.showModal();};
  get('.nook-close').onclick = () => viewer.close();
  get('.nook-prev').onclick = () => show(index - 1);
  get('.nook-next').onclick = () => show(index + 1);
  viewer.onkeydown = event => {
    if (['Escape','ArrowLeft','ArrowRight'].includes(event.key)) event.stopPropagation();
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  };
  return {
    select(selected) {
      project.hidden = !selected;
      paper.classList.toggle('has-nook', selected);
      if (selected) paper.setAttribute('aria-labelledby', 'nook-title');
    },
    stop() {
      video.pause();
      if (video.readyState) video.currentTime = 0;
      if (viewer.open) viewer.close();
    }
  };
}
