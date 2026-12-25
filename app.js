"use strict";

/* ---------- Estado ---------- */
const CLAVE = "polete-v1";
const copiaInicial = () => JSON.parse(JSON.stringify(DATOS_INICIALES));

function cargar() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || copiaInicial(); }
  catch { return copiaInicial(); }
}
let S = cargar();
const filtros = { texto: "", zona: "", area: "", modalidad: "", rapido: false };

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(S)); }
  catch { aviso("El navegador no permite guardar. Los cambios se perderán al cerrar."); }
}

/* ---------- Utilidades ---------- */
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nuevoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const alumno = (id) => S.alumnos.find((x) => x.id === id);
const empresa = (id) => S.empresas.find((x) => x.id === id);
const oferta = (id) => S.ofertas.find((x) => x.id === id);
const candidatura = (id) => S.candidaturas.find((x) => x.id === id);
const yo = () => alumno(S.yo);
const sinAcentos = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const fecha = (iso) => iso ? new Date(iso + "T12:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "sin definir";
const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const euros = (n) => Number(n).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " €/h";
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

let temporizador;
function aviso(t) {
  const el = $("#toast");
  el.textContent = t;
  el.classList.add("on");
  clearTimeout(temporizador);
  temporizador = setTimeout(() => el.classList.remove("on"), 4000);
}

const campo = (etiqueta, nombre, valor = "", extra = "", ayuda = "") =>
  `<label class="field">${etiqueta}${ayuda ? `<small>${ayuda}</small>` : ""}<input name="${nombre}" value="${esc(valor)}" ${extra}></label>`;
const area = (etiqueta, nombre, valor = "", extra = "") =>
  `<label class="field wide">${etiqueta}<textarea name="${nombre}" rows="4" ${extra}>${esc(valor)}</textarea></label>`;
const lista = (etiqueta, nombre, opciones, valor) =>
  `<label class="field">${etiqueta}<select name="${nombre}">${opciones.map((o) => `<option ${o === valor ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
const vacio = (titulo, texto, accion = "") => `<div class="empty"><h2>${titulo}</h2><p>${texto}</p>${accion}</div>`;
const etiquetaConvenio = (e) => e.colabora
  ? `<span class="tag ok">Ya colabora con la universidad</span>`
  : `<span class="tag new">Convenio nuevo</span>`;

/* ---------- Lógica del convenio ---------- */
function horasTotales(c) {
  if (!c.inicio || !c.fin || c.fin < c.inicio) return 0;
  const d = new Date(c.inicio + "T12:00"), fin = new Date(c.fin + "T12:00");
  let dias = 0;
  for (; d <= fin; d.setDate(d.getDate() + 1)) if (d.getDay() % 6) dias++;
  return dias * Number(c.horasDia || 0);
}

function comprobar(k) {
  const c = k.convenio, a = alumno(k.alumno), e = empresa(oferta(k.oferta).empresa), h = horasTotales(c);
  return [
    { ok: !!(a.nombre && a.dni && a.grado), texto: "Datos del alumno completos" },
    { ok: !!(e.nif && e.direccion && e.representante && e.cargo && e.tutor), texto: "Datos fiscales, representante y tutor de la empresa" },
    { ok: !!(c.inicio && c.fin && c.fin > c.inicio && c.tareas.trim()), texto: "Fechas y proyecto formativo" },
    { ok: Number(a.creditos) >= REGLAS.creditosMinimos, texto: `Créditos superados: ${a.creditos || 0} (mínimo ${REGLAS.creditosMinimos})` },
    { ok: h > 0 && h <= REGLAS.horasMaximas && c.horasDia <= REGLAS.horasDiaMaximas, texto: `Duración: ${h} horas (máximo ${REGLAS.horasMaximas})` }
  ];
}
const datosListos = (k) => comprobar(k).every((x) => x.ok);

function fase(k) {
  const c = k.convenio;
  if (c.universidad) return 4;
  if (!datosListos(k)) return 0;
  if (!c.alumno) return 1;
  if (!c.empresa) return 2;
  return 3;
}
const FASES = ["Completar datos", "Conformidad del alumno", "Conformidad de la empresa", "Revisión de la universidad"];
const textoFase = (k) => fase(k) === 4 ? "Convenio aprobado" : "Siguiente paso: " + FASES[fase(k)].toLowerCase();
const recorrido = (k) => `<ol class="track">${FASES.map((f, i) => {
  const n = fase(k), estado = i < n ? "done" : i === n ? "now" : "";
  return `<li class="${estado}" ${estado === "now" ? 'aria-current="step"' : ""}><b>${i < n ? "✓" : i + 1}</b>${f}</li>`;
}).join("")}</ol>`;

// Si cambian los datos, las conformidades anteriores dejan de valer.
function invalidar(filtro) {
  S.candidaturas.filter((k) => k.convenio && !k.convenio.universidad && filtro(k))
    .forEach((k) => { k.convenio.alumno = k.convenio.empresa = false; });
}

/* ---------- Vistas: alumno ---------- */
function ofertasFiltradas(ignorarZona) {
  const t = sinAcentos(filtros.texto.trim());
  return S.ofertas.filter((o) => {
    const e = empresa(o.empresa);
    return (!t || sinAcentos([o.titulo, e.nombre, o.descripcion, o.requisitos, o.area].join(" ")).includes(t))
      && (ignorarZona || !filtros.zona || o.zona === filtros.zona)
      && (!filtros.area || o.area === filtros.area)
      && (!filtros.modalidad || o.modalidad === filtros.modalidad)
      && (!filtros.rapido || e.colabora);
  });
}

function resultados() {
  const porZona = ofertasFiltradas(true), os = ofertasFiltradas(false);
  const zona = (v, n) => `<button data-act="zona" data-v="${esc(v)}" aria-pressed="${filtros.zona === v}">${v || "Todas"} <span>${n}</span></button>`;
  return `<div class="zones" role="group" aria-label="Zona">${zona("", porZona.length)}${ZONAS.map((z) => zona(z, porZona.filter((o) => o.zona === z).length)).join("")}</div>
    <p class="count" aria-live="polite">${plural(os.length, "oferta", "ofertas")}</p>
    ${os.length ? `<ul class="offers">${os.map(filaOferta).join("")}</ul>`
      : vacio("No hay ofertas con estos filtros", "Prueba otra zona o quita algún filtro.", `<button class="btn alt" data-act="limpiar">Quitar filtros</button>`)}`;
}

function filaOferta(o) {
  const e = empresa(o.empresa), k = S.candidaturas.find((x) => x.oferta === o.id && x.alumno === S.yo);
  return `<li><a class="offer" href="#/oferta/${o.id}">
    <div><h2>${esc(o.titulo)}</h2><p>${esc(e.nombre)} · ${esc(o.zona)} · ${esc(o.modalidad)}</p>
    <div class="tags">${etiquetaConvenio(e)}${k ? `<span class="tag">Candidatura enviada</span>` : ""}</div></div>
    <div class="nums"><strong>${euros(o.pago)}</strong><span>${o.horas} h/semana</span></div></a></li>`;
}

const vistas = {
  ofertas() {
    const op = (xs, v, t) => `<option value="">${t}</option>` + xs.map((x) => `<option ${x === v ? "selected" : ""}>${x}</option>`).join("");
    return `<section class="hero"><h1>Encuentra prácticas, estén o no en la bolsa de tu universidad</h1>
      <p>Si la empresa todavía no tiene convenio, lo preparáis aquí paso a paso.</p></section>
      <div class="filters">
        <label class="field grow">Buscar<input id="q" type="search" value="${esc(filtros.texto)}" placeholder="Python, robótica, empresa…"></label>
        <label class="field">Área<select data-filtro="area">${op(AREAS, filtros.area, "Todas")}</select></label>
        <label class="field">Modalidad<select data-filtro="modalidad">${op(MODALIDADES, filtros.modalidad, "Todas")}</select></label>
        <label class="check"><input type="checkbox" data-filtro="rapido" ${filtros.rapido ? "checked" : ""}> Solo empresas que ya colaboran</label>
      </div>
      <div id="res">${resultados()}</div>
      <aside class="invite"><div><h2>¿Has encontrado una empresa por tu cuenta?</h2><p>Invítala con un enlace para que se registre y podáis preparar el convenio.</p></div><a class="btn" href="#/invitar">Invitar a una empresa</a></aside>`;
  },

  oferta(id) {
    const o = oferta(id);
    if (!o) return noEncontrado();
    const e = empresa(o.empresa), k = S.candidaturas.find((x) => x.oferta === id && x.alumno === S.yo);
    let accion;
    if (S.role !== "alumno") accion = `<p>Cambia a la vista de alumno para enviar una candidatura.</p>`;
    else if (k) accion = `<h2>Ya has enviado tu candidatura</h2><p>La enviaste el ${fecha(k.fecha)}.</p><a class="btn" href="#/candidaturas">Ver mis candidaturas</a>`;
    else if (!yo().cv) accion = `<h2>Te falta el currículum</h2><p>Añádelo a tu perfil para poder enviar la candidatura.</p><a class="btn" href="#/perfil">Completar mi perfil</a>`;
    else accion = `<h2>Enviar candidatura</h2><form data-form="aplicar" data-id="${id}">
      ${area("¿Por qué te interesa?", "mensaje", "", 'required maxlength="600"')}
      <p class="hint">Se enviará con tu perfil y <b>${esc(yo().cv)}</b>.</p><button class="btn">Enviar candidatura</button></form>`;
    return `<a class="back" href="#/">← Ofertas</a><div class="two"><article>
      <h1>${esc(o.titulo)}</h1><p class="lead">${esc(e.nombre)} · ${esc(o.zona)}</p>
      <dl class="facts"><div><dt>Bolsa de ayuda</dt><dd>${euros(o.pago)}</dd></div><div><dt>Dedicación</dt><dd>${o.horas} h/semana</dd></div><div><dt>Modalidad</dt><dd>${esc(o.modalidad)}</dd></div><div><dt>Inicio</dt><dd>${fecha(o.inicio)}</dd></div></dl>
      <h2>Qué harás</h2><p class="pre">${esc(o.descripcion)}</p><h2>Qué piden</h2><p class="pre">${esc(o.requisitos)}</p>
      <h2>Convenio</h2><p>${etiquetaConvenio(e)}</p><p>${e.colabora ? "La empresa ya ha tramitado convenios con la universidad. Solo hay que preparar el tuyo." : "Sería su primer convenio. Si te aceptan, la web os pedirá los datos que faltan a cada uno."}</p>
    </article><aside class="panel">${accion}</aside></div>`;
  },

  candidaturas() {
    const ks = S.candidaturas.filter((k) => k.alumno === S.yo);
    return `<h1>Mis candidaturas</h1>${ks.length ? `<ul class="cards">${ks.map((k) => {
      const o = oferta(k.oferta);
      return `<li class="panel"><div class="row"><div><h2><a href="#/oferta/${o.id}">${esc(o.titulo)}</a></h2><p>${esc(empresa(o.empresa).nombre)} · enviada el ${fecha(k.fecha)}</p></div>${etiquetaEstado(k)}</div>
        ${k.convenio ? `${recorrido(k)}<a class="btn" href="#/convenio/${k.id}">Abrir convenio</a>` : ""}</li>`;
    }).join("")}</ul>` : vacio("Aún no has enviado ninguna", "Cuando apliques a una oferta, podrás seguirla desde aquí.", `<a class="btn" href="#/">Ver ofertas</a>`)}`;
  },

  perfil() {
    const a = yo();
    return `<h1>Mi perfil</h1><p class="lead">Las empresas ven estos datos cuando envías una candidatura. El DNI solo aparece en el convenio.</p>
    <form class="panel grid" data-form="perfil">
      ${campo("Nombre y apellidos", "nombre", a.nombre, "required")}${campo("Correo", "email", a.email, 'type="email" required')}
      ${campo("Grado", "grado", a.grado, "required")}${campo("Créditos superados", "creditos", a.creditos, 'type="number" min="0" max="400" required')}
      ${campo("DNI o NIE", "dni", a.dni)}${lista("Zona preferida", "zona", ZONAS, a.zona)}
      ${campo("Disponibilidad", "disponibilidad", a.disponibilidad)}
      <label class="field">Currículum en PDF<small>${a.cv ? `Actual: ${esc(a.cv)}` : "Todavía no has añadido ninguno"}</small><input type="file" name="cv" accept="application/pdf,.pdf"></label>
      ${area("Sobre mí", "sobre", a.sobre, 'maxlength="800"')}
      <p class="hint wide">En este prototipo solo se guarda el nombre del archivo, no el PDF.</p>
      <div class="wide"><button class="btn">Guardar perfil</button></div></form>`;
  },

  invitar() {
    return `<h1>Invita a una empresa</h1><p class="lead">Escribe su nombre y te damos un enlace y un mensaje para enviarle.</p>
      <form class="panel" data-form="invitar">${campo("Nombre de la empresa", "nombre", "", "required")}<button class="btn">Crear invitación</button></form><div id="inv"></div>`;
  },

  /* ---------- Vistas: empresa ---------- */
  empresa() {
    const e = empresa(S.empresaActual), os = S.ofertas.filter((o) => o.empresa === e.id);
    const ks = S.candidaturas.filter((k) => oferta(k.oferta).empresa === e.id);
    const falta = !(e.nif && e.direccion && e.representante && e.cargo && e.tutor);
    return `<div class="row"><h1>${esc(e.nombre)}</h1><label class="field">Empresa de la demo<select id="emp">${S.empresas.map((x) => {
        const n = S.candidaturas.filter((k) => k.estado === "enviada" && oferta(k.oferta).empresa === x.id).length;
        return `<option value="${x.id}" ${x.id === e.id ? "selected" : ""}>${esc(x.nombre)}${n ? ` (${plural(n, "pendiente", "pendientes")})` : ""}</option>`;
      }).join("")}</select></label></div>
      ${falta ? `<div class="notice"><p><b>Faltan datos para poder hacer convenios.</b> Solo hay que rellenarlos una vez.</p><a class="btn alt" href="#/datos">Completar datos</a></div>` : ""}
      <h2>Candidaturas</h2>${ks.length ? `<ul class="cards">${ks.map((k) => {
        const a = alumno(k.alumno);
        return `<li class="panel"><div class="row"><div><h3>${esc(a.nombre)}</h3><p>${esc(a.grado)} · ${esc(a.creditos)} créditos</p><p>Para: ${esc(oferta(k.oferta).titulo)}</p></div>${etiquetaEstado(k)}</div>
          <blockquote class="pre">${esc(k.mensaje)}</blockquote><p class="pre">${esc(a.sobre)}</p><p class="hint">${esc(a.disponibilidad)} · ${esc(a.cv)} · ${esc(a.email)}</p>
          ${k.estado === "enviada" ? `<div class="actions"><button class="btn" data-act="aceptar" data-id="${k.id}">Aceptar y preparar convenio</button><button class="btn alt" data-act="rechazar" data-id="${k.id}">Descartar</button></div>` : ""}
          ${k.convenio ? `${recorrido(k)}<a class="btn" href="#/convenio/${k.id}">Abrir convenio</a>` : ""}</li>`;
      }).join("")}</ul>` : vacio("Todavía no hay candidaturas", "Aparecerán aquí cuando un alumno se apunte a una de tus ofertas.")}
      <div class="row"><h2>Ofertas publicadas</h2><a class="btn" href="#/publicar">Publicar oferta</a></div>
      ${os.length ? `<ul class="offers">${os.map(filaOferta).join("")}</ul>` : vacio("No tienes ofertas publicadas", "Publica la primera para empezar a recibir candidaturas.")}`;
  },

  publicar() {
    const e = empresa(S.empresaActual);
    return `<a class="back" href="#/">← Panel de empresa</a><h1>Publicar una oferta</h1><form class="panel grid" data-form="publicar">
      ${campo("Título", "titulo", "", 'required maxlength="90"')}${lista("Área", "area", AREAS, e.sector)}${lista("Zona", "zona", ZONAS, e.zona)}${lista("Modalidad", "modalidad", MODALIDADES)}
      ${campo("Horas por semana", "horas", 20, 'type="number" min="1" max="40" required')}${campo("Bolsa de ayuda (€/h)", "pago", "", 'type="number" min="0" step="0.1" required')}${campo("Fecha de inicio", "inicio", "", `type="date" min="${hoy()}" required`)}
      ${area("Qué hará el alumno", "descripcion", "", "required")}${area("Requisitos", "requisitos", "", "required")}<div class="wide"><button class="btn">Publicar oferta</button></div></form>`;
  },

  datos() { return formEmpresa(empresa(S.empresaActual), "Datos de la empresa", "Se usan para rellenar todos vuestros convenios.", "datos", "Guardar datos"); },
  registro(nombre = "") {
    return formEmpresa({ nombre }, "Registrar una empresa", "Con esto basta para publicar. Los datos marcados como «para el convenio» se pueden completar después.", "registro", "Registrar empresa");
  },

  /* ---------- Vistas: universidad ---------- */
  universidad() {
    const ks = S.candidaturas.filter((k) => k.convenio), n = ks.filter((k) => fase(k) === 3).length;
    return `<h1>Convenios</h1><p class="lead">${n ? plural(n, "convenio pendiente", "convenios pendientes") + " de revisión." : "No hay nada pendiente de revisión."}</p>
      ${ks.length ? `<ul class="cards">${[...ks].sort((a, b) => (fase(b) === 3) - (fase(a) === 3)).map((k) => {
        const e = empresa(oferta(k.oferta).empresa);
        return `<li class="panel"><div class="row"><div><h2>${esc(alumno(k.alumno).nombre)} en ${esc(e.nombre)}</h2><p>${textoFase(k)}</p></div>${etiquetaConvenio(e)}</div><a class="btn ${fase(k) === 3 ? "" : "alt"}" href="#/convenio/${k.id}">${fase(k) === 3 ? "Revisar" : "Ver convenio"}</a></li>`;
      }).join("")}</ul>` : vacio("Aún no hay convenios", "Aparecerán cuando una empresa acepte a un alumno.")}`;
  },

  convenio(id) {
    const k = candidatura(id);
    if (!k || !k.convenio) return noEncontrado();
    const c = k.convenio, o = oferta(k.oferta), a = alumno(k.alumno), e = empresa(o.empresa), f = fase(k), r = S.role;
    const hueco = (v) => v ? esc(v) : `<mark>por completar</mark>`;
    let accion = `<h2>${textoFase(k)}</h2>`;
    if (f === 4) accion += `<p>Ya puedes imprimirlo o guardarlo como PDF.</p>`;
    else if (f === 0) accion += r === "empresa" ? `<p>Revisa los puntos pendientes de la lista.</p><a class="btn alt" href="#/datos">Datos de la empresa</a>`
      : r === "alumno" ? `<p>Comprueba que tu perfil está completo. La empresa rellena el resto.</p><a class="btn alt" href="#/perfil">Mi perfil</a>` : `<p>Falta información del alumno o de la empresa.</p>`;
    else if ((f === 1 && r === "alumno") || (f === 2 && r === "empresa")) accion += `<p>Lee el borrador. Si todo es correcto, da tu conformidad.</p><button class="btn" data-act="conforme" data-id="${id}">Doy mi conformidad</button>`;
    else if (f === 3 && r === "universidad") accion += `<button class="btn" data-act="aprobar" data-id="${id}">Aprobar convenio</button>
      <form data-form="devolver" data-id="${id}">${area("O devuélvelo con cambios", "nota", "", 'required maxlength="500"')}<button class="btn alt">Devolver</button></form>`;
    else accion += `<p>Está en manos de ${["", "el alumno", "la empresa", "la universidad"][f]}. Puedes cambiar de vista arriba para continuar la demo.</p>`;

    return `<div class="noprint"><a class="back" href="#/${r === "alumno" ? "candidaturas" : ""}">← Volver</a><h1>Convenio de ${esc(a.nombre)}</h1>${recorrido(k)}
      ${c.nota ? `<div class="notice"><p><b>La universidad pide cambios:</b> ${esc(c.nota)}</p></div>` : ""}</div>
      <div class="two"><div>
        ${r === "empresa" && f < 4 ? `<form class="panel grid noprint" data-form="convenio" data-id="${id}"><h2 class="wide">Condiciones</h2>
          ${campo("Inicio", "inicio", c.inicio, 'type="date" required')}${campo("Fin", "fin", c.fin, 'type="date" required')}${campo("Horas al día", "horasDia", c.horasDia, `type="number" min="1" max="${REGLAS.horasDiaMaximas}" step="0.5" required`)}
          ${area("Proyecto formativo", "tareas", c.tareas, "required")}<p class="hint wide">Si guardas cambios, el alumno tendrá que dar su conformidad de nuevo.</p><div class="wide"><button class="btn alt">Guardar condiciones</button></div></form>` : ""}
        <article class="doc"><p class="draft">${f === 4 ? "Aprobado en la demo. Sin validez legal" : "Borrador de ejemplo. No es el modelo oficial de la universidad"}</p>
          <h2>Convenio de cooperación educativa</h2>
          <h3>Partes</h3>
          <p><b>Universidad:</b> centro docente del estudiante.</p>
          <p><b>Empresa:</b> ${hueco(e.nombre)}, NIF ${hueco(e.nif)}, con domicilio en ${hueco(e.direccion)}, representada por ${hueco(e.representante)} (${hueco(e.cargo)}).</p>
          <p><b>Estudiante:</b> ${hueco(a.nombre)}, DNI ${hueco(a.dni)}, de ${hueco(a.grado)}.</p>
          <h3>Duración y horario</h3><p>Del ${c.inicio ? fecha(c.inicio) : hueco("")} al ${c.fin ? fecha(c.fin) : hueco("")}, ${esc(c.horasDia)} horas al día de lunes a viernes. Total estimado, sin descontar festivos: ${horasTotales(c)} horas.</p>
          <h3>Proyecto formativo</h3><p class="pre">${hueco(c.tareas)}</p>
          <h3>Bolsa de ayuda al estudio</h3><p>${euros(o.pago)}.</p>
          <h3>Tutoría</h3><p>Por parte de la empresa: ${hueco(e.tutor)}. Por parte de la universidad: a designar por el centro.</p>
          <h3>Conformidad</h3><ul class="signs"><li>Estudiante<b>${c.alumno ? "Conforme" : "Pendiente"}</b></li><li>Empresa<b>${c.empresa ? "Conforme" : "Pendiente"}</b></li><li>Universidad<b>${c.universidad ? "Aprobado" : "Pendiente"}</b></li></ul>
        </article></div>
      <aside class="panel noprint">${accion}<h2>Comprobaciones</h2><ul class="checks">${comprobar(k).map((x) => `<li class="${x.ok ? "ok" : "bad"}"><b>${x.ok ? "✓" : "!"}</b><span>${esc(x.texto)}<i class="sr">${x.ok ? " (correcto)" : " (pendiente)"}</i></span></li>`).join("")}</ul>
        <p class="hint">Los límites son orientativos y dependen de cada escuela.</p><button class="btn alt" data-act="imprimir">Imprimir o guardar PDF</button></aside></div>`;
  }
};

function formEmpresa(e, titulo, texto, form, boton) {
  const p = "Para el convenio";
  return `<h1>${titulo}</h1><p class="lead">${texto}</p><form class="panel grid" data-form="${form}">
    ${campo("Nombre de la empresa", "nombre", e.nombre, "required")}${campo("Correo de contacto", "email", e.email, 'type="email" required')}
    ${lista("Sector", "sector", AREAS, e.sector)}${lista("Zona", "zona", ZONAS, e.zona)}
    ${campo("NIF", "nif", e.nif, "", p)}${campo("Dirección", "direccion", e.direccion, "", p)}
    ${campo("Representante legal", "representante", e.representante, "", p)}${campo("Cargo", "cargo", e.cargo, "", p)}${campo("Tutor de prácticas", "tutor", e.tutor, "", p)}
    <div class="wide"><button class="btn">${boton}</button></div></form>`;
}
function etiquetaEstado(k) {
  if (k.convenio && k.convenio.universidad) return `<span class="tag ok">Convenio aprobado</span>`;
  return { enviada: `<span class="tag">En revisión</span>`, aceptada: `<span class="tag ok">Aceptada</span>`, rechazada: `<span class="tag no">No seleccionada</span>` }[k.estado];
}
const noEncontrado = () => vacio("No encontramos esta página", "Puede que se haya restablecido la demo.", `<a class="btn" href="#/">Ir al inicio</a>`);

/* ---------- Rutas ---------- */
const MENU = {
  alumno: [["", "Ofertas"], ["candidaturas", "Candidaturas"], ["perfil", "Mi perfil"], ["invitar", "Invitar empresa"]],
  empresa: [["", "Panel"], ["publicar", "Publicar"], ["datos", "Datos"], ["registro", "Nueva empresa"]],
  universidad: [["", "Convenios"]]
};
const COMUNES = ["oferta", "convenio"];

function pintar(mover) {
  let [ruta = "", param] = location.hash.replace(/^#\/?/, "").split("/");
  try { param = param && decodeURIComponent(param); } catch { param = ""; }
  if (ruta === "registro" && S.role !== "empresa") { S.role = "empresa"; guardar(); } // enlace de invitación
  const permitida = COMUNES.includes(ruta) || MENU[S.role].some(([r]) => r === ruta);
  const inicio = { alumno: "ofertas", empresa: "empresa", universidad: "universidad" }[S.role];
  const vista = !ruta ? inicio : permitida ? ruta : null;
  $("#role").value = S.role;
  $("#nav").innerHTML = MENU[S.role].map(([r, t]) => `<a href="#/${r}" ${r === ruta ? 'aria-current="page"' : ""}>${t}</a>`).join("");
  $("#main").innerHTML = vista ? vistas[vista](param) : noEncontrado();
  if (mover) { scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }
}
function ir(ruta) { if (location.hash === "#/" + ruta) pintar(true); else location.hash = "#/" + ruta; }
addEventListener("hashchange", () => pintar(true));

/* ---------- Acciones ---------- */
$("#role").addEventListener("change", (ev) => {
  S.role = ev.target.value; guardar();
  // Conserva el convenio abierto al cambiar de papel.
  if (location.hash.startsWith("#/convenio/")) pintar(true); else ir("");
});

document.addEventListener("input", (ev) => {
  if (ev.target.id === "q") { filtros.texto = ev.target.value; $("#res").innerHTML = resultados(); }
});
document.addEventListener("change", (ev) => {
  const t = ev.target;
  if (t.dataset.filtro) { filtros[t.dataset.filtro] = t.type === "checkbox" ? t.checked : t.value; $("#res").innerHTML = resultados(); }
  if (t.id === "emp") { S.empresaActual = t.value; guardar(); pintar(); }
});

const acciones = {
  zona(b) { filtros.zona = b.dataset.v; $("#res").innerHTML = resultados(); [...document.querySelectorAll(".zones button")].find((x) => x.dataset.v === filtros.zona).focus(); },
  limpiar() { Object.assign(filtros, { texto: "", zona: "", area: "", modalidad: "", rapido: false }); pintar(); },
  aceptar(b) {
    const k = candidatura(b.dataset.id), o = oferta(k.oferta);
    k.estado = "aceptada";
    k.convenio = { inicio: o.inicio, fin: "", horasDia: Math.min(8, Math.max(1, Math.round(o.horas / 5 * 2) / 2)), tareas: o.descripcion, alumno: false, empresa: false, universidad: false, nota: "" };
    guardar(); aviso("Candidatura aceptada. Ahora completa las condiciones."); ir("convenio/" + k.id);
  },
  rechazar(b) { candidatura(b.dataset.id).estado = "rechazada"; guardar(); pintar(); aviso("Candidatura descartada."); },
  conforme(b) {
    const k = candidatura(b.dataset.id);
    k.convenio[S.role] = true;
    if (S.role === "empresa") k.convenio.nota = "";
    guardar(); pintar(true); aviso("Conformidad registrada.");
  },
  aprobar(b) {
    const k = candidatura(b.dataset.id);
    k.convenio.universidad = true; empresa(oferta(k.oferta).empresa).colabora = true;
    guardar(); pintar(true); aviso("Convenio aprobado.");
  },
  imprimir() { print(); },
  async copiar() {
    const t = $("#msg");
    try { await navigator.clipboard.writeText(t.value); aviso("Mensaje copiado."); }
    catch { t.select(); aviso("Mensaje seleccionado. Pulsa Ctrl+C para copiarlo."); }
  },
  reset() {
    if (!confirm("Se borrarán los cambios que has hecho en la demo. ¿Continuar?")) return;
    S = copiaInicial(); guardar(); ir(""); aviso("Demo restablecida.");
  }
};
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-act]");
  if (b) acciones[b.dataset.act](b);
});

const formularios = {
  aplicar(d, f) {
    S.candidaturas.push({ id: nuevoId("k"), oferta: f.dataset.id, alumno: S.yo, mensaje: d.mensaje, estado: "enviada", fecha: hoy(), convenio: null });
    guardar(); ir("candidaturas"); aviso("Candidatura enviada.");
  },
  perfil(d) {
    const cv = d.cv && d.cv.name ? d.cv.name : yo().cv;
    if (!/\.pdf$/i.test(cv || ".pdf")) return aviso("El currículum tiene que ser un PDF.");
    Object.assign(yo(), d, { cv, creditos: Number(d.creditos) });
    invalidar((k) => k.alumno === S.yo);
    guardar(); pintar(); aviso("Perfil guardado.");
  },
  invitar(d) {
    const url = location.href.split("#")[0] + "#/registro/" + encodeURIComponent(d.nombre);
    $("#inv").innerHTML = `<div class="panel"><label class="field">Mensaje para ${esc(d.nombre)}<textarea id="msg" rows="8" readonly>${esc(`Hola:\n\nSoy ${yo().nombre}, estudiante de ${yo().grado}. Me gustaría hacer prácticas en ${d.nombre}.\n\nEn este enlace podéis registraros y preparar el convenio con mi universidad:\n${url}\n\nGracias.`)}</textarea></label>
      <div class="actions"><button class="btn" data-act="copiar">Copiar mensaje</button><a class="btn alt" href="${esc(url)}">Ver lo que verá la empresa</a></div><p class="hint">El enlace funcionará para otras personas cuando la web esté publicada.</p></div>`;
  },
  registro(d) {
    const e = { id: nuevoId("e"), ...d, colabora: false };
    S.empresas.push(e); S.empresaActual = e.id; S.role = "empresa";
    guardar(); ir("publicar"); aviso("Empresa registrada. Ya puedes publicar una oferta.");
  },
  datos(d) {
    Object.assign(empresa(S.empresaActual), d);
    invalidar((k) => oferta(k.oferta).empresa === S.empresaActual);
    guardar(); pintar(); aviso("Datos guardados.");
  },
  publicar(d) {
    S.ofertas.unshift({ id: nuevoId("o"), empresa: S.empresaActual, ...d, horas: Number(d.horas), pago: Number(d.pago) });
    guardar(); ir(""); aviso("Oferta publicada.");
  },
  convenio(d, f) {
    if (d.fin <= d.inicio) return aviso("La fecha de fin tiene que ser posterior a la de inicio.");
    Object.assign(candidatura(f.dataset.id).convenio, d, { horasDia: Number(d.horasDia), alumno: false, empresa: false });
    guardar(); pintar(); aviso("Condiciones guardadas.");
  },
  devolver(d, f) {
    Object.assign(candidatura(f.dataset.id).convenio, { nota: d.nota, alumno: false, empresa: false });
    guardar(); pintar(true); aviso("Convenio devuelto con cambios.");
  }
};
document.addEventListener("submit", (ev) => {
  const f = ev.target.closest("[data-form]");
  if (!f) return;
  ev.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  for (const c in d) if (typeof d[c] === "string") d[c] = d[c].trim();
  const malo = [...f.elements].find((x) => x.required && !x.value.trim());
  if (malo) { malo.focus(); return aviso("Completa los campos obligatorios."); }
  formularios[f.dataset.form](d, f);
});

pintar();
