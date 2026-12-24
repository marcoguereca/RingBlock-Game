// Datos cortos de minisumo que salen al cumplir el reto del día. Solo lo que dicen claramente
// reglamentos o fuentes publicadas; hablan de competencias reales, no de las reglas de este juego.
//   W = https://en.wikipedia.org/wiki/Robot-sumo
//   R = https://robotroom.com/SumoRules.html
//   F = https://fsi.co.jp/sumo-e/out/outc0000.html (torneo de Japón, clase de 3 kg)
//   Y = https://www-users.cs.york.ac.uk/~mjf/micro_mouse/Docs/Mini_Sumo_Rules.pdf

export const FACTS: readonly { es: string; en: string }[] = [
  { es: 'Un robot de minisumo pesa como máximo 500 gramos.', en: 'A mini-sumo robot weighs 500 grams at most.' }, // W, R
  { es: 'Un minisumo debe caber en un cuadro de 10 × 10 centímetros.', en: 'A mini-sumo robot must fit in a 10 × 10 centimeter square.' }, // W, R
  { es: 'En minisumo no hay límite de altura para el robot.', en: 'Mini-sumo robots have no height limit.' }, // W, R
  { es: 'El ring se llama dohyo, igual que en el sumo japonés.', en: 'The ring is called a dohyo, just like in Japanese sumo.' }, // F, W
  { es: 'El ring de minisumo mide 77 centímetros de diámetro.', en: 'The mini-sumo ring is 77 centimeters across.' }, // W, R
  { es: 'El ring es negro con una orilla blanca.', en: 'The ring is black with a white border.' }, // W, F
  { es: 'En minisumo, la orilla blanca mide 2.5 centímetros de ancho.', en: 'In mini-sumo the white border is 2.5 centimeters wide.' }, // R
  { es: 'La orilla blanca ayuda a los sensores a notar que el robot está por salirse.', en: 'The white border helps sensors notice the robot is about to fall out.' }, // W
  { es: 'Las líneas cafés del centro marcan dónde empieza cada robot.', en: 'The brown lines in the middle show where each robot starts.' }, // R, W
  { es: 'Tras encenderlo, el robot debe esperar 5 segundos quieto antes de moverse.', en: 'After switching on, the robot must stay still for 5 seconds.' }, // R, F
  { es: 'En Japón el juez arranca la pelea gritando «¡Hakkeyoi nokotta!».', en: 'In Japan the judge starts the bout shouting “Hakkeyoi nokotta!”.' }, // F, W
  { es: 'El punto de una pelea de robots de sumo se llama «Yuko».', en: 'A point in a robot sumo match is called a “Yuko”.' }, // Y
  { es: 'Pierde el asalto el primer robot que toca fuera del ring.', en: 'The first robot to touch outside the ring loses the round.' }, // R
  { es: 'Volcarse dentro del ring no es perder.', en: 'Tipping over inside the ring does not count as losing.' }, // F
  { es: 'Si los dos robots salen al mismo tiempo, el asalto se repite.', en: 'If both robots go out at the same time, the round is replayed.' }, // R
  { es: 'Si se le cae una tuerca al robot dentro del ring, no pierde por eso.', en: 'If a nut drops off a robot inside the ring, it does not lose for that.' }, // R
  { es: 'Muchas competencias las gana quien se lleve primero dos asaltos.', en: 'In many competitions, the first to win two rounds wins the match.' }, // R, F
  { es: 'Está prohibido interferir los sensores del rival.', en: 'Jamming the other robot’s sensors is forbidden.' }, // F, R
  { es: 'Un robot de sumo no puede lanzar objetos, líquidos ni polvo.', en: 'A sumo robot may not throw objects, liquids or powder.' }, // F, R
  { es: 'Tampoco se vale dañar ni ensuciar la superficie del ring.', en: 'Damaging or dirtying the ring surface is not allowed either.' }, // F, R
  { es: 'No se permiten fuego ni humo en los robots.', en: 'No fire or smoke is allowed on the robots.' }, // R, F
  { es: 'Los robots autónomos pelean solos: nadie los maneja.', en: 'Autonomous robots fight on their own: nobody drives them.' }, // W, R
  { es: 'También existe el sumo por radiocontrol, manejado por una persona.', en: 'There is also radio-controlled sumo, driven by a person.' }, // W, F
  { es: 'Muchos robots encuentran al rival con sensores infrarrojos o de ultrasonido.', en: 'Many robots find their rival with infrared or ultrasonic sensors.' }, // W
  { es: 'El diseño más común lleva una cuña al frente para levantar al rival.', en: 'The most common design has a wedge up front to lift the rival.' }, // W
  { es: 'Cuando dos robots están bien hechos, las llantas pueden decidir la pelea.', en: 'When two robots are well built, the tires can decide the match.' }, // R
  { es: 'Existe el micro sumo: robots de hasta 100 gramos que caben en un cubo de 5 cm.', en: 'Micro sumo: robots up to 100 grams that fit in a 5 cm cube.' }, // W
  { es: 'En el nano sumo, el robot cabe en un cubo de 2.5 centímetros.', en: 'In nano sumo, the robot fits in a 2.5 centimeter cube.' }, // W
  { es: 'En la clase grande de Japón, cada robot pesa hasta 3 kilos.', en: 'In Japan’s big class, each robot weighs up to 3 kilograms.' }, // F, W
  { es: 'Hay una clase hecha solo con piezas de LEGO.', en: 'There is a class for robots made only of LEGO pieces.' }, // W
  { es: 'El primer torneo de robots de sumo se hizo en Japón en 1989, como prueba.', en: 'The first robot sumo tournament was a 1989 trial run in Japan.' }, // W
  { es: 'El primer torneo oficial de sumo de robots en Japón fue en 1990.', en: 'Japan’s first official robot sumo tournament was held in 1990.' }, // W
];

/** El dato de ese día: recorre la lista en orden, uno por día. */
export function factFor(day: string, lang: 'es' | 'en'): string {
  const [y, m, d] = day.split('-').map(Number);
  return FACTS[(Date.UTC(y, m - 1, d) / 86_400_000) % FACTS.length][lang];
}
