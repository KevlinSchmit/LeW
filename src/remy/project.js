import lessonPoster from './step-by-step.jpg';
import checkpointPoster from './checkpoint.jpg';
import './project.css';

const deckURL = './remy-media/COOK.html';
const clips = [
  ['step-by-step', lessonPoster, 'The coach guides the cook through making a flat base and slicing the carrot into planks.'],
  ['checkpoint', checkpointPoster, 'Remy photographs the diced carrot and checks the size and consistency of the pieces.'],
];

export function mountRemy(paper) {
  const project = document.createElement('section');
  project.className = 'remy';
  project.hidden = true;
  project.innerHTML = `
    <header><small>Culinary education · AR prototype</small>
      <h2 id="remy-title">Remy × Replit</h2>
      <p class="remy-lead">Remy brings a cooking lesson to your own cutting board. The concept uses AR glasses to see what you see and coach you as you cook. We built the prototype app in Replit and used a head-mounted iPhone to try it in the kitchen.</p>
    </header>
    <section><h3>A lesson in carrot dice</h3>
      <div class="remy-switch" role="group" aria-label="Choose a demo recording"><button>Knife skills</button><button>Photo checkpoint</button></div>
      <figure><video controls playsinline preload="none" aria-label="Remy app demonstration"></video><figcaption aria-live="polite"></figcaption></figure>
    </section>
    <section><h3>The cook has the final say</h3><p>A camera can compare the cuts. Only the cook can taste the dish. In the deck’s final exercise, you score the flavor, texture and seasoning yourself.</p>
      <div class="remy-taste"></div>
    </section>
    <section><h3>Original presentation</h3><p>Leanne Wang, Elizabeth Ahn, Brendan Giang, Alana McCareins and Gabrielle Tiu</p><button class="remy-open">Play the presentation</button> <a href="${deckURL}" target="_blank" rel="noopener">Open in a new tab ↗</a>
      <dialog class="remy-viewer" aria-label="Original Remy slide deck"><button>Back to Remy</button><div class="remy-stage"></div></dialog>
    </section>`;
  paper.querySelector('.paper-exit').before(project);
  const get = selector => project.querySelector(selector);
  const video = get('video');
  const buttons = [...project.querySelectorAll('.remy-switch button')];
  let current;
  function selectClip(i) {
    if (current === i) return;
    current = i;
    const [file, poster, description] = clips[i];
    video.pause();
    video.poster = poster;
    video.src = './remy-media/' + file + '.mp4';
    get('figcaption').textContent = description;
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(i === index)));
  }
  buttons.forEach((button,i) => {button.onclick = () => selectClip(i);});
  const taste = get('.remy-taste');
  for (const sense of ['Flavor','Texture','Seasoning']) {
    const row = document.createElement('fieldset');
    row.innerHTML = '<legend>' + sense + '</legend>';
    for (let score = 1; score <= 5; score++) {
      const label = document.createElement('label');
      label.innerHTML = '<input type="radio" name="remy-' + sense + '" value="' + score + '"><span>' + score + '</span>';
      row.append(label);
    }
    taste.append(row);
  }
  const viewer = get('dialog');
  const stage = get('.remy-stage');
  function fit() {
    stage.style.setProperty('--fit',Math.min(stage.clientWidth/1280,stage.clientHeight/720));
  }
  const resize = new ResizeObserver(fit);
  get('.remy-open').onclick = () => {
    video.pause();
    viewer.showModal();
    fit();
    resize.observe(stage);
    const frame = document.createElement('iframe');
    frame.title = 'Remy original presentation';
    frame.allowFullscreen = true;
    frame.src = deckURL;
    stage.replaceChildren(frame);
    frame.focus();
  };
  viewer.querySelector('button').onclick = () => viewer.close();
  viewer.onclose = () => {resize.disconnect(); stage.replaceChildren();};
  viewer.onkeydown = event => {if (event.key === 'Escape') event.stopPropagation();};
  return {
    select(selected) {
      project.hidden = !selected;
      paper.classList.toggle('has-remy', selected);
      if (selected) {
        paper.setAttribute('aria-labelledby','remy-title');
        selectClip(0);
        taste.querySelectorAll('input:checked').forEach(input => {input.checked = false;});
      }
    },
    stop() {
      video.pause();
      if (video.readyState) video.currentTime = 0;
      if (viewer.open) viewer.close();
    }
  };
}
