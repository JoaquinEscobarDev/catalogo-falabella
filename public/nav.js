// Barra inferior común a todas las páginas. En la portada, app.js intercepta
// "Inicio" y "Buscar" para no recargar; en las demás son enlaces normales.
(() => {
  const ico = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ITEMS = [
    ['garantias', '/garantias', 'Garantías', ico('<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/><path d="m9 12 2 2 4-4"/>')],
    ['turnos', '/puestos', 'Turnos', ico('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>')],
    ['inicio', '/', 'Inicio', ico('<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>')],
    ['buscar', '/?buscar=1', 'Buscar', ico('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')],
    ['calculadora', '/calculadoras', 'Calculadora', ico('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>')],
  ];
  const ruta = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const nav = document.createElement('nav');
  nav.className = 'nav-inferior';
  nav.id = 'navInferior';
  nav.setAttribute('aria-label', 'Navegación');
  nav.innerHTML = ITEMS.map(([clave, href, txt, icono]) =>
    `<a href="${href}" data-nav="${clave}" class="${clave === 'inicio' ? 'nav-centro ' : ''}${href === ruta || (clave === 'inicio' && ruta === '/index') ? 'active' : ''}"><span class="nav-ico">${icono}</span><span>${txt}</span></a>`).join('');
  document.body.appendChild(nav);
  document.body.classList.add('con-nav');
})();
