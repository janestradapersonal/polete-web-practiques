// Datos de ejemplo. Todas las empresas y personas son ficticias.

const ZONAS = ["Barcelona", "Terrassa", "Sabadell", "Manresa", "Castelldefels", "Vilanova i la Geltrú"];
const AREAS = ["Informática", "Datos", "Industrial", "Electrónica", "Aeroespacial", "Arquitectura", "Audiovisuales"];
const MODALIDADES = ["Presencial", "Híbrido", "Remoto"];

// Límites orientativos: hay que confirmarlos con la normativa de cada escuela.
const REGLAS = { creditosMinimos: 120, horasMaximas: 900, horasDiaMaximas: 8 };

const DATOS_INICIALES = {
  role: "alumno",
  yo: "a1",
  empresaActual: "e2",
  alumnos: [
    { id: "a1", nombre: "Àlex Soler", dni: "00000000T", email: "alex@example.com", grado: "Ingeniería en Tecnologías Industriales", creditos: 186, zona: "Terrassa", disponibilidad: "Mañanas, desde febrero", sobre: "Me interesa la automatización. He programado un brazo robótico para una asignatura de proyectos.", cv: "cv_alex_soler.pdf" },
    { id: "a2", nombre: "Marta Vidal", dni: "00000001R", email: "marta@example.com", grado: "Ingeniería Informática", creditos: 204, zona: "Barcelona", disponibilidad: "Tardes", sobre: "Desarrollo web y bases de datos. Colaboro en la web de una asociación de estudiantes.", cv: "cv_marta_vidal.pdf" }
  ],
  empresas: [
    { id: "e1", nombre: "Brisa Software", nif: "B00000001", sector: "Informática", zona: "Barcelona", direccion: "Calle de Ejemplo 12, Barcelona", representante: "Nora Puig", cargo: "Directora", tutor: "Pau Ferrer", email: "practicas@brisa.example", colabora: true },
    { id: "e2", nombre: "Telar Robótica", nif: "B00000002", sector: "Industrial", zona: "Terrassa", direccion: "Calle de Muestra 8, Terrassa", representante: "Júlia Camps", cargo: "Gerente", tutor: "Marc Roca", email: "hola@telar.example", colabora: false },
    { id: "e3", nombre: "Órbita Baja", nif: "B00000003", sector: "Aeroespacial", zona: "Castelldefels", direccion: "Avenida Ficticia 3, Castelldefels", representante: "Iris Molina", cargo: "Responsable de personas", tutor: "Joan Serra", email: "talento@orbita.example", colabora: true },
    { id: "e4", nombre: "Estudi Volta", nif: "", sector: "Arquitectura", zona: "Sabadell", direccion: "", representante: "", cargo: "", tutor: "Clara Mas", email: "estudi@volta.example", colabora: false },
    { id: "e5", nombre: "Circuito Norte", nif: "B00000005", sector: "Electrónica", zona: "Vilanova i la Geltrú", direccion: "Polígono de Ejemplo 21, Vilanova", representante: "Oriol Bosch", cargo: "Gerente", tutor: "Laia Prat", email: "equipo@circuito.example", colabora: true },
    { id: "e6", nombre: "Mina Datos", nif: "B00000006", sector: "Datos", zona: "Manresa", direccion: "Plaza de Muestra 5, Manresa", representante: "Biel Costa", cargo: "Director", tutor: "Ona Riera", email: "hola@mina.example", colabora: false }
  ],
  ofertas: [
    { id: "o1", empresa: "e2", titulo: "Prácticas en automatización y robótica", area: "Industrial", zona: "Terrassa", modalidad: "Presencial", horas: 20, pago: 9.5, inicio: "2027-02-01", descripcion: "Ayudarás a programar y probar células robotizadas para pequeños fabricantes. Trabajarás en el taller junto a dos ingenieros.", requisitos: "Nociones de PLC o Python. Ganas de trabajar en taller." },
    { id: "o2", empresa: "e1", titulo: "Desarrollo web full stack", area: "Informática", zona: "Barcelona", modalidad: "Híbrido", horas: 25, pago: 10, inicio: "2027-02-08", descripcion: "Entrarás en el equipo que mantiene un programa de reservas. Empezarás corrigiendo errores y acabarás publicando una función propia.", requisitos: "JavaScript y Git. Se valora haber usado una base de datos." },
    { id: "o3", empresa: "e3", titulo: "Análisis térmico de nanosatélites", area: "Aeroespacial", zona: "Castelldefels", modalidad: "Presencial", horas: 20, pago: 9, inicio: "2027-03-01", descripcion: "Prepararás modelos térmicos y compararás los resultados con los ensayos en cámara de vacío.", requisitos: "Transferencia de calor aprobada. Python o MATLAB." },
    { id: "o4", empresa: "e4", titulo: "Rehabilitación de viviendas", area: "Arquitectura", zona: "Sabadell", modalidad: "Presencial", horas: 20, pago: 8.5, inicio: "2027-02-15", descripcion: "Harás levantamientos de planos, visitas de obra y documentación para proyectos de rehabilitación.", requisitos: "AutoCAD o Revit." },
    { id: "o5", empresa: "e5", titulo: "Diseño y prueba de placas electrónicas", area: "Electrónica", zona: "Vilanova i la Geltrú", modalidad: "Presencial", horas: 25, pago: 9, inicio: "2027-02-01", descripcion: "Diseñarás placas sencillas, montarás prototipos y medirás su comportamiento en el laboratorio.", requisitos: "KiCad o Altium. Soldadura básica." },
    { id: "o6", empresa: "e6", titulo: "Análisis de datos de consumo de agua", area: "Datos", zona: "Manresa", modalidad: "Remoto", horas: 15, pago: 9, inicio: "2027-02-22", descripcion: "Limpiarás series de contadores, detectarás fugas y prepararás informes para ayuntamientos.", requisitos: "Python con pandas y estadística básica." },
    { id: "o7", empresa: "e1", titulo: "Pruebas de aplicaciones móviles", area: "Informática", zona: "Barcelona", modalidad: "Remoto", horas: 20, pago: 9, inicio: "2027-03-01", descripcion: "Escribirás pruebas automáticas y ayudarás a decidir cuándo una versión está lista para publicarse.", requisitos: "Programación básica. No hace falta experiencia en pruebas." }
  ],
  candidaturas: [
    { id: "k1", oferta: "o1", alumno: "a1", mensaje: "Me gustaría aplicar lo que aprendí con el brazo robótico.", estado: "aceptada", fecha: "2026-12-10",
      convenio: { inicio: "2027-02-01", fin: "2027-06-30", horasDia: 4, tareas: "Programación y prueba de células robotizadas, documentación de resultados y apoyo en la puesta en marcha.", alumno: false, empresa: false, universidad: false, nota: "" } },
    { id: "k2", oferta: "o3", alumno: "a1", mensaje: "Tengo aprobada Transferencia de calor y me interesa mucho el espacio.", estado: "enviada", fecha: "2026-12-18", convenio: null },
    { id: "k3", oferta: "o1", alumno: "a2", mensaje: "Vengo de informática y quiero acercarme a la robótica.", estado: "enviada", fecha: "2026-12-20", convenio: null }
  ]
};
