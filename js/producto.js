// producto.js — Detalle completo con datos extra
const params = new URLSearchParams(location.search);
const id = Number(params.get("id"));
const cont = document.getElementById("detalle");

if (!id) {
  cont.innerHTML = `<div class="col-12"><div class="alert alert-danger">Falta ?id=</div></div>`;
} else {
  load();
}

// Cargar el header de forma dinámica
fetch('../components/header.html')
  .then(res => res.text())
  .then(html => {
    document.getElementById('site-header').innerHTML = html;

    // Registrar listeners para la navegación por categorías del header
    document.querySelectorAll('.categoria').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        const cat = link.dataset.cat || "apple";
        // Corregido: subir un nivel para llegar a index.html
        window.location.href = `../index.html?cat=${encodeURIComponent(cat)}`;
      });
    });

    // Cargar la lógica del carrito desde app.js
    const script = document.createElement('script');
    script.src = '../js/app.js'; // Corregido: subir un nivel para llegar a /js
    document.body.appendChild(script);

  })
  .catch(error => {
    console.error('Error al cargar header:', error);
  });


// ================== LÓGICA DE PRODUCTO ==================
async function load() {
  try {
    const searchRes = await fetch("https://dummyjson.com/products/search?q=apple");
    const search = await searchRes.json();
    let p = (search.products || []).find(x => Number(x.id) === id);

    if (!p) {
      const byIdRes = await fetch(`https://dummyjson.com/products/${id}`);
      if (byIdRes.ok) p = await byIdRes.json();
    }
    if (!p) throw new Error("Producto no encontrado");

    renderDetail(p);
    
    // Guardar en variable global para el carrito
    window.currentProduct = p;
  } catch (e) {
    console.error(e);
    cont.innerHTML = `<div class="col-12"><div class="alert alert-danger">No se pudo cargar el producto.</div></div>`;
  }
}

// ================== HELPERS ==================
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString();
}
function chip(v) {
  return `<span class="badge rounded-pill text-bg-secondary me-1 mb-1">${v}</span>`;
}
function stars(r = 0) {
  const n = Math.round(r);
  return "★".repeat(n) + "☆".repeat(5 - n);
}

// ================== RENDER DETALLE ==================
function renderDetail(p) {
  const mainImg = p.thumbnail || (p.images && p.images[0]) || "";
  const thumbs = (p.images && p.images.length ? p.images : [mainImg]).slice(0, 6);

  cont.innerHTML = `
    <div class="col-12 col-lg-6">
      <img id="mainImg" src="${mainImg}" class="img-fluid rounded shadow-sm mb-2" alt="${p.title}">
      <div class="d-flex gap-2 flex-wrap">
        ${thumbs.map((src,i)=>`
          <img src="${src}" width="80" height="80"
               class="border rounded ${i===0?'border-primary':''}" style="cursor:pointer" alt="miniatura">
        `).join('')}
      </div>
    </div>

    <div class="col-12 col-lg-6">
      <h1 class="h4 mb-1">${p.title}</h1>
      <p class="text-muted mb-2">
        Marca: <strong>${p.brand || "—"}</strong> ·
        Categoría: <strong>${p.category || "—"}</strong> ·
        SKU: <strong>${p.sku || "—"}</strong>
      </p>

      <div class="d-flex flex-wrap gap-2 mb-2">
        <span class="badge text-bg-success">${p.availabilityStatus || "Disponible"}</span>
        <span class="badge text-bg-warning-subtle text-warning">⭐ ${p.rating ?? "—"} (${stars(p.rating)})</span>
        ${p.discountPercentage ? `<span class="badge text-bg-danger">-${p.discountPercentage}%</span>` : ""}
        ${typeof p.stock === "number" ? `<span class="badge text-bg-secondary">Stock: ${p.stock}</span>` : ""}
        ${p.minimumOrderQuantity ? `<span class="badge text-bg-info">Mín. ${p.minimumOrderQuantity} u.</span>` : ""}
      </div>

      <p class="fs-3 fw-bold text-success">$${p.price}</p>
      <p class="mb-3">${p.description || ""}</p>

      <div class="d-grid gap-2 d-sm-flex mb-4">
        <button id="btnAdd" class="btn btn-primary">Agregar al carrito</button>
        <a class="btn btn-outline-secondary" href="../index.html">Seguir comprando</a>
      </div>

      <div class="row g-3">
        <div class="col-12 col-md-6">
          <h2 class="h6">Envío & Garantía</h2>
          <ul class="small text-muted mb-0">
            <li>${p.shippingInformation || "Envío estándar"}</li>
            <li>${p.warrantyInformation || "Garantía 1 año"}</li>
            <li>Devoluciones: ${p.returnPolicy || "10 días"}</li>
          </ul>
        </div>
        <div class="col-12 col-md-6">
          <h2 class="h6">Dimensiones & Peso</h2>
          <ul class="small text-muted mb-0">
            <li>Peso: ${p.weight ?? "—"} kg</li>
            <li>Alto: ${p.dimensions?.height ?? "—"} cm</li>
            <li>Ancho: ${p.dimensions?.width ?? "—"} cm</li>
            <li>Profundidad: ${p.dimensions?.depth ?? "—"} cm</li>
          </ul>
        </div>
      </div>

      ${Array.isArray(p.tags) && p.tags.length
        ? `<div class="mt-3">${p.tags.map(t => chip(t)).join("")}</div>`
        : ""}

      ${p.meta?.barcode || p.meta?.qrCode ? `
        <div class="mt-4 p-3 border rounded bg-white">
          <h2 class="h6 mb-2">Identificación</h2>
          <div class="d-flex align-items-center gap-4 flex-wrap">
            <div><div class="small text-muted">Barcode</div><div class="fw-semibold">${p.meta?.barcode || "—"}</div></div>
            ${p.meta?.qrCode ? `<div><div class="small text-muted mb-1">QR</div><img src="${p.meta.qrCode}" alt="QR" width="96" height="96" class="border rounded"></div>` : ""}
            <div class="ms-auto small text-muted">
              Creado: ${formatDate(p.meta?.createdAt)} · Actualizado: ${formatDate(p.meta?.updatedAt)}
            </div>
          </div>
        </div>` : ""
      }
    </div>

    <div class="col-12 mt-4">
      <h2 class="h6 mb-3">Reseñas</h2>
      ${Array.isArray(p.reviews) && p.reviews.length
        ? p.reviews.slice(0,5).map(r => `
            <div class="p-3 mb-2 border rounded bg-white">
              <div class="d-flex justify-content-between">
                <strong>${r.reviewerName || "Anónimo"}</strong>
                <span class="text-warning">${stars(r.rating)} (${r.rating})</span>
              </div>
              <div class="small text-muted">${formatDate(r.date)} · ${r.reviewerEmail || ""}</div>
              <p class="mb-0 mt-2">${r.comment || ""}</p>
            </div>
          `).join("")
        : `<div class="text-muted">Aún no hay reseñas.</div>`
      }
    </div>
  `;

  // Mini-galería
  document.querySelectorAll('#detalle img[width="80"]').forEach(img => {
    img.addEventListener('click', () => {
      document.getElementById('mainImg').src = img.src;
      document.querySelectorAll('#detalle img[width="80"]').forEach(t => t.classList.remove('border-primary'));
      img.classList.add('border-primary');
    });
  });
}
