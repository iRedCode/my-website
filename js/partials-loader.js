// Простой загрузчик partial'ов: подгружает /partials/header.html в #site-header

async function loadPartial(selector, url) {
  const el = document.querySelector(selector);
  if (!el) return;
  try {
    const res = await fetch(url, {cache: "no-cache"});
    if (!res.ok) {
      console.warn('Failed to load partial', url, res.status);
      return;
    }
    const html = await res.text();
    el.innerHTML = html;
  } catch (err) {
    console.error('Error loading partial', url, err);
  }
}

document.addEventListener('DOMContentLoaded', function() {
  loadPartial('#site-header', '/partials/header.html');
});