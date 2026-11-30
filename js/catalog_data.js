(function (global) {
  'use strict';

  var CE = global.CE = global.CE || {};

  CE.Categories = [
    {
      id: 'herreria',
      label: 'Herrería & Portones',
      shortLabel: 'Herrería',
      badge: 'HIERRO & ESTRUCTURA',
      description: 'Portones automatizables, rejas macizas, pérgolas y escaleras a medida.'
    },
    {
      id: 'aberturas',
      label: 'Aberturas & Vidriería',
      shortLabel: 'Aberturas',
      badge: 'ALUMINIO & DVH',
      description: 'Carpintería Módena, vidrio templado 10mm, puertas balcón y cerramientos.'
    },
    {
      id: 'clima',
      label: 'Climatización & Electricidad',
      shortLabel: 'Clima & Elec.',
      badge: 'MATRICULADO',
      description: 'Instalación Split Inverter, tableros normalizados, bocas y mantenimiento.'
    },
    {
      id: 'obra',
      label: 'Pintura & Obra Seca',
      shortLabel: 'Obra Seca',
      badge: 'TERMINACIONES',
      description: 'Tabiques acústicos Durlock, cielorrasos, pintura látex e impermeabilización.'
    }
  ];

  CE.CurrencyConfig = {
    ARS: {
      code: 'ARS',
      label: 'Peso Argentino (ARS)',
      factor: 1,
      depositLabel: 'Seña',
      roundStep: 100
    },
    CLP: {
      code: 'CLP',
      label: 'Peso Chileno (CLP)',
      factor: 1.05,
      depositLabel: 'Abono',
      roundStep: 100
    },
    USD: {
      code: 'USD',
      label: 'Dólar Estadounidense (USD)',
      factor: 0.001,
      depositLabel: 'Seña',
      roundStep: 1
    }
  };

  CE.Tiers = [
    { id: 'estandar', label: 'Estándar', multiplier: 1.0, note: 'Especificación de obra profesional' },
    { id: 'reforzado', label: 'Reforzado', multiplier: 1.22, note: 'Mayor espesor + herrajes pesados' },
    { id: 'premium', label: 'Premium', multiplier: 1.45, note: 'Acabado arquitectónico + garantía extendida' }
  ];

  CE.Urgencies = [
    { id: 'normal', label: 'Normal', multiplier: 1.0, leadFactor: 1.0 },
    { id: 'express', label: 'Express +15%', multiplier: 1.15, leadFactor: 0.55 }
  ];

  CE.Catalog = [
    // 1. Herrería & Portones
    {
      id: 'her-porton',
      category: 'herreria',
      title: 'Portón Corredizo Automatizable',
      description: 'Bastidor tubular 60x40 reforzado, guía inferior perfil U, rodamientos blindados y base para motor.',
      unitLabel: 'm²',
      basePrice: 145000,
      costRatio: 0.54,
      defaultW: 300,
      defaultH: 210,
      leadDays: 12
    },
    {
      id: 'her-reja',
      category: 'herreria',
      title: 'Reja Seguridad Hierro Macizo',
      description: 'Barras redondas o cuadradas 12mm con planchuela perforada y doble mano de convertidor anticorrosivo.',
      unitLabel: 'm²',
      basePrice: 78000,
      costRatio: 0.50,
      defaultW: 150,
      defaultH: 120,
      leadDays: 7
    },
    {
      id: 'her-pergola',
      category: 'herreria',
      title: 'Pérgola Hierro + Policarbonato',
      description: 'Estructura en caño estructural 100x50, correas galvanizadas y cubierta policarbonato alveolar UV.',
      unitLabel: 'm²',
      basePrice: 98000,
      costRatio: 0.55,
      defaultW: 400,
      defaultH: 300,
      leadDays: 10
    },
    {
      id: 'her-escalera',
      category: 'herreria',
      title: 'Escalera Metálica Estructura',
      description: 'Zanca lateral en perfil UPN, peldaños antideslizantes o preparación para madera y baranda soldada.',
      unitLabel: 'ml',
      basePrice: 165000,
      costRatio: 0.52,
      defaultW: 320,
      defaultH: 90,
      leadDays: 14
    },

    // 2. Aberturas & Vidriería
    {
      id: 'abe-modena',
      category: 'aberturas',
      title: 'Ventana Módena DVH',
      description: 'Carpintería línea Módena hermética con doble vidriado hermético 4+9+4, burletes EPDM y felpa.',
      unitLabel: 'm²',
      basePrice: 132000,
      costRatio: 0.56,
      defaultW: 150,
      defaultH: 110,
      leadDays: 10
    },
    {
      id: 'abe-mampara',
      category: 'aberturas',
      title: 'Mampara Vidrio Templado 10mm',
      description: 'Cristal templado de seguridad 10mm con perfil U anodizado o herrajes acero inoxidable 304.',
      unitLabel: 'm²',
      basePrice: 118000,
      costRatio: 0.52,
      defaultW: 120,
      defaultH: 195,
      leadDays: 8
    },
    {
      id: 'abe-puerta-balcon',
      category: 'aberturas',
      title: 'Puerta Balcón Aluminio Negro',
      description: 'Corrediza de piso a techo anodizado negro mate con umbral reforzado, rodamientos tándem y cierre multipunto.',
      unitLabel: 'm²',
      basePrice: 158000,
      costRatio: 0.55,
      defaultW: 200,
      defaultH: 210,
      leadDays: 12
    },
    {
      id: 'abe-cerramiento',
      category: 'aberturas',
      title: 'Cerramiento Galería Cristal',
      description: 'Paños fijos + hojas corredizas de alta prestación con sellado perimetral climático e hidráulico.',
      unitLabel: 'm²',
      basePrice: 142000,
      costRatio: 0.54,
      defaultW: 450,
      defaultH: 240,
      leadDays: 15
    },

    // 3. Climatización & Electricidad
    {
      id: 'cli-split',
      category: 'clima',
      title: 'Instalación Split Inverter',
      description: 'Colocación hasta 3m cañería cobre, ménsulas, vacío con bomba, prueba de estanqueidad y desagüe.',
      unitLabel: 'unid',
      basePrice: 115000,
      costRatio: 0.45,
      defaultW: 100,
      defaultH: 100,
      leadDays: 2
    },
    {
      id: 'cli-tablero',
      category: 'clima',
      title: 'Tablero Eléctrico Seccional + Disyuntor',
      description: 'Gabinete DIN normalizado, interruptor diferencial, térmicas por circuito, peines y rotulado técnico.',
      unitLabel: 'unid',
      basePrice: 148000,
      costRatio: 0.50,
      defaultW: 100,
      defaultH: 100,
      leadDays: 3
    },
    {
      id: 'cli-bocas',
      category: 'clima',
      title: 'Tendido Obra Nueva por Boca',
      description: 'Canalización, cableado normalizado IRAM 2.5mm/1.5mm, puesta a tierra y armado de módulos.',
      unitLabel: 'unid',
      basePrice: 36000,
      costRatio: 0.48,
      defaultW: 100,
      defaultH: 100,
      leadDays: 5
    },
    {
      id: 'cli-mant',
      category: 'clima',
      title: 'Mantenimiento Integral Aire',
      description: 'Limpieza profunda de turbina y serpentina con hidrolavado controlado, control de presiones y amperaje.',
      unitLabel: 'unid',
      basePrice: 54000,
      costRatio: 0.38,
      defaultW: 100,
      defaultH: 100,
      leadDays: 1
    },

    // 4. Pintura & Obra Seca
    {
      id: 'obr-durlock',
      category: 'obra',
      title: 'Durlock Tabique Acústico por m²',
      description: 'Estructura galvanizada 70mm cada 40cm, lana mineral acústica, placa 12.5mm doble faz y masillado.',
      unitLabel: 'm²',
      basePrice: 46000,
      costRatio: 0.52,
      defaultW: 400,
      defaultH: 260,
      leadDays: 4
    },
    {
      id: 'obr-cielorraso',
      category: 'obra',
      title: 'Cielorraso PVC / Placa',
      description: 'Armado de velas y soleras niveladas por láser, emplacado completo, buña perimetral y junta tomada.',
      unitLabel: 'm²',
      basePrice: 42000,
      costRatio: 0.51,
      defaultW: 350,
      defaultH: 300,
      leadDays: 4
    },
    {
      id: 'obr-pintura',
      category: 'obra',
      title: 'Pintura Látex Interior/Exterior',
      description: 'Lijado, enduido puntual, fijador sellador y dos manos de látex lavable primera marca.',
      unitLabel: 'm²',
      basePrice: 18500,
      costRatio: 0.46,
      defaultW: 500,
      defaultH: 260,
      leadDays: 3
    },
    {
      id: 'obr-membrana',
      category: 'obra',
      title: 'Impermeabilización Techo Membrana',
      description: 'Hidrolavado de sustrato, imprimación asfáltica o poliuretánica y colocación de membrana 4mm aluminio.',
      unitLabel: 'm²',
      basePrice: 29000,
      costRatio: 0.53,
      defaultW: 600,
      defaultH: 400,
      leadDays: 3
    }
  ];

  CE.getCategoryMeta = function (catId) {
    for (var i = 0; i < CE.Categories.length; i++) {
      if (CE.Categories[i].id === catId) {
        return CE.Categories[i];
      }
    }
    return { id: 'custom', label: 'Personalizado', shortLabel: 'Otro', badge: 'A MEDIDA', description: '' };
  };
})(window);
