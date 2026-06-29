/* =============================================
   LA PERLA — script.js
   Carrusel + Carrito + Formulario + Nav
   ============================================= */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    construirCarrusel();
    iniciarCarrusel();
    cerrarMenuAlNavegar();
    iniciarCarrito();
    iniciarFormCotizar();
    marcarNavActivo();
  }

  /* ══════════════════════════════════════════
     CARRUSEL
     ══════════════════════════════════════════ */
  function construirCarrusel() {
    const catalogo = document.getElementById("catalogo");
    if (!catalogo) return;

    const divProductos = Array.from(catalogo.querySelectorAll("div[id^='producto-']"));
    if (divProductos.length === 0) return;

    const productos = divProductos.map((div) => {
      const titulo =
        div.querySelector("h3")?.textContent.trim() ||
        div.querySelector("h2")?.textContent.trim() ||
        "Producto";
      const img = div.querySelector("img");
      const src = img ? img.getAttribute("src") : "";
      const alt = img ? img.getAttribute("alt") : titulo;
      const parrafos = Array.from(div.querySelectorAll("p"));
      let precio = "";
      let precioNum = 0;
      const descripciones = [];
      parrafos.forEach((p) => {
        const texto = p.textContent.trim();
        if (/precio/i.test(texto)) {
          precio = texto;
          const match = texto.match(/[\d.]+/);
          if (match) precioNum = parseFloat(match[0]);
        } else {
          descripciones.push(texto);
        }
      });
      return { titulo, src, alt, precio, precioNum, descripciones };
    });

    divProductos.forEach((div) => div.remove());

    const tituloH2 = catalogo.querySelector("h2");
    const wrapper = document.createElement("div");
    wrapper.className = "carrusel-wrapper";
    const track = document.createElement("div");
    track.className = "carrusel-track";
    track.id = "carrusel-track";

    productos.forEach((prod, idx) => {
      const slide = document.createElement("div");
      slide.className = "carrusel-slide";
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-label", `${idx + 1} de ${productos.length}`);
      slide.innerHTML = `
        <div class="producto-card">
          <h3>${prod.titulo}</h3>
          ${prod.src ? `<img src="${prod.src}" alt="${prod.alt}" loading="lazy">` : ""}
          ${prod.descripciones.map((d) => `<p>${d}</p>`).join("")}
          ${prod.precio ? `<p class="producto-precio">${prod.precio}</p>` : ""}
          <button class="btn-agregar" data-nombre="${prod.titulo}" data-precio="${prod.precioNum}">
            🛒 Agregar al carrito
          </button>
        </div>`;
      track.appendChild(slide);
    });

    wrapper.appendChild(track);

    const controles = document.createElement("div");
    controles.className = "carrusel-controles";
    const btnPrev = document.createElement("button");
    btnPrev.className = "carrusel-btn"; btnPrev.id = "btn-prev";
    btnPrev.innerHTML = "&#8592;"; btnPrev.setAttribute("aria-label", "Anterior");
    const dotsContainer = document.createElement("div");
    dotsContainer.className = "carrusel-dots"; dotsContainer.id = "carrusel-dots";
    const contador = document.createElement("span");
    contador.className = "carrusel-contador"; contador.id = "carrusel-contador";
    const btnNext = document.createElement("button");
    btnNext.className = "carrusel-btn"; btnNext.id = "btn-next";
    btnNext.innerHTML = "&#8594;"; btnNext.setAttribute("aria-label", "Siguiente");

    productos.forEach((_, idx) => {
      const dot = document.createElement("button");
      dot.className = "dot" + (idx === 0 ? " activo" : "");
      dot.setAttribute("aria-label", `Producto ${idx + 1}`);
      dot.dataset.idx = idx;
      dotsContainer.appendChild(dot);
    });

    controles.appendChild(btnPrev);
    controles.appendChild(dotsContainer);
    controles.appendChild(contador);
    controles.appendChild(btnNext);

    if (tituloH2) {
      tituloH2.insertAdjacentElement("afterend", controles);
      tituloH2.insertAdjacentElement("afterend", wrapper);
    } else {
      catalogo.appendChild(wrapper);
      catalogo.appendChild(controles);
    }

    /* Delegación de eventos para botones de agregar */
    wrapper.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn-agregar");
      if (!btn) return;
      agregarAlCarrito(btn.dataset.nombre, parseFloat(btn.dataset.precio));
      btn.textContent = "✅ Agregado";
      btn.style.background = "#28a745";
      setTimeout(() => {
        btn.textContent = "🛒 Agregar al carrito";
        btn.style.background = "";
      }, 1500);
    });
  }

  function iniciarCarrusel() {
    const track    = document.getElementById("carrusel-track");
    const btnPrev  = document.getElementById("btn-prev");
    const btnNext  = document.getElementById("btn-next");
    const contador = document.getElementById("carrusel-contador");
    const dotsEl   = document.getElementById("carrusel-dots");
    if (!track || !btnPrev || !btnNext) return;

    const slides = track.querySelectorAll(".carrusel-slide");
    const total  = slides.length;
    let actual   = 0;
    let autoplay = null;
    let startX   = null;

    function irA(idx) {
      if (idx < 0) idx = total - 1;
      if (idx >= total) idx = 0;
      actual = idx;
      track.style.transform = `translateX(-${actual * 100}%)`;
      dotsEl?.querySelectorAll(".dot").forEach((d, i) => {
        d.classList.toggle("activo", i === actual);
      });
      if (contador) contador.textContent = `${actual + 1} / ${total}`;
    }

    btnNext.addEventListener("click", () => { resetAutoplay(); irA(actual + 1); });
    btnPrev.addEventListener("click", () => { resetAutoplay(); irA(actual - 1); });
    dotsEl?.addEventListener("click", (e) => {
      if (e.target.dataset.idx !== undefined) { resetAutoplay(); irA(+e.target.dataset.idx); }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { resetAutoplay(); irA(actual + 1); }
      if (e.key === "ArrowLeft")  { resetAutoplay(); irA(actual - 1); }
    });

    track.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const diff = startX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 40) { resetAutoplay(); irA(diff > 0 ? actual + 1 : actual - 1); }
      startX = null;
    });

    function iniciarAutoplay() { autoplay = setInterval(() => irA(actual + 1), 4000); }
    function resetAutoplay()   { clearInterval(autoplay); iniciarAutoplay(); }

    track.closest(".carrusel-wrapper")?.addEventListener("mouseenter", () => clearInterval(autoplay));
    track.closest(".carrusel-wrapper")?.addEventListener("mouseleave", () => iniciarAutoplay());

    irA(0);
    iniciarAutoplay();
  }

  /* ══════════════════════════════════════════
     CARRITO
     ══════════════════════════════════════════ */
  let carrito = JSON.parse(localStorage.getItem("laperla-carrito") || "[]");

  function guardarCarrito() {
    localStorage.setItem("laperla-carrito", JSON.stringify(carrito));
  }

  function agregarAlCarrito(nombre, precio) {
    const existe = carrito.find((p) => p.nombre === nombre);
    if (existe) {
      existe.qty += 1;
    } else {
      carrito.push({ nombre, precio, qty: 1 });
    }
    guardarCarrito();
    renderCarrito();
    actualizarBadge();
  }

  function renderCarrito() {
    const lista   = document.getElementById("carrito-lista");
    const totalEl = document.getElementById("carrito-total");
    const montoEl = document.getElementById("carrito-monto");
    const limpiar = document.getElementById("btn-limpiar");
    if (!lista) return;

    if (carrito.length === 0) {
      lista.innerHTML = `<p class="carrito-vacio">Tu carrito está vacío. Agrega productos desde el catálogo.</p>`;
      if (totalEl) totalEl.style.display = "none";
      if (limpiar) limpiar.style.display = "none";
      return;
    }

    lista.innerHTML = carrito.map((item, i) => `
      <div class="carrito-item">
        <span class="carrito-item-nombre">${item.nombre}</span>
        <div class="carrito-item-qty">
          <button data-accion="menos" data-idx="${i}">−</button>
          <span>${item.qty}</span>
          <button data-accion="mas" data-idx="${i}">+</button>
        </div>
        <span class="carrito-item-precio">S/ ${(item.precio * item.qty).toFixed(2)}</span>
        <button data-accion="quitar" data-idx="${i}" style="background:transparent;border:none;cursor:pointer;font-size:1.1rem;color:#ccc;" title="Quitar">✕</button>
      </div>
    `).join("");

    const total = carrito.reduce((acc, item) => acc + item.precio * item.qty, 0);
    if (totalEl) totalEl.style.display = "flex";
    if (montoEl) montoEl.textContent = `S/ ${total.toFixed(2)}`;
    if (limpiar) limpiar.style.display = "block";
  }

  function iniciarCarrito() {
    renderCarrito();
    actualizarBadge();

    document.getElementById("carrito-lista")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-accion]");
      if (!btn) return;
      const idx = parseInt(btn.dataset.idx);
      if (btn.dataset.accion === "mas")    carrito[idx].qty += 1;
      if (btn.dataset.accion === "menos") {
        carrito[idx].qty -= 1;
        if (carrito[idx].qty <= 0) carrito.splice(idx, 1);
      }
      if (btn.dataset.accion === "quitar") carrito.splice(idx, 1);
      guardarCarrito();
      renderCarrito();
      actualizarBadge();
    });

    document.getElementById("btn-limpiar")?.addEventListener("click", () => {
      carrito = [];
      guardarCarrito();
      renderCarrito();
      actualizarBadge();
    });
  }

  function actualizarBadge() {
    const enlaceCarrito = document.querySelector(".cabecera__carrito");
    if (!enlaceCarrito) return;
    const total = carrito.reduce((acc, i) => acc + i.qty, 0);
    let badge = enlaceCarrito.querySelector(".carrito-badge");
    if (total === 0) { if (badge) badge.remove(); return; }
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "carrito-badge";
      enlaceCarrito.appendChild(badge);
    }
    badge.textContent = total;
  }

  /* ══════════════════════════════════════════
     FORMULARIO COTIZAR
     ══════════════════════════════════════════ */
  function iniciarFormCotizar() {
    const form  = document.getElementById("form-cotizar");
    const exito = document.getElementById("cotizar-exito");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      form.style.display = "none";
      if (exito) exito.style.display = "block";
      setTimeout(() => {
        form.style.display = "grid";
        if (exito) exito.style.display = "none";
        form.reset();
      }, 5000);
    });
  }

  /* ══════════════════════════════════════════
     NAV ACTIVO AL HACER SCROLL
     ══════════════════════════════════════════ */
  function marcarNavActivo() {
    const secciones = ["inicio", "servicios", "nosotros", "cotizar", "contacto", "carrito"];
    const enlaces   = document.querySelectorAll(".cabecera__enlace");

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          enlaces.forEach((a) => {
            const activo = a.getAttribute("href") === "#" + id;
            a.style.background = activo ? "rgba(255,255,255,0.2)" : "";
            a.style.color      = activo ? "var(--dorado)" : "";
          });
        }
      });
    }, { threshold: 0.3 });

    secciones.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }

  /* ══════════════════════════════════════════
     CERRAR MENÚ AL NAVEGAR
     ══════════════════════════════════════════ */
  function cerrarMenuAlNavegar() {
    const toggle = document.getElementById("menu-toggle");
    if (!toggle) return;
    document.querySelectorAll(".cabecera__enlace, .cabecera__cta, .cabecera__carrito").forEach((a) => {
      a.addEventListener("click", () => { toggle.checked = false; });
    });
  }

})();