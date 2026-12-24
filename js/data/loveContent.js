// Đọc toàn bộ nội dung chữ & đường dẫn ảnh trực tiếp từ HTML (#universe-content trong index.html).
// File JS này chỉ giữ thông số màu sắc / bầu không khí / hiệu ứng 3D.

const WORLD_ATMOSPHERES = {
  'christmas-island': {
    skyTop: 0x0c1738, skyMid: 0x1c315e, skyHorizon: 0x6b89b8,
    auroraColorA: 0x66ffd2, auroraColorB: 0x9b87ff,
    fogColor: 0x1d2f54, fogDensity: 0.0115, bloomStrength: 0.42,
    particleMode: 'snow', particleColor: 0xffffff, particleSize: 1.0, audioMood: 0
  },
  'love-garden': {
    skyTop: 0x0e0820, skyMid: 0x2c1646, skyHorizon: 0x9b4d78,
    auroraColorA: 0xff8bb7, auroraColorB: 0xffcf99,
    fogColor: 0x241436, fogDensity: 0.013, bloomStrength: 0.44,
    particleMode: 'petals', particleColor: 0xffb3cf, particleSize: 0.72, audioMood: 1
  },
  'our-memories': {
    skyTop: 0x0c0d24, skyMid: 0x1d1c46, skyHorizon: 0x56468a,
    auroraColorA: 0xa694ff, auroraColorB: 0xffb0d6,
    fogColor: 0x161634, fogDensity: 0.013, bloomStrength: 0.42,
    particleMode: 'stardust', particleColor: 0xe6d6ff, particleSize: 0.62, audioMood: 2
  },
  'romantic-universe': {
    skyTop: 0x03030f, skyMid: 0x0f092c, skyHorizon: 0x2a144a,
    auroraColorA: 0xff6fb3, auroraColorB: 0x6dd7ff,
    fogColor: 0x09071d, fogDensity: 0.0052, bloomStrength: 0.46,
    particleMode: 'cosmic', particleColor: 0xdff2ff, particleSize: 0.56, audioMood: 3
  },
  'love-cabin': {
    skyTop: 0x0b1224, skyMid: 0x19253f, skyHorizon: 0x5a4548,
    auroraColorA: 0xffba78, auroraColorB: 0x89c4ff,
    fogColor: 0x1e1819, fogDensity: 0.018, bloomStrength: 0.4,
    particleMode: 'embers', particleColor: 0xffc07a, particleSize: 0.82, audioMood: 4
  },
  'love-cinema': {
    skyTop: 0x0c0718, skyMid: 0x24102c, skyHorizon: 0x542142,
    auroraColorA: 0xffa6ca, auroraColorB: 0xffd59c,
    fogColor: 0x1b0e20, fogDensity: 0.015, bloomStrength: 0.36,
    particleMode: 'stardust', particleColor: 0xffdfbf, particleSize: 0.54, audioMood: 4
  },
  'forever-together': {
    skyTop: 0x05081d, skyMid: 0x151c48, skyHorizon: 0x4b3b6e,
    auroraColorA: 0xffd292, auroraColorB: 0xff8ec2,
    fogColor: 0x0f1434, fogDensity: 0.0075, bloomStrength: 0.46,
    particleMode: 'gold', particleColor: 0xffe0a6, particleSize: 0.64, audioMood: 5
  }
};

function readParagraphs(container) {
  if (!container) return '';
  const ps = [...container.querySelectorAll('p')].map((p) => p.textContent.trim()).filter(Boolean);
  return ps.length ? ps.join('\n\n') : container.textContent.trim();
}

function readStories(groupName) {
  const out = {};
  document.querySelectorAll(`#universe-content [data-stories="${groupName}"] [data-story-key]`).forEach((el) => {
    const key = el.dataset.storyKey;
    out[key] = {
      eyebrow: el.dataset.eyebrow || '',
      emblem: el.dataset.emblem || '✦',
      title: el.querySelector('[data-field="title"]')?.textContent.trim() || '',
      meta: el.querySelector('[data-field="meta"]')?.textContent.trim() || '',
      body: readParagraphs(el.querySelector('[data-field="body"]'))
    };
  });
  return out;
}

export const WORLDS_META = [...document.querySelectorAll('#universe-content [data-worlds] [data-world-id]')].map((el, i) => {
  const id = el.dataset.worldId;
  return {
    id,
    index: Number(el.dataset.index ?? i),
    roman: el.dataset.roman || `CHƯƠNG ${i + 1}`,
    shortName: el.dataset.shortName || '',
    title: el.querySelector('[data-field="title"]')?.textContent.trim() || id,
    tag: el.dataset.tag || '',
    subtitle: el.querySelector('[data-field="subtitle"]')?.textContent.trim() || '',
    portalLabel: el.dataset.portalLabel || '',
    atmosphere: WORLD_ATMOSPHERES[id] || WORLD_ATMOSPHERES['christmas-island']
  };
});

export const MEMORIES_DATA = [...document.querySelectorAll('#memory-photos .memory-item')].map((el, i) => {
  const img = el.querySelector('img');
  return {
    id: el.dataset.id || `mem-${i + 1}`,
    title: el.querySelector('[data-field="title"]')?.textContent.trim() || '',
    date: el.querySelector('[data-field="date"]')?.textContent.trim() || '',
    location: el.querySelector('[data-field="location"]')?.textContent.trim() || '',
    theme: el.dataset.theme || 'sunset-meet',
    imageSrc: img?.getAttribute('src') || '',
    story: el.querySelector('[data-field="story"]')?.textContent.trim() || '',
    quote: el.querySelector('[data-field="quote"]')?.textContent.trim() || ''
  };
});

export const ISLAND_STORIES = readStories('island');
export const GARDEN_STORIES = readStories('garden');
export const UNIVERSE_STORIES = readStories('universe');
export const CABIN_STORIES = readStories('cabin');
export const CINEMA_STORIES = readStories('cinema');

const letterEl = document.getElementById('forever-letter-content');
export const FOREVER_LETTER = {
  heading: letterEl?.querySelector('[data-field="heading"]')?.textContent.trim() || '',
  body: readParagraphs(letterEl?.querySelector('[data-field="body"]')),
  signature: letterEl?.querySelector('[data-field="signature"]')?.textContent.trim() || ''
};
