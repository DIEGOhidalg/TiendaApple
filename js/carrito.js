/* ===========================================================
   /js/carrito.js
   - Carga el header compartido (components/header.html)
   - Lee y renderiza el carrito desde localStorage
   - Maneja cambios de cantidad, eliminación y total CLP
   - Sincroniza el contador del carrito en el header
   =========================================================== */

/* =============== ESTADO DEL CARRITO ===============
   Leemos el carrito desde localStorage. Si no existe, [].
   Estructura esperada de cada item:
   { title: string, price: number, qty: number, img: string }
*/
let carrito = JSON.parse(localStorage.getItem("carrito")) || [];

/* =============== FORMATEO DE MONEDA (CLP) =============== */
const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

/* =============== RENDER PRINCIPAL DEL CARRITO ===============
   - Dibuja filas con los productos
   - Calcula y muestra el total
   - Agrega listeners para cambiar cantidades/eliminar
   - Muestra aviso si el carrito está vacío
*/
function renderCarrito() {
  const tbody = document.getElementById("carritoItems");
  const totalEl = document.getElementById("totalCarrito");
  const avisoVacio = document.getElementById("carritoVacio");

  if (!tbody || !totalEl || !avisoVacio) return;

  // Limpiamos el cuerpo de la tabla
  tbody.innerHTML = "";

  // Si no hay productos: mostramos aviso y total 0
  if (!carrito.length) {
    avisoVacio.classList.remove("d-none");
    totalEl.textContent = `Total: ${clp.format(0)}`;
    updateContadorCarrito();
    return;
  } else {
    avisoVacio.classList.add("d-none");
  }

  let total = 0;

  carrito.forEach((item, index) => {
    const qty = Math.max(1, Number(item.qty) || 1);
    const price = Number(item.price) || 0;
    const subtotal = price * qty;
    total += subtotal;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>
        <img src="${item.img}" alt="${item.title}" width="70" class="rounded">
      </td>
      <td>${item.title}</td>
      <td>${clp.format(price)}</td>
      <td>
        <input
          type="number"
          min="1"
          value="${qty}"
          class="form-control form-control-sm qty-input"
          data-index="${index}"
        >
      </td>
      <td>${clp.format(subtotal)}</td>
      <td>
        <button class="btn btn-danger btn-sm eliminar" data-index="${index}">
          <i class="bi bi-trash"></i> Eliminar
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Total formateado
  totalEl.textContent = `Total: ${clp.format(total)}`;

  // Listeners para cambios de cantidad
  document.querySelectorAll(".qty-input").forEach((input) => {
    input.addEventListener("change", (e) => {
      const i = Number(e.target.dataset.index);
      const nuevoValor = Math.max(1, parseInt(e.target.value, 10) || 1);
      carrito[i].qty = nuevoValor;
      guardarCarrito();
      renderCarrito(); // re-render para actualizar subtotales/total
    });
  });

  // Listeners para eliminar item
  document.querySelectorAll(".eliminar").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const i = Number(e.currentTarget.dataset.index);
      carrito.splice(i, 1);
      guardarCarrito();
      renderCarrito();
    });
  });

  // Actualizamos el badge del header con la cantidad total de unidades
  updateContadorCarrito();
}

/* =============== GUARDAR EN LOCALSTORAGE =============== */
function guardarCarrito() {
  localStorage.setItem("carrito", JSON.stringify(carrito));
}

/* =============== CONTADOR EN EL HEADER ===============
   Busca el <span id="contadorCarrito"> del header y le pone la suma de qty.
   Si es 0, lo oculta.
*/
function updateContadorCarrito() {
  const contador = document.getElementById("contadorCarrito");
  if (!contador) return; // el header podría no estar aún en el DOM
  const totalUnidades = carrito.reduce((acc, it) => acc + (Number(it.qty) || 0), 0);

  if (totalUnidades > 0) {
    contador.textContent = totalUnidades;
    contador.classList.remove("d-none");
  } else {
    contador.textContent = "";
    contador.classList.add("d-none");
  }
}

/* =============== CARGA DEL HEADER COMPARTIDO ===============
   Inserta /components/header.html dentro de #site-header.
   Importante: como carrito.html está en /pages, la ruta es ../components/...
   Cuando el header esté en el DOM, recién renderizamos el carrito para
   sincronizar el contador.
*/
function cargarHeaderYRender() {
  const headerTarget = document.getElementById("site-header");
  if (!headerTarget) {
    // Si por alguna razón no existe el contenedor, al menos renderizamos el carrito
    renderCarrito();
    return;
  }

  fetch("../components/header.html")
    .then((res) => {
      if (!res.ok) throw new Error("No se pudo cargar el header");
      return res.text();
    })
    .then((html) => {
      headerTarget.innerHTML = html;
      // Una vez insertado el header, renderizamos el carrito (contador incluido)
      renderCarrito();
    })
    .catch((err) => {
      console.error(err);
      // Si fallara, renderizamos el carrito sin header para no romper UX
      renderCarrito();
    });
}

/* =============== INICIO ===============
   Esperamos a que el DOM base esté listo, cargamos el header y renderizamos.
*/
document.addEventListener("DOMContentLoaded", cargarHeaderYRender);
