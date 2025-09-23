/* ===============================================
   app.js (para index.html)
   - Inyecta header y footer
   - Carga catálogo grande (DummyJSON) y filtra en el cliente
   - Categorías soportadas: notebooks, celulares, audifonos, accesorios
   - Vista inicial: solo productos pertenecientes a esas 4 categorías
   - Al filtrar: oculta el video; al inicio: lo muestra
   - Carrito: contador + persistencia en localStorage + toast
   =============================================== */

/* ------------------- Constantes globales ------------------- */

// Traemos todo el catálogo disponible en DummyJSON (≈194 ítems)
const BASE_LIST_URL = "https://dummyjson.com/products?limit=194";

// Lista “oficial” de categorías del header para reutilizar
const HEADER_CATS = ["notebooks", "celulares", "audifonos", "accesorios"];

// Estado del carrito en memoria
let carrito = [];

/* ------------------- Utilidades de UI ------------------- */

/** Muestra/oculta el bloque de video de portada */
function toggleVideo(mostrar) {
  const video = document.getElementById("videoContainer");
  if (!video) return;
  video.classList[mostrar ? "remove" : "add"]("hidden");
}

/** Pequeño toast de éxito (usa SweetAlert2 si está disponible) */
function toastOk(msg) {
  if (!window.Swal) return alert(msg);
  const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 2000,
    timerProgressBar: true,
  });
  Toast.fire({ icon: "success", title: msg });
}

/* ------------------- Carrito ------------------- */

/** Carga carrito desde localStorage a memoria */
function cargarCarrito() {
  const data = localStorage.getItem("carrito");
  carrito = data ? JSON.parse(data) : [];
}

/** Guarda carrito de memoria a localStorage */
function guardarCarrito() {
  localStorage.setItem("carrito", JSON.stringify(carrito));
}

/** Actualiza el badge del header con la suma de cantidades */
function actualizarContador() {
  const contador = document.getElementById("contadorCarrito");
  if (!contador) return;
  const totalItems = carrito.reduce((sum, p) => sum + (Number(p.qty) || 0), 0);
  if (totalItems > 0) {
    contador.textContent = totalItems;
    contador.classList.remove("d-none");
  } else {
    contador.textContent = "";
    contador.classList.add("d-none");
  }
}

/** Agrega 1 unidad del producto al carrito */
function agregarAlCarrito(item) {
  const existente = carrito.find((p) => p.id === item.id);
  if (existente) existente.qty += 1;
  else carrito.push(item);

  guardarCarrito();
  actualizarContador();
  toastOk("Producto agregado al carrito");
}

/* ------------------- Filtros por categoría -------------------
   - Cuando DummyJSON tiene categoría clara (laptops/smartphones), la usamos.
   - Para audífonos/accesorios usamos keywords positivas y negativas para “limpiar”.
---------------------------------------------------------------- */

const FILTERS = {
  notebooks: {
    category: "laptops",
    keywords: ["laptop", "notebook", "macbook", "ultrabook"],
  },
  celulares: {
    category: "smartphones",
    keywords: ["phone", "iphone", "android", "mobile", "smartphone"],
  },
  audifonos: {
    keywords: ["headphone", "headphones", "earphone", "earbuds", "airpods", "headset"],
    negative: ["watch", "wrist", "jewellery"],
    excludeCategories: ["womens-watches", "mens-watches"],
  },
  accesorios: {
    keywords: [
      "charger", "charging", "cable", "usb", "usbc", "type-c", "power bank", "powerbank",
      "adapter", "hub", "dongle", "dock", "docking", "router", "wifi", "bluetooth",
      "mouse", "keyboard", "webcam", "microphone", "mic", "tripod",
      "sd card", "memory card", "card reader", "screen protector", "tempered glass",
      "case", "cover", "sleeve", "stand", "cooling pad", "speaker", "portable speaker",
    ],
    negative: [
      "blender", "kitchen", "cook", "mixer", "toaster", "microwave", "coffee",
      "perfume", "fragrance", "makeup", "skincare",
      "sofa", "chair", "lamp", "bag", "handbag", "watch", "jewellery",
      "shoe", "dress", "shirt", "pants", "jacket", "coat", "car", "motorcycle", "vehicle", "sports", "sport", "balls",
      "kitchen-accessories", "fork", "forks"
    ],
    excludeCategories: [
      "groceries", "home-decoration", "furniture", "fragrances", "skincare",
      "tops", "womens-dresses", "womens-shoes", "mens-shirts", "mens-shoes",
      "mens-watches", "womens-watches", "womens-bags", "womens-jewellery",
      "sunglasses", "automotive", "motorcycle", "lighting", "sports-accessories"
    ],
  },
};

/** Devuelve true si el producto calza con el filtro indicado */
function matchProducto(prod, filtro) {
  const title = (prod.title || "").toLowerCase();
  const desc  = (prod.description || "").toLowerCase();
  const cat   = (prod.category || "").toLowerCase();

  // Categoría requerida (si existe)
  const byCatReq = filtro.category ? cat.includes(filtro.category.toLowerCase()) : true;

  // Palabras positivas (si existen)
  const kwPos = (filtro.keywords || []).map((k) => k.toLowerCase());
  const byKwPos = kwPos.length ? kwPos.some((k) => title.includes(k) || desc.includes(k)) : true;

  // Palabras negativas (para limpiar ruido)
  const kwNeg = (filtro.negative || []).map((k) => k.toLowerCase());
  const byKwNeg = kwNeg.length ? !kwNeg.some((k) => title.includes(k) || desc.includes(k)) : true;

  // Categorías que queremos excluir por completo
  const excl = (filtro.excludeCategories || []).map((c) => c.toLowerCase());
  const byCatExcl = excl.length ? !excl.some((c) => cat.includes(c)) : true;

  return byCatReq && byKwPos && byKwNeg && byCatExcl;
}

/** True si el producto pertenece a alguna de las 4 categorías del header */
function esDeCategoriasHeader(prod) {
  return HEADER_CATS.some((cat) => matchProducto(prod, FILTERS[cat]));
}

/* ------------------- Carga y pintado de productos ------------------- */

/**
 * Carga productos:
 * - categoria === "home" => unión de las 4 categorías del header (vista inicial)
 * - categoria === one of HEADER_CATS => solo esa categoría
 * - ocultarVideo: si true, ocultamos el video (cuando el usuario filtra)
 */
async function cargarProductos(categoria = "home", { ocultarVideo = false } = {}) {
  try {
    // Oculta el video al filtrar; muéstralo en la vista inicial
    toggleVideo(!ocultarVideo);

    // Traemos el gran listado
    const res = await fetch(BASE_LIST_URL);
    const data = await res.json();
    let productos = data.products || [];

    if (categoria === "home") {
      // Vista inicial: SOLO productos de las 4 categorías del header
      productos = productos.filter(esDeCategoriasHeader);
    } else if (HEADER_CATS.includes(categoria)) {
      // Filtro específico
      productos = productos.filter((p) => matchProducto(p, FILTERS[categoria]));
    } else {
      // Si llega una categoría desconocida, mostramos vacío para no colar ruido
      productos = [];
    }

    pintarProductos(productos);
  } catch (err) {
    console.error("Error al cargar productos:", err);
    mostrarErrorProductos();
  }
}

/** Pinta tarjetas de producto en el grid y asigna eventos de “Agregar al carrito” */
function pintarProductos(productos) {
  const totalEl = document.getElementById("totalProductos");
  if (totalEl) totalEl.textContent = `${productos.length} productos encontrados`;

  const cont = document.getElementById("productos");
  if (!cont) return;

  cont.innerHTML = "";
  productos.forEach((prod) => {
    const col = document.createElement("div");
    col.className = "col-md-4 col-lg-3 mb-4";
    col.innerHTML = `
      <div class="card h-100 shadow-sm producto-card">
        <img src="${prod.thumbnail}" class="card-img-top p-3" alt="${prod.title}" style="height:200px;object-fit:contain;">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${prod.title}</h5>
          <p class="card-text text-muted">${(prod.description || "").substring(0, 60)}...</p>
          <p class="fw-bold text-success mb-2">$${prod.price}</p>
          <div class="d-grid gap-2 mt-auto">
            <a href="pages/producto.html?id=${prod.id}" class="btn btn-outline-secondary">Ver detalle</a>
            <button class="btn btn-primary btn-add"
              data-id="${prod.id}"
              data-title="${prod.title}"
              data-price="${prod.price}"
              data-img="${prod.thumbnail}">
              Agregar al carrito
            </button>
          </div>
        </div>
      </div>
    `;
    cont.appendChild(col);
  });

  // Click “Agregar al carrito”
  cont.querySelectorAll(".btn-add").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = {
        id: btn.dataset.id,
        title: btn.dataset.title,
        price: parseFloat(btn.dataset.price),
        img: btn.dataset.img,
        qty: 1,
      };
      agregarAlCarrito(item);
    });
  });
}

/** Mensaje de error cuando falla la carga */
function mostrarErrorProductos() {
  const cont = document.getElementById("productos");
  if (!cont) return;
  cont.innerHTML = `
    <div class="col-12">
      <div class="alert alert-danger">
        No se pudieron cargar los productos. Intenta recargar la página.
      </div>
    </div>`;
}

/* ------------------- Header/Footer y eventos ------------------- */

/** Inyecta el header y conecta los listeners de las categorías */
function cargarHeader() {
  return fetch("components/header.html")
    .then((res) => res.text())
    .then((html) => {
      const header = document.getElementById("site-header");
      if (!header) return;
      header.innerHTML = html;

      // Click en categorías del menú → filtrar y ocultar video
      document.querySelectorAll(".categoria").forEach((link) => {
        link.addEventListener("click", (e) => {
          e.preventDefault();
          const cat = link.dataset.cat; // notebooks | celulares | audifonos | accesorios
          cargarProductos(cat, { ocultarVideo: true });
        });
      });

      // Al tener el header en el DOM, actualizamos el contador
      actualizarContador();
    });
}

/** Inyecta el footer (opcional) */
function cargarFooter() {
  return fetch("components/footer.html")
    .then((res) => res.text())
    .then((html) => {
      const footer = document.getElementById("site-footer");
      if (footer) footer.innerHTML = html;
    });
}

/* ------------------- Modal de descuento ------------------- */

function prepararModalDescuento() {
  // Muestra el modal 3s después
  setTimeout(() => {
    const modalElement = document.getElementById("descuentoModal");
    if (!modalElement) return;
    const modal = new bootstrap.Modal(modalElement);
    modal.show();
  }, 3000);

  // Validación mínima del formulario
  const form = document.getElementById("formDescuento");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nombre = document.getElementById("nombre");
    const email = document.getElementById("email");
    let ok = true;

    if (!nombre.value.trim()) {
      nombre.classList.add("is-invalid");
      ok = false;
    } else {
      nombre.classList.remove("is-invalid");
      nombre.classList.add("is-valid");
    }

    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(email.value.trim())) {
      email.classList.add("is-invalid");
      ok = false;
    } else {
      email.classList.remove("is-invalid");
      email.classList.add("is-valid");
    }

    if (ok) {
      alert(`🎉 ¡Gracias ${nombre.value}! Enviamos tu 10% a ${email.value}`);
      form.reset();
      const modal = bootstrap.Modal.getInstance(document.getElementById("descuentoModal"));
      if (modal) modal.hide();
    }
  });
}

/* ------------------- Inicio ------------------- */

document.addEventListener("DOMContentLoaded", async () => {
  // 1) Sincroniza carrito de localStorage
  cargarCarrito();

  // 2) Inyecta header y footer en paralelo
  await Promise.all([cargarHeader(), cargarFooter()]);

  // 3) Vista inicial: mostramos video y SOLO productos de las 4 categorías del header
  toggleVideo(true);
  cargarProductos("home", { ocultarVideo: false });

  // 4) Modal de descuento
  prepararModalDescuento();
});
