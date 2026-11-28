/**
 * Catálogo de repuestos — mercado peruano.
 *
 * Valores de vida útil estimada por tipo de uso:
 *  - Uso particular: vehículo familiar o personal.
 *  - Uso de trabajo: taxi, colectivo, transporte, reparto (uso intensivo).
 *
 * El intervalo programado usa el límite INFERIOR de cada rango (criterio
 * preventivo: avisar antes, no después). Los kilometrajes son estimaciones
 * orientativas para programar inspecciones preventivas, no garantías ni
 * diagnóstico automático de averías.
 */

import { MaintenanceCategory } from '../types';

export interface PartDefinition {
  /** Coincidencia: texto normalizado del nombre comercial */
  match: string[];
  /** Nombre canónico mostrado en la app */
  label: string;
  category: MaintenanceCategory;
  /** Vida útil en km (uso particular — límite inferior del rango) */
  intervalKm: number;
  /** Vida útil en meses */
  intervalMonths: number;
  /** Vida útil en uso de trabajo (taxi, delivery, carga) */
  severeIntervalKm: number;
  severeIntervalMonths: number;
  /** Marcas populares en Perú */
  brands?: string[];
  notes?: string;
}

interface Row {
  m: string[];                 // matches (nombres comerciales Perú)
  l: string;                   // label
  c: MaintenanceCategory;      // categoría
  kp: number;                  // km uso particular (límite inferior)
  kt: number;                  // km uso de trabajo (límite inferior)
  mp?: number;                 // meses particular (si no se deriva de kp)
  mt?: number;                 // meses trabajo
  b?: string[];                // marcas
  n?: string;                  // nota
}

/** Deriva meses desde km: ~1,000 km/mes con tope de 10 años */
function monthsFrom(km: number): number {
  return Math.max(6, Math.min(120, Math.round(km / 1000)));
}

const ROWS: Row[] = [
  // ══════════════════ 1. SUSPENSIÓN Y DIRECCIÓN ══════════════════
  { m: ['rotula inferior', 'rotula superior', 'rotulas', 'rotula', 'ball joint'], l: 'Rótulas', c: 'suspension_direccion', kp: 60000, kt: 35000, b: ['Moog', 'TRW', 'Sankey', 'Febest', '555'], n: 'Rango: 60,000–100,000 km. Con juego o golpeteo, reemplazar de inmediato.' },
  { m: ['terminal', 'terminales', 'tie rod end', 'puntera'], l: 'Terminales de dirección', c: 'suspension_direccion', kp: 60000, kt: 35000, b: ['Moog', 'TRW', 'Sankey', '555'], n: 'Rango: 60,000–100,000 km. Volante con juego → revisar.' },
  { m: ['axial', 'axiales', 'axial de direccion'], l: 'Axiales de dirección', c: 'suspension_direccion', kp: 70000, kt: 40000, b: ['Moog', 'Sankey'] },
  { m: ['trapecio', 'trapecios', 'control arm', 'wishbone'], l: 'Trapecios', c: 'suspension_direccion', kp: 100000, kt: 60000, b: ['Moog', 'Sankey', 'TRW'] },
  { m: ['brazo de suspension', 'brazo inferior', 'brazo superior'], l: 'Brazos de suspensión', c: 'suspension_direccion', kp: 100000, kt: 60000 },
  { m: ['bieleta', 'bielas estabilizadoras', 'stabilizer link'], l: 'Bieletas', c: 'suspension_direccion', kp: 40000, kt: 25000 },
  { m: ['barra estabilizadora', 'stabilizer bar', 'barra antivuelco'], l: 'Barra estabilizadora', c: 'suspension_direccion', kp: 180000, kt: 120000 },
  { m: ['bocina de trapecio', 'bocina trapecio'], l: 'Bocinas de trapecio', c: 'suspension_direccion', kp: 60000, kt: 35000 },
  { m: ['bocina de barra', 'bocina barra estabilizadora'], l: 'Bocinas de barra estabilizadora', c: 'suspension_direccion', kp: 40000, kt: 25000 },
  { m: ['soporte de amortiguador', 'base de amortiguador', 'rodamiento de amortiguador', 'top mount'], l: 'Soporte / base de amortiguador', c: 'suspension_direccion', kp: 70000, kt: 45000 },
  { m: ['amortiguador', 'amortiguadores', 'shock', 'shocks'], l: 'Amortiguadores', c: 'amortiguadores', kp: 60000, kt: 40000, b: ['KYB', 'Monroe', 'Bilstein', 'Tokico'], n: 'Delanteros 60,000–100,000 · posteriores 70,000–110,000 km.' },
  { m: ['espiral', 'espirales', 'resorte', 'resortes', 'coil spring', 'muelles'], l: 'Espirales', c: 'suspension_direccion', kp: 150000, kt: 100000 },
  { m: ['cremallera de direccion', 'cremallera', 'caja de direccion'], l: 'Cremallera / caja de dirección', c: 'suspension_direccion', kp: 120000, kt: 80000 },
  { m: ['bomba hidraulica', 'bomba de direccion hidraulica', 'power steering pump'], l: 'Bomba hidráulica de dirección', c: 'hidraulico', kp: 120000, kt: 80000 },
  { m: ['deposito de direccion', 'deposito hidraulico'], l: 'Depósito de dirección hidráulica', c: 'hidraulico', kp: 150000, kt: 100000 },
  { m: ['manguera de direccion', 'manguera hidraulica', 'tubo hidraulico'], l: 'Mangueras de dirección', c: 'hidraulico', kp: 80000, kt: 50000 },
  { m: ['aceite hidraulico', 'liquido hidraulico', 'power steering fluid', 'aceite de direccion'], l: 'Aceite hidráulico', c: 'hidraulico', kp: 60000, kt: 40000, mp: 24, mt: 18 },
  { m: ['cruceta de direccion'], l: 'Cruceta de dirección', c: 'suspension_direccion', kp: 100000, kt: 70000 },
  { m: ['columna de direccion', 'columna'], l: 'Columna de dirección', c: 'suspension_direccion', kp: 200000, kt: 150000 },
  { m: ['munon', 'munones', 'muñon de direccion', 'king pin'], l: 'Muñones de dirección', c: 'suspension_direccion', kp: 200000, kt: 150000 },
  { m: ['rodamiento de rueda', 'ruleman', 'rulemanes', 'rodamientos', 'masa', 'masas', 'bearing', 'cojinete de rueda'], l: 'Rodamientos de rueda', c: 'suspension_direccion', kp: 80000, kt: 50000, b: ['Koyo', 'NSK', 'NTN'] },
  { m: ['bocamaza', 'boca maza'], l: 'Bocamaza', c: 'suspension_direccion', kp: 120000, kt: 80000 },
  { m: ['palier'], l: 'Palier', c: 'transmision', kp: 120000, kt: 80000 },
  { m: ['homocinetica', 'maleta', 'maletas', 'cv joint'], l: 'Homocinéticas', c: 'transmision', kp: 80000, kt: 50000 },
  { m: ['triceta'], l: 'Tricetas', c: 'transmision', kp: 80000, kt: 50000 },
  { m: ['guardapolvo de homocinetica', 'guardapolvo homocinetica', 'guardapolvo', 'fuelle de homocinetica'], l: 'Guardapolvo de homocinética', c: 'transmision', kp: 40000, kt: 25000, n: 'Guardapolvo roto destruye la homocinética: revisar en cada servicio.' },

  // ══════════════════ 2. SOPORTES Y BASES ══════════════════
  { m: ['soporte de motor', 'soporte del motor', 'soportes de motor'], l: 'Soportes de motor', c: 'soportes', kp: 80000, kt: 50000 },
  { m: ['soporte de caja', 'soporte de transmision'], l: 'Soportes de caja / transmisión', c: 'soportes', kp: 80000, kt: 50000 },
  { m: ['soporte de radiador'], l: 'Soporte de radiador', c: 'soportes', kp: 120000, kt: 80000 },
  { m: ['soporte de escape', 'soporte de mofle'], l: 'Soportes de escape', c: 'soportes', kp: 50000, kt: 30000 },
  { m: ['soporte de caja de direccion'], l: 'Soporte de caja de dirección', c: 'soportes', kp: 120000, kt: 80000 },
  { m: ['soporte de ventilador'], l: 'Soporte de ventilador', c: 'soportes', kp: 100000, kt: 70000 },
  { m: ['soporte de alternador'], l: 'Soporte de alternador', c: 'soportes', kp: 150000, kt: 100000 },
  { m: ['soporte de compresor'], l: 'Soporte de compresor', c: 'soportes', kp: 150000, kt: 100000 },
  { m: ['soporte de barra estabilizadora'], l: 'Soporte de barra estabilizadora', c: 'soportes', kp: 40000, kt: 25000 },
  { m: ['soporte de trapecio'], l: 'Soporte de trapecio', c: 'soportes', kp: 60000, kt: 35000 },

  // ══════════════════ 3. FRENOS ══════════════════
  { m: ['pastilla', 'pastillas', 'pad', 'pads', 'balata', 'pastillas de freno', 'pastilla freno', 'pastillas delanteras'], l: 'Pastillas de freno delanteras', c: 'pastillas_freno_del', kp: 30000, kt: 15000, b: ['Bosch', 'Akebono', 'TRW', 'Brembo', 'ATE'], n: 'Rango: 30,000–50,000 km. Revisar grosor mínimo y ruido.' },
  { m: ['pastilla trasera', 'pastillas traseras', 'pastillas posteriores', 'pastillas de freno traseras'], l: 'Pastillas de freno posteriores', c: 'pastillas_freno_tras', kp: 40000, kt: 20000, b: ['Bosch', 'Akebono', 'TRW'] },
  { m: ['disco', 'discos', 'disc rotor', 'rotor', 'discos delanteros', 'disco de freno'], l: 'Discos de freno delanteros', c: 'discos_freno_del', kp: 60000, kt: 35000, b: ['Brembo', 'Bendix', 'Bosch', 'ATE'] },
  { m: ['disco trasero', 'discos traseros', 'discos posteriores'], l: 'Discos de freno posteriores', c: 'discos_freno_tras', kp: 80000, kt: 45000, b: ['Brembo', 'Bendix', 'Bosch'] },
  { m: ['zapata', 'zapatas', 'brake shoe'], l: 'Zapatas de freno', c: 'zapatas_tambor', kp: 50000, kt: 25000, b: ['Bosch', 'TRW', 'Akebono'] },
  { m: ['tambor', 'tambores', 'campana', 'campanas'], l: 'Tambores de freno', c: 'zapatas_tambor', kp: 100000, kt: 60000 },
  { m: ['caliper', 'calipers', 'pinza de freno'], l: 'Calipers', c: 'liquido_frenos', kp: 150000, kt: 100000 },
  { m: ['reparacion de caliper', 'kit de caliper'], l: 'Reparación de caliper', c: 'liquido_frenos', kp: 50000, kt: 30000 },
  { m: ['bomba de freno', 'cilindro maestro', 'master cylinder', 'bomba freno'], l: 'Bomba de freno', c: 'liquido_frenos', kp: 120000, kt: 80000, b: ['Bosch', 'ATE'] },
  { m: ['bombin', 'bombines', 'bombin de freno'], l: 'Bombines de freno', c: 'liquido_frenos', kp: 80000, kt: 50000 },
  { m: ['servofreno', 'booster', 'freno hidrovac'], l: 'Servofreno', c: 'liquido_frenos', kp: 150000, kt: 100000 },
  { m: ['deposito de liquido de freno'], l: 'Depósito de líquido de freno', c: 'liquido_frenos', kp: 150000, kt: 100000 },
  { m: ['manguera de freno', 'flexible de freno', 'manguera flexible', 'brake hose'], l: 'Mangueras de freno', c: 'liquido_frenos', kp: 80000, kt: 50000 },
  { m: ['cable de freno de mano', 'cable de freno de estacionamiento', 'handbrake', 'cable de freno', 'cable freno'], l: 'Cable de freno de mano', c: 'frenos_estacionamiento', kp: 80000, kt: 50000 },
  { m: ['sensor abs', 'sensor de abs'], l: 'Sensores ABS', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['corona abs'], l: 'Corona ABS', c: 'electrico', kp: 120000, kt: 80000 },
  { m: ['valvula compensadora'], l: 'Válvula compensadora', c: 'liquido_frenos', kp: 150000, kt: 100000 },
  { m: ['grampas de pastillas', 'grapas de pastillas'], l: 'Grampas de pastillas', c: 'pastillas_freno_del', kp: 30000, kt: 20000 },
  { m: ['pernos de caliper', 'perno de caliper'], l: 'Pernos de caliper', c: 'liquido_frenos', kp: 100000, kt: 70000 },
  { m: ['liquido freno', 'liquido de frenos', 'dot 3', 'dot 4', 'brake fluid', 'liquido de freno'], l: 'Líquido de frenos', c: 'liquido_frenos', kp: 30000, kt: 25000, mp: 24, mt: 18, b: ['Bosch', 'Castrol', 'Valvoline', 'ATE'], n: 'DOT 3 o DOT 4 según el manual. Absorbe humedad: cambiar también por tiempo.' },

  // ══════════════════ 4. REFRIGERACIÓN ══════════════════
  { m: ['radiador', 'radiator', 'radiador de agua'], l: 'Radiador', c: 'refrigeracion', kp: 120000, kt: 80000 },
  { m: ['tapa de radiador'], l: 'Tapa de radiador', c: 'refrigeracion', kp: 40000, kt: 25000 },
  { m: ['manguera superior de radiador', 'manguera inferior de radiador', 'manguera radiador', 'manguera de radiador', 'manguera agua', 'hose'], l: 'Mangueras de radiador', c: 'refrigeracion', kp: 60000, kt: 40000 },
  { m: ['manguera de calefaccion'], l: 'Manguera de calefacción', c: 'refrigeracion', kp: 80000, kt: 50000 },
  { m: ['manguera de deposito'], l: 'Manguera de depósito', c: 'refrigeracion', kp: 60000, kt: 40000 },
  { m: ['deposito de refrigerante'], l: 'Depósito de refrigerante', c: 'refrigeracion', kp: 100000, kt: 70000 },
  { m: ['bomba de agua', 'bomba agua', 'water pump'], l: 'Bomba de agua', c: 'refrigeracion', kp: 60000, kt: 40000, b: ['GMB', 'Aisin', 'NPW'] },
  { m: ['termostato', 'thermostat', 'valvula termostatica'], l: 'Termostato', c: 'refrigeracion', kp: 60000, kt: 40000 },
  { m: ['carcasa de termostato', 'base de termostato'], l: 'Carcasa / base de termostato', c: 'refrigeracion', kp: 100000, kt: 70000 },
  { m: ['electroventilador', 'motor de electroventilador', 'ventilador', 'fan motor', 'turbo de agua'], l: 'Electroventilador', c: 'refrigeracion', kp: 100000, kt: 70000 },
  { m: ['aspa de ventilador', 'aspa ventilador'], l: 'Aspa de ventilador', c: 'refrigeracion', kp: 150000, kt: 100000 },
  { m: ['sensor de temperatura'], l: 'Sensor de temperatura', c: 'electrico', kp: 80000, kt: 50000 },
  { m: ['tapa de deposito'], l: 'Tapa de depósito', c: 'refrigeracion', kp: 60000, kt: 40000 },
  { m: ['refrigerante', 'anticongelante', 'coolant', 'antifreeze'], l: 'Refrigerante / anticongelante', c: 'refrigerante', kp: 40000, kt: 30000, mp: 24, mt: 18, b: ['Toyota', 'Honda', 'Prestone', 'Castrol', 'Peak'], n: 'Rango: 40,000–60,000 km. Usar especificación OEM y respetar el tiempo.' },

  // ══════════════════ 5. MOTOR ══════════════════
  { m: ['piston', 'pistones'], l: 'Pistones', c: 'motor_interno', kp: 180000, kt: 150000 },
  { m: ['anillos', 'juego de anillos'], l: 'Anillos', c: 'motor_interno', kp: 120000, kt: 100000 },
  { m: ['biela', 'bielas'], l: 'Bielas', c: 'motor_interno', kp: 200000, kt: 180000 },
  { m: ['ciguenal', 'cigüeñal'], l: 'Cigüeñal', c: 'motor_interno', kp: 250000, kt: 200000 },
  { m: ['arbol de levas'], l: 'Árbol de levas', c: 'motor_interno', kp: 200000, kt: 180000 },
  { m: ['culata'], l: 'Culata', c: 'motor_interno', kp: 200000, kt: 150000 },
  { m: ['valvula', 'valvulas'], l: 'Válvulas', c: 'motor_interno', kp: 150000, kt: 120000 },
  { m: ['guias de valvula', 'guia de valvula'], l: 'Guías de válvula', c: 'motor_interno', kp: 150000, kt: 120000 },
  { m: ['retenes de valvula', 'reten de valvula'], l: 'Retenes de válvula', c: 'motor_interno', kp: 100000, kt: 80000 },
  { m: ['metales de bancada'], l: 'Metales de bancada', c: 'motor_interno', kp: 150000, kt: 120000 },
  { m: ['metales de biela'], l: 'Metales de biela', c: 'motor_interno', kp: 150000, kt: 120000 },
  { m: ['empaque de culata', 'empaque culata', 'junta de culata'], l: 'Empaque de culata', c: 'motor_interno', kp: 120000, kt: 100000 },
  { m: ['empaque de tapa de valvula', 'empaque tapa valvula'], l: 'Empaque de tapa de válvula', c: 'motor_interno', kp: 60000, kt: 40000 },
  { m: ['empaque de carter', 'empaque carter', 'junta de carter'], l: 'Empaque de cárter', c: 'motor_interno', kp: 100000, kt: 70000 },
  { m: ['reten delantero de ciguenal', 'reten posterior de ciguenal', 'reten de ciguenal'], l: 'Retenes de cigüeñal', c: 'motor_interno', kp: 80000, kt: 50000 },
  { m: ['bomba de aceite'], l: 'Bomba de aceite', c: 'motor_interno', kp: 150000, kt: 120000 },
  { m: ['polea de ciguenal', 'polea del ciguenal'], l: 'Polea de cigüeñal', c: 'motor_interno', kp: 100000, kt: 70000 },
  { m: ['volante de motor', 'volante motor'], l: 'Volante de motor', c: 'motor_interno', kp: 180000, kt: 150000 },
  { m: ['faja de distribucion', 'correa de distribucion', 'correa distribucion', 'timing belt', 'correa tiempo'], l: 'Correa de distribución', c: 'correa_distribucion', kp: 60000, kt: 50000, b: ['Gates', 'Dayco', 'Contitech'], n: 'Rango: 60,000–100,000 km. Un reemplazo tardío destruye el motor.' },
  { m: ['cadena de distribucion', 'cadena de tiempo', 'timing chain'], l: 'Cadena de distribución', c: 'correa_distribucion', kp: 150000, kt: 120000 },
  { m: ['tensor de distribucion', 'tensor de correa', 'tensores', 'tensor', 'tensioner'], l: 'Tensores de distribución', c: 'correa_accesorios', kp: 60000, kt: 50000 },
  { m: ['faja auxiliar', 'correa accesorios', 'correa auxiliar', 'serpentine', 'correa alternador', 'correa de accesorios'], l: 'Correa de accesorios', c: 'correa_accesorios', kp: 40000, kt: 30000, b: ['Gates', 'Dayco', 'Contitech'] },
  { m: ['polea tensora', 'polea loca'], l: 'Poleas tensora / loca', c: 'correa_accesorios', kp: 60000, kt: 40000 },

  // ══════════════════ 6. EMBRAGUE Y TRANSMISIÓN ══════════════════
  { m: ['disco de clutch', 'disco de embrague', 'disco clutch', 'disco de embrague'], l: 'Disco de embrague', c: 'embrague', kp: 80000, kt: 40000, b: ['Exedy', 'Valeo', 'Sachs', 'LuK'] },
  { m: ['plato de embrague', 'prensa', 'prensa de clutch', 'prensa clutch'], l: 'Plato / prensa de embrague', c: 'embrague', kp: 100000, kt: 50000, b: ['Exedy', 'Valeo', 'Sachs'] },
  { m: ['collarin', 'collarín', 'release bearing'], l: 'Collarín', c: 'embrague', kp: 80000, kt: 40000 },
  { m: ['kit de clutch', 'kit clutch', 'kit de embrague', 'clutch'], l: 'Kit de embrague (clutch)', c: 'embrague', kp: 80000, kt: 40000, b: ['Exedy', 'Valeo', 'Sachs', 'LuK'], n: 'Rango: 80,000–150,000 km particular; en taxi/delivery baja a 40,000–90,000.' },
  { m: ['bomba de embrague', 'bomba embrague'], l: 'Bomba de embrague', c: 'embrague', kp: 100000, kt: 70000 },
  { m: ['bombin de embrague'], l: 'Bombín de embrague', c: 'embrague', kp: 100000, kt: 70000 },
  { m: ['horquilla de embrague'], l: 'Horquilla de embrague', c: 'embrague', kp: 150000, kt: 100000 },
  { m: ['cable de embrague', 'cable clutch'], l: 'Cable de embrague', c: 'embrague', kp: 60000, kt: 40000 },
  { m: ['caja de cambios', 'caja de velocidades'], l: 'Caja de cambios', c: 'transmision', kp: 200000, kt: 150000 },
  { m: ['reten de caja'], l: 'Retén de caja', c: 'transmision', kp: 80000, kt: 50000 },
  { m: ['selector de cambios'], l: 'Selector de cambios', c: 'transmision', kp: 150000, kt: 100000 },
  { m: ['varillaje de cambios'], l: 'Varillaje de cambios', c: 'transmision', kp: 120000, kt: 80000 },
  { m: ['diferencial'], l: 'Diferencial', c: 'transmision', kp: 200000, kt: 150000 },
  { m: ['rodamiento de caja'], l: 'Rodamiento de caja', c: 'transmision', kp: 150000, kt: 100000 },
  { m: ['sincronizador', 'sincronizadores'], l: 'Sincronizadores', c: 'transmision', kp: 120000, kt: 80000 },
  { m: ['engranajes de caja'], l: 'Engranajes de caja', c: 'transmision', kp: 200000, kt: 150000 },
  { m: ['aceite transmision', 'aceite de transmision', 'aceite de caja', 'atf', 'transmision'], l: 'Aceite de caja / transmisión', c: 'transmision', kp: 40000, kt: 30000, mp: 36, mt: 24, b: ['Mobil', 'Castrol', 'Toyota', 'Honda'] },

  // ══════════════════ 7. ELECTRICIDAD Y ARRANQUE ══════════════════
  { m: ['arrancador', 'motor de arranque', 'starter', 'auto arranque'], l: 'Arrancador', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['bendix'], l: 'Bendix', c: 'electrico', kp: 60000, kt: 40000 },
  { m: ['automatico de arrancador'], l: 'Automático de arrancador', c: 'electrico', kp: 80000, kt: 50000 },
  { m: ['carbones de arrancador', 'carbones'], l: 'Carbones de arrancador', c: 'electrico', kp: 50000, kt: 30000 },
  { m: ['inducido de arrancador'], l: 'Inducido de arrancador', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['solenoide'], l: 'Solenoide', c: 'electrico', kp: 80000, kt: 50000 },
  { m: ['alternador', 'alternator', 'dinamo'], l: 'Alternador', c: 'electrico', kp: 120000, kt: 80000, b: ['Denso', 'Bosch', 'Valeo'] },
  { m: ['regulador de voltaje'], l: 'Regulador de voltaje', c: 'electrico', kp: 80000, kt: 50000 },
  { m: ['porta carbones'], l: 'Porta carbones', c: 'electrico', kp: 80000, kt: 50000 },
  { m: ['bobina', 'bobinas', 'coil pack', 'ignition coil'], l: 'Bobinas de encendido', c: 'electrico', kp: 80000, kt: 50000, b: ['Denso', 'NGK', 'Bosch'] },
  { m: ['bujia', 'bujias', 'bujía', 'bujías', 'spark plug'], l: 'Bujías', c: 'bujias', kp: 20000, kt: 15000, mp: 24, mt: 18, b: ['Denso', 'NGK', 'Brisk', 'Champion'], n: 'Rango: 20,000–60,000 km según tipo (cobre, platino, iridio).' },
  { m: ['cable de bujia', 'cables de bujia', 'cable bujia', 'spark plug wire'], l: 'Cables de bujías', c: 'bujias', kp: 60000, kt: 40000 },
  { m: ['distribuidor', 'tapa de distribuidor', 'rotor de distribuidor'], l: 'Distribuidor', c: 'electrico', kp: 120000, kt: 80000 },
  { m: ['sensor ckp', 'sensor cmp', 'sensor tps', 'sensor map'], l: 'Sensores CKP / CMP / TPS / MAP', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['sensor maf', 'maf', 'flujo de aire', 'mass air flow'], l: 'Sensor MAF', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['sensor oxigeno', 'sensor o2', 'sonda lambda', 'o2 sensor', 'lamda'], l: 'Sensor de oxígeno', c: 'electrico', kp: 80000, kt: 50000 },
  { m: ['relay', 'rele', 'relé'], l: 'Relays', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['switch de encendido', 'llave de encendido'], l: 'Switch de encendido', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['bateria', 'batería', 'battery', 'acumulador'], l: 'Batería', c: 'bateria', kp: 40000, kt: 30000, mp: 30, mt: 24, b: ['Yuasa', 'Exide', 'Bosch', 'Varta', 'Panasonic', 'Century'] },

  // ══════════════════ 8. COMBUSTIBLE E INYECCIÓN ══════════════════
  { m: ['bomba de gasolina', 'bomba de combustible', 'bomba combustible', 'fuel pump'], l: 'Bomba de gasolina', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['filtro de gasolina', 'filtro combustible', 'filtro de combustible', 'fuel filter'], l: 'Filtro de combustible', c: 'filtro_combustible', kp: 20000, kt: 15000, mp: 24, mt: 18, b: ['Bosch', 'Mann', 'Toyota'] },
  { m: ['filtro de combustible diesel', 'filtro diesel'], l: 'Filtro de combustible diésel', c: 'filtro_combustible', kp: 15000, kt: 10000, mp: 18, mt: 12, b: ['Bosch', 'Mann', 'Donaldson'] },
  { m: ['inyector', 'inyectores', 'injector', 'inyeccion'], l: 'Inyectores', c: 'electrico', kp: 120000, kt: 80000, n: 'Limpieza de inyectores recomendada cada 40,000 km con combustible peruano.' },
  { m: ['riel de inyectores', 'riel de combustible'], l: 'Riel de inyectores', c: 'electrico', kp: 200000, kt: 150000 },
  { m: ['regulador de presion'], l: 'Regulador de presión', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['cuerpo de aceleracion', 'mariposa', 'throttle body'], l: 'Cuerpo de aceleración', c: 'electrico', kp: 120000, kt: 80000 },
  { m: ['sensor de nivel de combustible', 'flotador de combustible', 'flotador'], l: 'Flotador / sensor de nivel', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['manguera de combustible'], l: 'Mangueras de combustible', c: 'electrico', kp: 80000, kt: 50000 },
  { m: ['valvula de purga'], l: 'Válvula de purga', c: 'electrico', kp: 100000, kt: 70000 },
  { m: ['canister'], l: 'Canister', c: 'electrico', kp: 150000, kt: 100000 },

  // ══════════════════ 9. CARROCERÍA E ILUMINACIÓN ══════════════════
  { m: ['faro delantero', 'faro', 'faros'], l: 'Faro delantero', c: 'carroceria', kp: 100000, kt: 70000 },
  { m: ['stop posterior', 'stop', 'luces traseras'], l: 'Stop posterior', c: 'carroceria', kp: 100000, kt: 70000 },
  { m: ['neblinero', 'neblineros'], l: 'Neblineros', c: 'carroceria', kp: 80000, kt: 50000 },
  { m: ['direccional', 'direccionales'], l: 'Direccionales', c: 'carroceria', kp: 80000, kt: 50000 },
  { m: ['manija exterior', 'manija interior', 'manija de puerta'], l: 'Manijas de puerta', c: 'carroceria', kp: 100000, kt: 70000 },
  { m: ['cerradura de puerta', 'cerradura'], l: 'Cerraduras de puerta', c: 'carroceria', kp: 100000, kt: 70000 },
  { m: ['bisagra de puerta', 'bisagras'], l: 'Bisagras de puerta', c: 'carroceria', kp: 150000, kt: 100000 },
  { m: ['elevavidrios', 'motor de elevavidrios'], l: 'Elevavidrios', c: 'carroceria', kp: 100000, kt: 70000 },
  { m: ['guardapolvo de guardafango', 'guardafango'], l: 'Guardapolvo de guardafango', c: 'carroceria', kp: 80000, kt: 50000 },

  // ══════════════════ 10. FILTROS Y MANTENIMIENTO ══════════════════
  { m: ['filtro aceite', 'filtro de aceite', 'oil filter'], l: 'Filtro de aceite', c: 'filtro_aceite', kp: 5000, kt: 5000, mp: 6, mt: 4, b: ['Mann', 'Bosch', 'Toyota', 'Wix', 'Fram'] },
  { m: ['filtro aire', 'filtro de aire', 'air filter'], l: 'Filtro de aire', c: 'filtro_aire', kp: 10000, kt: 7000, mp: 12, mt: 8, b: ['Mann', 'Bosch', 'K&N', 'Toyota'] },
  { m: ['filtro cabina', 'filtro habitaculo', 'filtro polen', 'cabin filter', 'filtro aire habitaculo'], l: 'Filtro de cabina', c: 'filtro_cabina', kp: 10000, kt: 7000, mp: 12, mt: 8, b: ['Mann', 'Bosch', 'Filtron'] },
  { m: ['filtro carbon', 'filtro aire carbon', 'filtro de carbon', 'carbon filter'], l: 'Filtro de aire (carbón)', c: 'filtro_aire_carbon', kp: 10000, kt: 7000, mp: 12, mt: 8 },
  { m: ['aceite', 'oil', 'lubricante', 'aceite motor', 'aceite de motor'], l: 'Aceite de motor', c: 'aceite', kp: 5000, kt: 5000, mp: 6, mt: 4, b: ['Mobil', 'Castrol', 'Shell', 'Petronas', 'Chevron'], n: 'Rango: 5,000–10,000 km según viscosidad y manejo.' },
  { m: ['limpiaparabrisas', 'escobilla', 'escobillas', 'broilla', 'broillas', 'wiper'], l: 'Limpiaparabrisas / escobillas', c: 'otros', kp: 20000, kt: 15000, mp: 12, mt: 8, b: ['Bosch', 'Valeo', 'Denso'] },
  { m: ['plumilla', 'plumillas'], l: 'Plumillas', c: 'otros', kp: 10000, kt: 7000, mp: 12, mt: 8 },
  { m: ['neumatico', 'neumaticos', 'tire', 'llanta', 'llantas', 'cauchos'], l: 'Neumáticos', c: 'otros', kp: 50000, kt: 30000, b: ['Michelin', 'Bridgestone', 'Pirelli', 'Continental', 'Goodyear', 'Maxxis'], n: 'Rotar cada 10,000 km. Profundidad mínima legal: 1.6 mm.' },
  { m: ['alineacion', 'balanceo', 'alignment', 'enfilado', 'alineamiento'], l: 'Alineación y balanceo', c: 'alineacion_balanceo', kp: 20000, kt: 10000, mp: 12, mt: 6, n: 'Servicio de taller. Obligatorio tras cambiar rótulas o terminales.' },
];

export const PARTS_CATALOG: PartDefinition[] = ROWS.map(row => ({
  match: row.m,
  label: row.l,
  category: row.c,
  intervalKm: row.kp,
  intervalMonths: row.mp ?? monthsFrom(row.kp),
  severeIntervalKm: row.kt,
  severeIntervalMonths: row.mt ?? monthsFrom(row.kt),
  brands: row.b,
  notes: row.n,
}));

// ============================================================================
// MATCHING INTELIGENTE
// ============================================================================

export function normalizeText(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Busca la definición de un repuesto a partir de su nombre comercial.
 * Prioriza coincidencia exacta > inicio del texto > contención.
 */
export function matchPartDefinition(commercialName: string): PartDefinition | null {
  const name = normalizeText(commercialName);
  if (!name || name.length < 3) return null;

  let best: { def: PartDefinition; score: number } | null = null;

  for (const def of PARTS_CATALOG) {
    for (const alias of def.match) {
      const a = normalizeText(alias);
      if (!a) continue;

      let score = 0;
      if (name === a) score = 100;
      else if (name.startsWith(a + ' ') || name.startsWith(a)) score = 85 + Math.min(a.length, 20);
      else if (name.includes(' ' + a)) score = 80 + Math.min(a.length, 20);
      else if (name.includes(a) && a.length >= 4) score = 70 + a.length;
      else if (a.includes(name) && name.length >= 4) score = 50;

      if (score > 0 && (!best || score > best.score)) {
        best = { def, score };
      }
    }
  }

  return best?.def ?? null;
}

export interface AutoPartResult {
  matched: boolean;
  definition?: PartDefinition;
  category?: MaintenanceCategory;
  intervalKm?: number;
  intervalMonths?: number;
  nextKm?: number;
  nextDate?: number;
  suggestedBrand?: string;
  notes?: string;
}

/**
 * Calcula automáticamente el km y fecha del próximo cambio.
 * `severe` (taxi/delivery) acorta la vida útil de la pieza según el catálogo.
 */
export function autoCompletePart(
  commercialName: string,
  installKm: number,
  installDate: number,
  severe = false
): AutoPartResult {
  const def = matchPartDefinition(commercialName);

  if (!def) {
    return { matched: false };
  }

  const intervalKm = severe ? def.severeIntervalKm || def.intervalKm : def.intervalKm;
  const intervalMonths = severe ? def.severeIntervalMonths || def.intervalMonths : def.intervalMonths;

  return {
    matched: true,
    definition: def,
    category: def.category,
    intervalKm,
    intervalMonths,
    nextKm: installKm + intervalKm,
    nextDate: installDate + intervalMonths * 30 * 24 * 60 * 60 * 1000,
    suggestedBrand: def.brands?.[0],
    notes: def.notes,
  };
}

/** Sugerencias para autocompletado mientras el usuario escribe */
export function suggestParts(query: string, limit = 6): PartDefinition[] {
  const q = normalizeText(query);
  if (q.length < 2) return [];

  const scored = PARTS_CATALOG
    .map(def => {
      let score = 0;
      for (const alias of def.match) {
        const a = normalizeText(alias);
        if (!a) continue;
        if (a === q) score = Math.max(score, 100);
        else if (a.startsWith(q)) score = Math.max(score, 90 + Math.min(a.length, 15));
        else if (a.includes(q) && q.length >= 3) score = Math.max(score, 70 + Math.min(a.length, 15));
      }
      const label = normalizeText(def.label);
      if (label.startsWith(q)) score = Math.max(score, 85);
      else if (label.includes(q) && q.length >= 3) score = Math.max(score, 75);
      return { def, score };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(x => x.def);
}

/** Intervalos por defecto (usado al crear tarea de mantenimiento manualmente) */
export function defaultIntervalFor(
  category: MaintenanceCategory,
  severe = false
): { km: number; months: number } {
  const found = PARTS_CATALOG.find(d => d.category === category);
  if (found) {
    return {
      km: severe ? found.severeIntervalKm || found.intervalKm : found.intervalKm,
      months: severe ? found.severeIntervalMonths || found.intervalMonths : found.intervalMonths,
    };
  }

  const fallbacks: Record<string, { km: number; months: number }> = {
    aceite: { km: 5000, months: 6 },
    filtro_aceite: { km: 5000, months: 6 },
    filtro_aire: { km: 10000, months: 12 },
    filtro_cabina: { km: 10000, months: 12 },
    filtro_combustible: { km: 20000, months: 24 },
    pastillas_freno_del: { km: 30000, months: 24 },
    pastillas_freno_tras: { km: 40000, months: 36 },
    discos_freno_del: { km: 60000, months: 48 },
    discos_freno_tras: { km: 80000, months: 60 },
    zapatas_tambor: { km: 50000, months: 36 },
    liquido_frenos: { km: 30000, months: 24 },
    refrigerante: { km: 40000, months: 24 },
    correa_distribucion: { km: 60000, months: 48 },
    correa_accesorios: { km: 40000, months: 36 },
    bujias: { km: 20000, months: 24 },
    bateria: { km: 40000, months: 30 },
    amortiguadores: { km: 60000, months: 48 },
    suspension_direccion: { km: 60000, months: 48 },
    embrague: { km: 80000, months: 60 },
    electrico: { km: 100000, months: 60 },
    refrigeracion: { km: 60000, months: 48 },
    escape: { km: 120000, months: 72 },
    hidraulico: { km: 60000, months: 48 },
    motor_interno: { km: 150000, months: 120 },
    soportes: { km: 80000, months: 60 },
    carroceria: { km: 100000, months: 72 },
    alineacion_balanceo: { km: 20000, months: 12 },
    transmision: { km: 40000, months: 36 },
    frenos_estacionamiento: { km: 80000, months: 48 },
    filtro_aire_carbon: { km: 10000, months: 12 },
  };
  return fallbacks[category] || { km: 10000, months: 12 };
}
