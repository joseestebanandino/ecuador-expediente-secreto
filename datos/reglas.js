// Reglas centrales: TODOS los costes de tiempo y puntos viven aquí. Los casos no definen horas.
export const NOMBRES = {
  juego: 'Ecuador: Expediente Secreto',
  // Organizaciones ficticias (ver NOMBRES.md)
  agencia: 'ANIE', agenciaLarga: 'Agencia Nacional de Investigación Especial',
  red: 'La Vitrina Negra',
};
export const REGLAS = {
  horas: { visitar: 1, preguntar: 1, cultura: 0, buscar: 1, verificar: 1, errorOrden: 4, ayudaDirecta: 2, cerco: 1 },
  viaje: { corta: 2, media: 4, larga: 7, vuelo: 3, lancha: 3 },
  nombreViaje: { corta: 'bus', media: 'bus', larga: 'bus, ruta larga', vuelo: 'avión', lancha: 'lancha' },
  descanso: { desde: 23, hasta: 7 },
  margenPlazo: 1.3,           // plazo = recorrido de referencia × margen
  rasgosMinimos: 3,           // testimonios sobre la persona necesarios para pedir una orden
  puntos: { base: 1000, porHora: 10, errorOrden: 150, ayudaDirecta: 100, destinoErrado: 40, minimo: 100 },
  rangos: [[0, 'Aspirante'], [900, 'Agente de campo'], [2500, 'Agente titular'], [4500, 'Inspector'], [6500, 'Inspector jefe'], [8200, 'Leyenda de la agencia']],
  rangosF: { Inspector: 'Inspectora', 'Inspector jefe': 'Inspectora jefa' },
};
