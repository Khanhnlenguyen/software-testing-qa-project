import { brew } from '/domain/brew/recipe.mjs';
import { daypartOf } from '/domain/daypart.mjs';
import { unitPriceOf } from '/domain/shop-logic.mjs';
import { DRINKS } from './brew-drinks.js';
import { playClink, playPour, soundEnabled, toggleSound } from './brew-sound.js';
import { $, esc, icon, money } from './dom.js';
import { flyToCart, motionAllowed, rollMoney } from './effects.js';

const section = $('#brew');
const form = $('#brew-form');
const stage = $('#brew-stage');

let glass = null;
let products = [];
let onAdd = () => {};

const isDark = () => document.documentElement.dataset.theme === 'dark';
const choice = () => {
  const { drink, size, sugar, ice } = Object.fromEntries(new FormData(form));
  return { id: drink, size, sugar, ice };
};

/** Kích thước khung vẽ và ô đặt ly, đo từ bố cục hiện tại. */
function measure() {
  const frame = section.getBoundingClientRect();
  const box = stage.getBoundingClientRect();
  return {
    width: Math.round(frame.width),
    height: Math.round(frame.height),
    ratio: devicePixelRatio || 1,
    box: {
      left: box.left - frame.left,
      top: box.top - frame.top,
      width: box.width,
      height: box.height,
    },
  };
}

/** Đợi trang tải xong và rảnh tay rồi mới dựng ly, để không chặn thao tác đầu tiên của khách. */
const whenIdle = () =>
  new Promise((resolve) => {
    const wait = () =>
      window.requestIdleCallback
        ? requestIdleCallback(resolve, { timeout: 1500 })
        : setTimeout(resolve);
    if (document.readyState === 'complete') wait();
    else window.addEventListener('load', wait, { once: true });
  });

/** Không có WebGL thì dùng ảnh chụp của món. */
function showPhoto() {
  const { image, name } = products.find(({ id }) => id === choice().id);
  stage.innerHTML = `<img id="brew-photo" src="${image}" alt="${esc(name)}" width="480" height="720">`;
}

async function startGlass() {
  await whenIdle();
  let view = measure();
  try {
    const { openGlass } = await import('./brew-stage.js');
    glass = await openGlass($('#brew-canvas'), {
      view,
      still: !motionAllowed(),
      onState: (state, shown) => Object.assign(section.dataset, { glass: state, shown }),
    });
  } catch (error) {
    console.info('[Mộc] Dùng ảnh thay cho ly 3D:', error.message);
    section.dataset.glass = 'photo';
    return showPhoto();
  }
  glass.setDark(isDark());
  glass.serve(choice());
  new ResizeObserver(() => {
    const next = measure();
    if (JSON.stringify(next) === JSON.stringify(view)) return;
    view = next;
    glass.refresh(view);
  }).observe(section);
  new IntersectionObserver(([entry]) =>
    entry.isIntersecting ? glass.wake() : glass.pause(),
  ).observe(section);
}

function paintSection(id) {
  const drink = DRINKS[id];
  section.style.setProperty('--wall', drink.wall);
  section.style.setProperty('--words', drink.words);
  section.style.setProperty('--on-wall', drink.ink);
  section.dataset.tone = isDark() || drink.night ? 'night' : 'day';
}

function describe(recipe) {
  const liquid = `${recipe.liquid} ml nước`;
  if (!recipe.cubes) return recipe.hot ? `${liquid}, uống nóng.` : `${liquid}, không đá.`;
  return `${liquid}, ${recipe.cubes} viên đá. Mực nước dâng tới ${recipe.level.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}\u00a0cm.`;
}

function update(event) {
  const next = choice();
  const product = products.find((candidate) => candidate.id === next.id);
  const recipe = brew(next);
  paintSection(next.id);
  $('#brew-name').textContent = product.name;
  $('#brew-readout').textContent = describe(recipe);
  rollMoney($('#brew-price'), unitPriceOf(product, next.size));
  glass?.serve(next);
  if (section.dataset.glass === 'photo') showPhoto();
  if (!event) return;
  if (event.target.name === 'drink') {
    playPour();
    event.target.parentElement.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  playClink(Math.min(3, recipe.cubes), event.target.name === 'drink' ? 0.9 : 0.05);
}

function renderDrinks(selected) {
  $('#brew-drinks').innerHTML = products
    .map(
      (product) =>
        `<label><input type="radio" name="drink" value="${product.id}" ${product.id === selected ? 'checked' : ''}><span><b>${esc(product.name)}</b><small>${money(product.price)} đ</small></span></label>`,
    )
    .join('');
}

function stir() {
  glass?.stir();
  playClink(4);
}

function renderSound() {
  const on = soundEnabled();
  $('#brew-sound').innerHTML = icon(on ? 'sound' : 'mute');
  $('#brew-sound').setAttribute('aria-pressed', String(on));
}

export function initBrewBar(options) {
  ({ products, onAdd } = options);
  const part = daypartOf(new Date());
  $('#brew-greeting').textContent = part.greeting;
  renderDrinks(part.drink);
  renderSound();
  update();
  form.addEventListener('change', update);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const item = { ...choice(), note: '', qty: 1 };
    if (!onAdd(item)) return;
    flyToCart(stage, products.find((product) => product.id === item.id).thumb);
  });
  $('#brew-stir').addEventListener('click', stir);
  $('#brew-sound').addEventListener('click', () => {
    if (toggleSound()) playClink(3);
    renderSound();
  });
  stage.addEventListener('click', stir);
  section.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') glass?.lean((event.clientX / innerWidth) * 2 - 1);
  });
  document.addEventListener('themechange', () => {
    paintSection(choice().id);
    glass?.setDark(isDark());
  });
  startGlass();
}
