import rodPreview from './rod-preview.png';
import net from './net.jpg';
import { createRodViewer } from './viewer.js';
import './project.css';

const presentation = 'https://pmbluecatch.vercel.app/';
const parts = [
  ['Full rod','The lure, float and display work together. The lure can shield the hook underwater while the angler sees what triggered it from the surface.'],
  ['Camera lure','A camera in the fish-shaped lure looks for protected species near the bait. If it recognizes one, the hooks withdraw into the lure and stay there until the animal leaves.'],
  ['Signal float','The float lights up when the hooks retract. At night it changes color, so the angler can distinguish a protection alert from the float’s usual glow.'],
  ['Rod display','A screen by the grip shows the camera’s photo, a 3D view of the species and facts about it. The angler can identify the visitor without bringing it to the surface.'],
];

export function mountBlueCatch(paper) {
  const project = document.createElement('section');
  project.hidden = true;
  project.className = 'bluecatch';
  project.innerHTML = `
    <header><small>Marine conservation · Product concept</small><h2 id="bc-title">BlueCatch</h2>
      <p class="bc-lead">A smart fishing rod designed to protect marine animals before they take the hook.</p>
    </header>
    <section><h3>The problem</h3><p>From the shore or a boat, an angler can see the float, but rarely the animal approaching the bait. By the time they recognize a protected species, the hook may already have injured its mouth or been swallowed. Releasing the animal can come too late.</p></section>
    <section><h3>The solution</h3><p>BlueCatch moves that decision underwater. A camera in the lure checks which animal is approaching. When it recognizes a protected species, the hooks retract automatically, before the angler has to react.</p>
      <figure><div class="bc-model"><img src="${rodPreview}" alt="BlueCatch fishing rod with camera lure, signaling float and handle display"></div>
        <figcaption><span class="bc-hint">Drag to rotate</span><div class="bc-parts" role="group" aria-label="Inspect the fishing rod"></div><p class="bc-description" aria-live="polite"></p></figcaption>
      </figure>
    </section>
    <section class="bc-net"><div><small>Next step</small><h3>A smart fishing net</h3><p>The team proposes extending the same idea to commercial fishing: a net that identifies protected animals as they enter and automatically releases them.</p></div><img loading="lazy" src="${net}" alt="The smart fishing net concept from the BlueCatch deck"></section>
    <section><h3>Original presentation</h3><p>Leanne Wang, Grace Li, Sophia Li and Daisy Wang</p>
      <button class="bc-open">Play the presentation</button> <a href="./bluecatch-media/Blue-Catch-Pitch-Deck.pdf" target="_blank" rel="noopener">Open original PDF ↗</a>
      <dialog class="bc-viewer" aria-label="BlueCatch original presentation"><div><a href="${presentation}" target="_blank" rel="noopener">Open in a new tab ↗</a> <button>Back to BlueCatch</button></div><div class="bc-stage"></div></dialog>
    </section>`;
  paper.querySelector('.paper-exit').before(project);
  const get = selector => project.querySelector(selector);
  const host = get('.bc-model');
  let viewer;
  function inspect(index) {
    viewer?.focus(parts[index][0]);
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    get('.bc-description').textContent = parts[index][1];
  }
  const buttons = parts.map(([name],index)=>{
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = ()=>inspect(index);
    get('.bc-parts').append(button);
    return button;
  });
  const observer = new IntersectionObserver(entries=>{
    const visible = entries[entries.length-1].isIntersecting;
    if (viewer) {viewer.setVisible(visible);return;}
    if (!visible) return;
    try {
      viewer = createRodViewer(host);
      host.querySelector('img').hidden = true;
      viewer.setVisible(true);
      inspect(buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true'));
    } catch {
      observer.disconnect();
      host.querySelector('canvas')?.remove();
      get('.bc-hint').textContent = 'Rod concept illustration';
    }
  });
  observer.observe(host);
  const dialog = get('dialog');
  const stage = get('.bc-stage');
  const fit = ()=>stage.style.setProperty('--fit',Math.min(stage.clientWidth/1280,stage.clientHeight/720));
  const resize = new ResizeObserver(fit);
  get('.bc-open').onclick = ()=>{
    dialog.showModal();fit();resize.observe(stage);
    const frame = document.createElement('iframe');
    frame.src = presentation;frame.title='BlueCatch pitch deck';frame.allowFullscreen=true;
    stage.replaceChildren(frame);frame.focus();
  };
  dialog.querySelector('button').onclick = ()=>dialog.close();
  dialog.onclose = ()=>{resize.disconnect();stage.replaceChildren();};
  dialog.onkeydown = event=>{if(event.key==='Escape')event.stopPropagation();};
  return {
    select(active) {
      project.hidden = !active;
      paper.classList.toggle('has-bluecatch',active);
      if(active){paper.setAttribute('aria-labelledby','bc-title');inspect(0);}
    },
    stop(){viewer?.setVisible(false);if(dialog.open)dialog.close();}
  };
}
