export type Momento = 'desayuno' | 'comida' | 'cena' | 'snack';
export type Etiqueta = 'alta-proteina' | 'rapido' | 'para-llevar' | 'sin-cocinar';

export interface Receta {
  id: string;
  nombre: string;
  momentos: Momento[];
  etiquetas: Etiqueta[];
  tiempoMin: number;
  porciones: number;
  porcionG: number;
  ingredientes: string[];
  pasos: string[];
  macros: { calorias: number; proteinaG: number; carbohidratosG: number; grasasG: number; fibraG: number };
}

export const ETIQUETAS: { valor: Etiqueta; texto: string }[] = [
  { valor: 'alta-proteina', texto: 'Alta proteína' },
  { valor: 'rapido', texto: 'Rápido' },
  { valor: 'para-llevar', texto: 'Para llevar' },
  { valor: 'sin-cocinar', texto: 'Sin cocinar' }
];

export const RECETAS: Receta[] = [
  {
    id: 'avena-chocolate-platano',
    nombre: 'Avena trasnochada de chocolate y plátano',
    momentos: ['desayuno', 'snack'],
    etiquetas: ['sin-cocinar', 'para-llevar'],
    tiempoMin: 5,
    porciones: 1,
    porcionG: 450,
    ingredientes: [
      '60 g de avena (½ taza)',
      '150 ml de leche',
      '100 g de yogur griego',
      '1 cucharada de chía',
      '½ plátano en rodajas',
      '15 g de chocolate semiamargo picado',
      'Canela al gusto'
    ],
    pasos: [
      'Mezcla avena, leche, yogur, chía y canela en un frasco.',
      'Tapa y deja en el refri toda la noche.',
      'Al servir, pon el plátano y el chocolate encima.'
    ],
    macros: { calorias: 560, proteinaG: 27, carbohidratosG: 76, grasasG: 17, fibraG: 11 }
  },
  {
    id: 'avena-fresa-nuez',
    nombre: 'Avena trasnochada de fresa y nuez',
    momentos: ['desayuno', 'snack'],
    etiquetas: ['sin-cocinar', 'para-llevar'],
    tiempoMin: 5,
    porciones: 1,
    porcionG: 430,
    ingredientes: [
      '60 g de avena (½ taza)',
      '150 ml de leche',
      '100 g de yogur griego',
      '1 cucharada de chía',
      '100 g de fresas picadas',
      '10 g de nuez picada',
      '1 cucharadita de miel'
    ],
    pasos: [
      'Mezcla avena, leche, yogur, chía y miel en un frasco.',
      'Tapa y deja en el refri toda la noche.',
      'Al servir, pon las fresas y la nuez encima.'
    ],
    macros: { calorias: 500, proteinaG: 26, carbohidratosG: 62, grasasG: 16, fibraG: 10 }
  },
  {
    id: 'avena-mango-chocolate',
    nombre: 'Avena trasnochada de mango y chocolate',
    momentos: ['desayuno', 'snack'],
    etiquetas: ['sin-cocinar', 'para-llevar'],
    tiempoMin: 5,
    porciones: 1,
    porcionG: 450,
    ingredientes: [
      '60 g de avena (½ taza)',
      '150 ml de leche',
      '100 g de yogur griego',
      '1 cucharada de chía',
      '100 g de mango en cubitos',
      '15 g de chocolate amargo picado',
      '1 cucharada de coco rallado'
    ],
    pasos: [
      'Mezcla avena, leche, yogur, chía y coco en un frasco.',
      'Tapa y deja en el refri toda la noche.',
      'Al servir, pon el mango y el chocolate encima.'
    ],
    macros: { calorias: 540, proteinaG: 26, carbohidratosG: 70, grasasG: 18, fibraG: 11 }
  },
  {
    id: 'huevos-revueltos-frijoles-aguacate',
    nombre: 'Huevos revueltos con frijoles y aguacate',
    momentos: ['desayuno', 'cena'],
    etiquetas: ['alta-proteina', 'rapido'],
    tiempoMin: 12,
    porciones: 1,
    porcionG: 520,
    ingredientes: [
      '3 huevos',
      '1 taza de frijoles de la olla (180 g)',
      '½ aguacate',
      '2 tortillas de maíz',
      '30 g de queso fresco',
      'Salsa al gusto'
    ],
    pasos: [
      'Revuelve los huevos en sartén a fuego medio hasta que cuajen bien.',
      'Calienta los frijoles y las tortillas.',
      'Sirve con el aguacate, el queso desmoronado y salsa.'
    ],
    macros: { calorias: 770, proteinaG: 40, carbohidratosG: 77, grasasG: 34, fibraG: 14 }
  },
  {
    id: 'huevos-a-la-mexicana',
    nombre: 'Huevos a la mexicana',
    momentos: ['desayuno', 'cena'],
    etiquetas: ['rapido'],
    tiempoMin: 12,
    porciones: 1,
    porcionG: 480,
    ingredientes: [
      '3 huevos',
      '1 jitomate picado',
      '¼ de cebolla picada',
      '1 chile serrano picado',
      '½ taza de frijoles de la olla',
      '3 tortillas de maíz'
    ],
    pasos: [
      'Sofríe cebolla, chile y jitomate 3 minutos.',
      'Agrega los huevos batidos y revuelve hasta que cuajen.',
      'Sirve con los frijoles y las tortillas calientes.'
    ],
    macros: { calorias: 560, proteinaG: 31, carbohidratosG: 72, grasasG: 16, fibraG: 11 }
  },
  {
    id: 'omelette-champinones-queso',
    nombre: 'Omelette de champiñones y queso',
    momentos: ['desayuno', 'cena'],
    etiquetas: ['rapido'],
    tiempoMin: 12,
    porciones: 1,
    porcionG: 420,
    ingredientes: [
      '3 huevos',
      '100 g de champiñones rebanados',
      '40 g de queso panela',
      '½ aguacate',
      '2 tortillas de maíz',
      'Salsa al gusto'
    ],
    pasos: [
      'Saltea los champiñones hasta que suelten el agua.',
      'Vierte los huevos batidos, tapa y cocina a fuego bajo hasta que cuaje por completo.',
      'Pon el queso, dobla a la mitad y sirve con aguacate y tortillas.'
    ],
    macros: { calorias: 585, proteinaG: 33, carbohidratosG: 39, grasasG: 33, fibraG: 8 }
  },
  {
    id: 'huevos-cocidos-aguacate-frijoles',
    nombre: 'Huevos cocidos con aguacate y frijoles',
    momentos: ['desayuno', 'cena'],
    etiquetas: ['para-llevar'],
    tiempoMin: 15,
    porciones: 1,
    porcionG: 460,
    ingredientes: [
      '3 huevos cocidos',
      '½ aguacate',
      '½ taza de frijoles de la olla',
      '2 tortillas de maíz',
      'Sal, limón y salsa al gusto'
    ],
    pasos: [
      'Cuece los huevos 10 minutos en agua hirviendo y pélalos.',
      'Calienta frijoles y tortillas.',
      'Sirve con el aguacate en rebanadas, sal y limón.'
    ],
    macros: { calorias: 580, proteinaG: 28, carbohidratosG: 54, grasasG: 28, fibraG: 12 }
  },
  {
    id: 'machaca-con-huevo',
    nombre: 'Machaca con huevo',
    momentos: ['desayuno', 'comida'],
    etiquetas: ['alta-proteina', 'rapido'],
    tiempoMin: 12,
    porciones: 1,
    porcionG: 470,
    ingredientes: [
      '60 g de machaca',
      '2 huevos',
      '1 jitomate picado',
      '¼ de cebolla picada',
      '1 chile serrano picado',
      '½ taza de frijoles de la olla',
      '3 tortillas de maíz'
    ],
    pasos: [
      'Sofríe cebolla, chile y jitomate 3 minutos.',
      'Agrega la machaca y revuelve 2 minutos.',
      'Echa los huevos batidos y cocina hasta que cuajen.',
      'Sirve con frijoles y tortillas.'
    ],
    macros: { calorias: 645, proteinaG: 57, carbohidratosG: 72, grasasG: 14, fibraG: 11 }
  },
  {
    id: 'huevos-rancheros-frijoles',
    nombre: 'Huevos rancheros con frijoles',
    momentos: ['desayuno'],
    etiquetas: ['alta-proteina'],
    tiempoMin: 18,
    porciones: 1,
    porcionG: 550,
    ingredientes: [
      '2 huevos',
      '2 tortillas de maíz',
      '1 taza de salsa ranchera (jitomate, cebolla y chile)',
      '1 taza de frijoles de la olla',
      '20 g de queso fresco',
      '¼ de aguacate'
    ],
    pasos: [
      'Calienta la salsa ranchera hasta que hierva.',
      'Pasa las tortillas por la salsa y ponlas en el plato.',
      'Cocina los huevos en sartén tapado hasta que la yema cuaje por completo.',
      'Pon los huevos sobre las tortillas, baña con más salsa y sirve con frijoles, queso y aguacate.'
    ],
    macros: { calorias: 660, proteinaG: 32, carbohidratosG: 79, grasasG: 24, fibraG: 14 }
  },
  {
    id: 'tinga-de-pollo',
    nombre: 'Tinga de pollo',
    momentos: ['comida', 'cena'],
    etiquetas: ['alta-proteina', 'para-llevar'],
    tiempoMin: 40,
    porciones: 4,
    porcionG: 430,
    ingredientes: [
      '1 kg de muslo de pollo sin piel',
      '3 jitomates',
      '1 cebolla en medias lunas',
      '2 chiles chipotle en adobo',
      '3 tortillas de maíz por porción',
      '¼ de aguacate por porción',
      '1 cucharada de crema por porción',
      'Lechuga rallada'
    ],
    pasos: [
      'Cuece el pollo en agua con sal 25 minutos y deshébralo.',
      'Licúa jitomate con chipotle y un poco del caldo.',
      'Sofríe la cebolla, agrega la salsa y cocina 5 minutos.',
      'Mezcla el pollo deshebrado y cocina 5 minutos más.',
      'Sirve en tacos con lechuga, crema y aguacate.'
    ],
    macros: { calorias: 620, proteinaG: 52, carbohidratosG: 47, grasasG: 24, fibraG: 8 }
  },
  {
    id: 'pollo-salsa-verde',
    nombre: 'Pollo en salsa verde con frijoles',
    momentos: ['comida', 'cena'],
    etiquetas: ['alta-proteina'],
    tiempoMin: 40,
    porciones: 4,
    porcionG: 560,
    ingredientes: [
      '8 piezas de pierna y muslo sin piel',
      '500 g de tomatillo',
      '½ cebolla',
      '2 chiles serranos',
      '1 manojo de cilantro',
      '½ taza de frijoles de la olla por porción',
      '3 tortillas de maíz por porción'
    ],
    pasos: [
      'Cuece el pollo en agua con sal 25 minutos.',
      'Hierve tomatillo, cebolla y chile; licúa con cilantro y un poco de caldo.',
      'Hierve la salsa 5 minutos, mete el pollo y cocina 10 minutos más.',
      'Sirve con frijoles y tortillas.'
    ],
    macros: { calorias: 670, proteinaG: 59, carbohidratosG: 70, grasasG: 17, fibraG: 12 }
  },
  {
    id: 'pollo-adobado-papas',
    nombre: 'Pollo adobado con papas',
    momentos: ['comida', 'cena'],
    etiquetas: ['alta-proteina'],
    tiempoMin: 45,
    porciones: 4,
    porcionG: 580,
    ingredientes: [
      '8 piezas de pierna y muslo sin piel',
      '200 g de papa por porción, en cubos',
      '3 chiles guajillo remojados',
      '2 dientes de ajo',
      '1 cucharadita de orégano',
      '2 cucharadas de vinagre',
      '2 tortillas de maíz por porción'
    ],
    pasos: [
      'Licúa guajillo, ajo, orégano, vinagre y sal con un poco de agua.',
      'Marina el pollo en el adobo 20 minutos.',
      'Hornea o cocina en sartén tapado con las papas 30 minutos, volteando a la mitad.',
      'Sirve con tortillas y ensalada.'
    ],
    macros: { calorias: 680, proteinaG: 55, carbohidratosG: 69, grasasG: 21, fibraG: 8 }
  },
  {
    id: 'caldo-de-pollo',
    nombre: 'Caldo de pollo con verduras',
    momentos: ['comida', 'cena'],
    etiquetas: ['alta-proteina'],
    tiempoMin: 45,
    porciones: 4,
    porcionG: 700,
    ingredientes: [
      '8 piezas de pierna y muslo sin piel',
      '2 papas en cubos',
      '2 zanahorias en rodajas',
      '2 calabazas en cubos',
      '1 chayote en cubos',
      '½ cebolla y cilantro',
      '2 tortillas de maíz por porción',
      '¼ de aguacate por porción'
    ],
    pasos: [
      'Cuece el pollo en agua con sal y cebolla 25 minutos.',
      'Agrega papa, zanahoria y chayote; cocina 10 minutos.',
      'Agrega la calabaza y el cilantro; cocina 5 minutos más.',
      'Sirve con tortillas, aguacate, limón y chile.'
    ],
    macros: { calorias: 650, proteinaG: 48, carbohidratosG: 70, grasasG: 20, fibraG: 10 }
  },
  {
    id: 'tacos-de-pollo-aguacate',
    nombre: 'Tacos de pollo con aguacate',
    momentos: ['comida', 'cena'],
    etiquetas: ['alta-proteina', 'rapido'],
    tiempoMin: 15,
    porciones: 1,
    porcionG: 450,
    ingredientes: [
      '180 g de muslo de pollo cocido y deshebrado',
      '4 tortillas de maíz',
      '½ aguacate',
      '20 g de queso fresco',
      'Cebolla y cilantro picados',
      'Salsa y limón al gusto'
    ],
    pasos: [
      'Calienta el pollo deshebrado en sartén con un poco de su caldo.',
      'Calienta las tortillas y arma los tacos.',
      'Pon aguacate, queso, cebolla, cilantro y salsa.'
    ],
    macros: { calorias: 750, proteinaG: 56, carbohidratosG: 62, grasasG: 31, fibraG: 11 }
  },
  {
    id: 'pollo-a-la-mexicana',
    nombre: 'Pollo a la mexicana',
    momentos: ['comida', 'cena'],
    etiquetas: ['alta-proteina'],
    tiempoMin: 35,
    porciones: 4,
    porcionG: 560,
    ingredientes: [
      '8 piezas de pierna y muslo sin piel',
      '3 jitomates picados',
      '1 cebolla en medias lunas',
      '2 chiles serranos picados',
      '½ taza de frijoles de la olla por porción',
      '3 tortillas de maíz por porción'
    ],
    pasos: [
      'Sella el pollo en sartén grande 5 minutos por lado.',
      'Agrega cebolla, chile y jitomate.',
      'Tapa y cocina a fuego bajo 20 minutos.',
      'Sirve con frijoles y tortillas.'
    ],
    macros: { calorias: 670, proteinaG: 58, carbohidratosG: 68, grasasG: 17, fibraG: 12 }
  },
  {
    id: 'papas-adobadas-huevo-aguacate',
    nombre: 'Papas adobadas con huevo cocido y aguacate',
    momentos: ['comida', 'cena'],
    etiquetas: ['para-llevar'],
    tiempoMin: 30,
    porciones: 1,
    porcionG: 520,
    ingredientes: [
      '300 g de papa en cubos',
      '2 cucharaditas de aceite',
      '1 cucharada de chile en polvo',
      '1 cucharadita de ajo en polvo',
      '1 cucharadita de paprika',
      '2 huevos cocidos',
      '½ aguacate'
    ],
    pasos: [
      'Mezcla las papas con aceite, chile, ajo, paprika y sal.',
      'Hornea o mete a la freidora de aire a 200 °C por 25 minutos, volteando a la mitad.',
      'Sirve con los huevos cocidos en cuartos y el aguacate.'
    ],
    macros: { calorias: 570, proteinaG: 19, carbohidratosG: 58, grasasG: 31, fibraG: 11 }
  },
  {
    id: 'papas-sazonadas-pollo',
    nombre: 'Papas sazonadas con pollo deshebrado',
    momentos: ['comida', 'cena'],
    etiquetas: ['alta-proteina'],
    tiempoMin: 30,
    porciones: 1,
    porcionG: 520,
    ingredientes: [
      '250 g de papa en cubos',
      '1 cucharadita de aceite',
      '1 cucharada de sazonador para papas o chile en polvo',
      '150 g de muslo de pollo cocido y deshebrado',
      '30 g de queso fresco',
      '¼ de aguacate',
      'Salsa al gusto'
    ],
    pasos: [
      'Mezcla las papas con aceite, sazonador y sal.',
      'Hornea o mete a la freidora de aire a 200 °C por 25 minutos.',
      'Calienta el pollo y ponlo encima de las papas.',
      'Termina con queso, aguacate y salsa.'
    ],
    macros: { calorias: 640, proteinaG: 48, carbohidratosG: 47, grasasG: 29, fibraG: 8 }
  },
  {
    id: 'papas-adobadas-frijoles-queso',
    nombre: 'Papas adobadas con frijoles y queso',
    momentos: ['comida', 'cena'],
    etiquetas: [],
    tiempoMin: 30,
    porciones: 1,
    porcionG: 600,
    ingredientes: [
      '300 g de papa en cubos',
      '1 cucharadita de aceite',
      '1 cucharada de chile en polvo',
      '1 cucharadita de ajo en polvo',
      '1 taza de frijoles de la olla',
      '40 g de queso fresco',
      '½ aguacate',
      'Salsa al gusto'
    ],
    pasos: [
      'Mezcla las papas con aceite, chile, ajo y sal.',
      'Hornea o mete a la freidora de aire a 200 °C por 25 minutos, volteando a la mitad.',
      'Sirve con los frijoles calientes encima, queso, aguacate y salsa.'
    ],
    macros: { calorias: 730, proteinaG: 28, carbohidratosG: 100, grasasG: 25, fibraG: 18 }
  },
  {
    id: 'enfrijoladas-huevo-cocido',
    nombre: 'Enfrijoladas con huevo cocido',
    momentos: ['desayuno', 'comida', 'cena'],
    etiquetas: ['rapido'],
    tiempoMin: 15,
    porciones: 1,
    porcionG: 500,
    ingredientes: [
      '3 tortillas de maíz',
      '1 taza de frijoles de la olla con caldo',
      '1 huevo cocido',
      '30 g de queso fresco',
      '1 cucharada de crema',
      '¼ de aguacate',
      'Cebolla picada'
    ],
    pasos: [
      'Licúa los frijoles con su caldo y caliéntalos hasta que hiervan.',
      'Pasa cada tortilla por los frijoles, rellena con queso y dobla.',
      'Baña con más frijoles y pon encima huevo cocido rallado, crema, cebolla y aguacate.'
    ],
    macros: { calorias: 665, proteinaG: 29, carbohidratosG: 86, grasasG: 23, fibraG: 15 }
  },
  {
    id: 'tacos-frijoles-queso-aguacate',
    nombre: 'Tacos de frijoles con queso y aguacate',
    momentos: ['comida', 'cena'],
    etiquetas: ['rapido', 'para-llevar'],
    tiempoMin: 12,
    porciones: 1,
    porcionG: 500,
    ingredientes: [
      '4 tortillas de maíz',
      '1 taza de frijoles refritos caseros',
      '60 g de queso panela en tiras',
      '½ aguacate',
      'Salsa al gusto'
    ],
    pasos: [
      'Calienta los frijoles refritos.',
      'Calienta las tortillas y unta frijoles en cada una.',
      'Pon queso panela, aguacate y salsa; dobla en taco.'
    ],
    macros: { calorias: 780, proteinaG: 32, carbohidratosG: 105, grasasG: 26, fibraG: 18 }
  },
  {
    id: 'chilaquiles-verdes-pollo-huevo',
    nombre: 'Chilaquiles verdes con pollo y huevo cocido',
    momentos: ['desayuno', 'comida'],
    etiquetas: ['alta-proteina'],
    tiempoMin: 25,
    porciones: 1,
    porcionG: 550,
    ingredientes: [
      '4 tortillas de maíz en triángulos, horneadas',
      '1 taza de salsa verde',
      '120 g de muslo de pollo cocido y deshebrado',
      '1 huevo cocido',
      '30 g de queso fresco',
      '1 cucharada de crema',
      '¼ de aguacate',
      'Cebolla picada'
    ],
    pasos: [
      'Hornea los triángulos de tortilla a 200 °C por 10 minutos.',
      'Hierve la salsa verde y mete los totopos 2 minutos.',
      'Sirve con pollo, huevo cocido en cuartos, queso, crema, cebolla y aguacate.'
    ],
    macros: { calorias: 760, proteinaG: 48, carbohidratosG: 68, grasasG: 33, fibraG: 12 }
  },
  {
    id: 'guacamole-huevo-tostadas',
    nombre: 'Guacamole con huevo cocido y tostadas de tortilla',
    momentos: ['cena', 'snack'],
    etiquetas: ['rapido'],
    tiempoMin: 15,
    porciones: 1,
    porcionG: 420,
    ingredientes: [
      '1 aguacate',
      '½ jitomate picado',
      '¼ de cebolla picada',
      '1 chile serrano picado',
      'Jugo de 1 limón',
      '2 huevos cocidos',
      '2 tortillas de maíz tostadas'
    ],
    pasos: [
      'Machaca el aguacate con limón y sal.',
      'Mezcla jitomate, cebolla y chile.',
      'Sirve sobre las tostadas con los huevos cocidos en cuartos.'
    ],
    macros: { calorias: 540, proteinaG: 17, carbohidratosG: 44, grasasG: 33, fibraG: 13 }
  }
];
