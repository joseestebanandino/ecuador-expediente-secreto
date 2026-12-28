// Reglas centrales: TODOS los costes de tiempo y puntos viven aquí. Los casos no definen horas.
export const NOMBRES = {
  juego: 'Ecuador: Expediente Secreto', version: '0.5.2',
  // Organizaciones ficticias (ver NOMBRES.md)
  agencia: 'ANIE', agenciaLarga: 'Agencia Nacional de Investigación Especial',
  red: 'La Vitrina Negra',
};
export const REGLAS = {
  horas: { visitar: 1, preguntar: 1, cultura: 0, buscar: 1, verificar: 1, errorOrden: 4, ayudaDirecta: 2, cerco: 1, fuga: 2 },
  // El transporte depende solo de la distancia en el mapa: [km máximos, tipo]
  viaje: { corta: 2, media: 4, larga: 6, vuelo: 5, lancha: 3 }, tramos: [[110, 'corta'], [260, 'media'], [430, 'larga']],
  nombreViaje: { corta: 'bus', media: 'bus', larga: 'bus', vuelo: 'avión', lancha: 'lancha' },
  probRastro: 0.6,            // probabilidad de ver una huella al acertar una parada
  opcionesViaje: 6,           // destinos ofrecidos en cada localidad
  descanso: { desde: 23, hasta: 7 },
  margenPlazo: 1.35,          // plazo = recorrido de referencia × margen
  rasgosMinimos: 3,           // testimonios sobre la persona necesarios para pedir una orden
  puntos: { base: 1000, porHora: 10, errorOrden: 150, ayudaDirecta: 100, destinoErrado: 40, fuga: 150, minimo: 100 },
  rangos: [[0, 'Aspirante'], [900, 'Agente de campo'], [2500, 'Agente titular'], [4500, 'Inspector'], [6500, 'Inspector jefe'], [8200, 'Leyenda de la agencia']],
  rangosF: { Inspector: 'Inspectora', 'Inspector jefe': 'Inspectora jefa' },
};
