/**
 * Catálogo de repuestos — mercado peruano.
 *
 * Valores de vida útil estimada por tipo de uso:
 *  - Uso particular: 1,200 km/mes · 4,000 km/mes trabajo
 *  - Los intervalos en meses usan el límite INFERIOR del rango (preventivo)
 *
 * Precios de referencia (Perú, soles) en 3 niveles:
 *  - Económico · Intermedio · Premium/OEM
 */

import { MaintenanceCategory } from '../types';

export interface PartDefinition {
  match: string[];
  label: string;
  category: MaintenanceCategory;
  intervalKm: number;
  intervalMonths: number;
  severeIntervalKm: number;
  severeIntervalMonths: number;
  brands?: string[];
  notes?: string;
  priceTiers: { economico: string; intermedio: string; premium: string };
}

interface Row {
  m: string[];
  l: string;
  c: MaintenanceCategory;
  kp: number;
  kt: number;
  mp?: number;
  mt?: number;
  b?: string[];
  n?: string;
}

/** Deriva meses desde km: ~1,000 km/mes con tope de 10 años */
function monthsFrom(km: number): number {
  return Math.max(6, Math.min(120, Math.round(km / 1000)));
}

/** Precios: mapa label → { economico, intermedio, premium } */
const PRICE_MAP: ReadonlyMap<string, { economico: string; intermedio: string; premium: string }> = new Map([
  // 1. SUSPENSIÓN Y DIRECCIÓN
  ['Rótulas', { economico: 'S/30–55', intermedio: 'S/60–100', premium: 'S/110–190' }],
  ['Terminales de dirección', { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–160' }],
  ['Axiales de dirección', { economico: 'S/30–55', intermedio: 'S/60–100', premium: 'S/110–190' }],
  ['Trapecios', { economico: 'S/100–170', intermedio: 'S/180–300', premium: 'S/320–550' }],
  ['Brazos de suspensión', { economico: 'S/90–160', intermedio: 'S/170–280', premium: 'S/300–500' }],
  ['Bieletas', { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' }],
  ['Barra estabilizadora', { economico: 'S/120–220', intermedio: 'S/230–380', premium: 'S/400–700' }],
  ['Bocinas de trapecio', { economico: 'S/15–35', intermedio: 'S/35–65', premium: 'S/70–120' }],
  ['Bocinas de barra estabilizadora', { economico: 'S/15–30', intermedio: 'S/30–55', premium: 'S/60–100' }],
  ['Soporte / base de amortiguador', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Amortiguadores', { economico: 'S/100–160', intermedio: 'S/170–280', premium: 'S/300–530' }],
  ['Espirales', { economico: 'S/70–120', intermedio: 'S/130–210', premium: 'S/230–380' }],
  ['Cremallera / caja de dirección', { economico: 'S/250–450', intermedio: 'S/480–800', premium: 'S/850–1500' }],
  ['Bomba hidráulica de dirección', { economico: 'S/150–250', intermedio: 'S/270–450', premium: 'S/480–850' }],
  ['Depósito de dirección hidráulica', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' }],
  ['Mangueras de dirección', { economico: 'S/40–90', intermedio: 'S/100–180', premium: 'S/190–350' }],
  ['Cruceta de dirección', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' }],
  ['Columna de dirección', { economico: 'S/180–350', intermedio: 'S/380–650', premium: 'S/700–1200' }],
  ['Muñones de dirección', { economico: 'S/120–220', intermedio: 'S/240–400', premium: 'S/420–750' }],
  ['Rodamientos de rueda', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–240' }],
  ['Bocamaza', { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' }],
  ['Palier', { economico: 'S/140–250', intermedio: 'S/270–450', premium: 'S/480–850' }],
  ['Homocinéticas', { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–380' }],
  ['Tricetas', { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' }],
  ['Guardapolvo de homocinética', { economico: 'S/15–30', intermedio: 'S/35–55', premium: 'S/60–100' }],

  // 2. SOPORTES Y BASES
  ['Soportes de motor', { economico: 'S/40–75', intermedio: 'S/80–140', premium: 'S/150–280' }],
  ['Soportes de caja / transmisión', { economico: 'S/40–80', intermedio: 'S/85–150', premium: 'S/160–300' }],
  ['Soporte de radiador', { economico: 'S/15–35', intermedio: 'S/35–65', premium: 'S/70–120' }],
  ['Soportes de escape', { economico: 'S/10–25', intermedio: 'S/25–45', premium: 'S/50–85' }],
  ['Soporte de caja de dirección', { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–160' }],
  ['Soporte de ventilador', { economico: 'S/20–45', intermedio: 'S/50–85', premium: 'S/90–150' }],
  ['Soporte de alternador', { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' }],
  ['Soporte de compresor', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–240' }],
  ['Soporte de barra estabilizadora', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Soporte de trapecio', { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–130' }],

  // 3. FRENOS
  ['Pastillas de freno delanteras', { economico: 'S/40–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Pastillas de freno posteriores', { economico: 'S/35–60', intermedio: 'S/65–110', premium: 'S/120–200' }],
  ['Discos de freno delanteros', { economico: 'S/100–170', intermedio: 'S/180–300', premium: 'S/320–550' }],
  ['Discos de freno posteriores', { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/340–580' }],
  ['Zapatas de freno', { economico: 'S/40–70', intermedio: 'S/75–125', premium: 'S/135–230' }],
  ['Tambores de freno', { economico: 'S/120–200', intermedio: 'S/210–350', premium: 'S/380–650' }],
  ['Calipers', { economico: 'S/130–220', intermedio: 'S/230–400', premium: 'S/420–750' }],
  ['Reparación de caliper', { economico: 'S/20–45', intermedio: 'S/50–85', premium: 'S/90–150' }],
  ['Bomba de freno', { economico: 'S/80–140', intermedio: 'S/150–250', premium: 'S/270–450' }],
  ['Bombines de freno', { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–150' }],
  ['Servofreno', { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' }],
  ['Depósito de líquido de freno', { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' }],
  ['Mangueras de freno', { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' }],
  ['Cable de freno de mano', { economico: 'S/25–50', intermedio: 'S/55–95', premium: 'S/100–180' }],
  ['Sensores ABS', { economico: 'S/50–100', intermedio: 'S/110–200', premium: 'S/220–450' }],
  ['Corona ABS', { economico: 'S/25–50', intermedio: 'S/55–95', premium: 'S/100–180' }],
  ['Válvula compensadora', { economico: 'S/70–130', intermedio: 'S/140–240', premium: 'S/260–450' }],
  ['Grampas de pastillas', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Pernos de caliper', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–100' }],
  ['Líquido de frenos', { economico: 'S/10–18', intermedio: 'S/20–35', premium: 'S/40–70' }],

  // 4. REFRIGERACIÓN
  ['Radiador', { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' }],
  ['Tapa de radiador', { economico: 'S/10–20', intermedio: 'S/25–45', premium: 'S/50–90' }],
  ['Mangueras de radiador', { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' }],
  ['Manguera de calefacción', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Manguera de depósito', { economico: 'S/10–25', intermedio: 'S/25–45', premium: 'S/50–85' }],
  ['Depósito de refrigerante', { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–210' }],
  ['Bomba de agua', { economico: 'S/70–120', intermedio: 'S/130–220', premium: 'S/240–400' }],
  ['Termostato', { economico: 'S/20–40', intermedio: 'S/45–80', premium: 'S/90–160' }],
  ['Carcasa / base de termostato', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' }],
  ['Electroventilador', { economico: 'S/130–220', intermedio: 'S/230–400', premium: 'S/420–750' }],
  ['Aspa de ventilador', { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' }],
  ['Sensor de temperatura', { economico: 'S/20–40', intermedio: 'S/45–80', premium: 'S/90–160' }],
  ['Refrigerante / anticongelante', { economico: 'S/25–40', intermedio: 'S/45–75', premium: 'S/80–130' }],
  ['Tapa de depósito', { economico: 'S/10–20', intermedio: 'S/25–40', premium: 'S/45–75' }],

  // 5. MOTOR
  ['Pistones', { economico: 'S/60–100', intermedio: 'S/110–180', premium: 'S/190–320' }],
  ['Anillos', { economico: 'S/70–120', intermedio: 'S/130–220', premium: 'S/240–400' }],
  ['Bielas', { economico: 'S/70–120', intermedio: 'S/130–220', premium: 'S/240–400' }],
  ['Cigüeñal', { economico: 'S/350–600', intermedio: 'S/650–1000', premium: 'S/1100–1900' }],
  ['Árbol de levas', { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' }],
  ['Culata', { economico: 'S/500–850', intermedio: 'S/900–1500', premium: 'S/1600–2800' }],
  ['Válvulas', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Guías de válvula', { economico: 'S/8–18', intermedio: 'S/20–35', premium: 'S/40–65' }],
  ['Retenes de válvula', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Metales de bancada', { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' }],
  ['Metales de biela', { economico: 'S/40–75', intermedio: 'S/80–130', premium: 'S/140–230' }],
  ['Empaque de culata', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–230' }],
  ['Juego de empaquetaduras de motor', { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' }],
  ['Retenes de cigüeñal', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Bomba de aceite', { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' }],
  ['Polea de cigüeñal', { economico: 'S/80–140', intermedio: 'S/150–250', premium: 'S/270–450' }],
  ['Volante de motor', { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' }],
  ['Correa de distribución', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Cadena de distribución', { economico: 'S/90–160', intermedio: 'S/170–280', premium: 'S/300–520' }],
  ['Tensores de distribución', { economico: 'S/45–85', intermedio: 'S/90–150', premium: 'S/160–280' }],
  ['Correa de accesorios', { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–150' }],
  ['Poleas tensora / loca', { economico: 'S/45–80', intermedio: 'S/85–140', premium: 'S/150–260' }],

  // 6. EMBRAGUE Y TRANSMISIÓN
  ['Kit de embrague (clutch)', { economico: 'S/200–350', intermedio: 'S/380–650', premium: 'S/700–1200' }],
  ['Disco de embrague', { economico: 'S/100–170', intermedio: 'S/180–300', premium: 'S/320–550' }],
  ['Plato / prensa de embrague', { economico: 'S/110–180', intermedio: 'S/190–320', premium: 'S/340–580' }],
  ['Collarín', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Bomba de embrague', { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' }],
  ['Bombín de embrague', { economico: 'S/40–80', intermedio: 'S/85–140', premium: 'S/150–260' }],
  ['Horquilla de embrague', { economico: 'S/40–75', intermedio: 'S/80–130', premium: 'S/140–230' }],
  ['Cable de embrague', { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–150' }],
  ['Caja de cambios', { economico: 'S/700–1200', intermedio: 'S/1300–2200', premium: 'S/2400–4500' }],
  ['Retén de caja', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Selector de cambios', { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' }],
  ['Varillaje de cambios', { economico: 'S/40–80', intermedio: 'S/85–140', premium: 'S/150–260' }],
  ['Palier', { economico: 'S/140–250', intermedio: 'S/270–450', premium: 'S/480–850' }],
  ['Homocinéticas', { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–380' }],
  ['Tricetas', { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' }],
  ['Diferencial', { economico: 'S/350–600', intermedio: 'S/650–1100', premium: 'S/1200–2000' }],
  ['Rodamiento de caja', { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' }],
  ['Sincronizador', { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' }],
  ['Engranajes de caja', { economico: 'S/80–150', intermedio: 'S/160–270', premium: 'S/290–500' }],
  ['Aceite de caja / transmisión', { economico: 'S/25–45', intermedio: 'S/50–80', premium: 'S/90–150' }],

  // 7. ELECTRICIDAD Y ARRANQUE
  ['Arrancador', { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' }],
  ['Bendix', { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' }],
  ['Automático de arrancador', { economico: 'S/40–75', intermedio: 'S/80–130', premium: 'S/140–240' }],
  ['Carbones de arrancador', { economico: 'S/15–30', intermedio: 'S/35–55', premium: 'S/60–100' }],
  ['Inducido de arrancador', { economico: 'S/60–100', intermedio: 'S/110–180', premium: 'S/190–320' }],
  ['Solenoide', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Alternador', { economico: 'S/220–380', intermedio: 'S/400–650', premium: 'S/700–1200' }],
  ['Regulador de voltaje', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Porta carbones', { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–130' }],
  ['Bobinas de encendido', { economico: 'S/35–70', intermedio: 'S/75–140', premium: 'S/150–300' }],
  ['Bujías', { economico: 'S/25–45', intermedio: 'S/50–90', premium: 'S/100–220' }],
  ['Cables de bujías', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Distribuidor', { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' }],
  ['Sensores CKP / CMP / TPS / MAP', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' }],
  ['Sensor MAF', { economico: 'S/70–130', intermedio: 'S/140–250', premium: 'S/270–500' }],
  ['Sensor de oxígeno', { economico: 'S/60–110', intermedio: 'S/120–220', premium: 'S/240–500' }],
  ['Relays', { economico: 'S/8–18', intermedio: 'S/20–35', premium: 'S/40–70' }],
  ['Switch de encendido', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' }],
  ['Batería', { economico: 'S/180–260', intermedio: 'S/270–380', premium: 'S/390–600' }],

  // 8. COMBUSTIBLE E INYECCIÓN
  ['Bomba de gasolina', { economico: 'S/50–100', intermedio: 'S/110–200', premium: 'S/220–400' }],
  ['Filtro de combustible', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Inyectores', { economico: 'S/50–100', intermedio: 'S/110–200', premium: 'S/220–450' }],
  ['Riel de inyectores', { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–380' }],
  ['Regulador de presión', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' }],
  ['Cuerpo de aceleración', { economico: 'S/120–220', intermedio: 'S/230–400', premium: 'S/420–750' }],
  ['Flotador / sensor de nivel', { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' }],
  ['Mangueras de combustible', { economico: 'S/10–25', intermedio: 'S/25–45', premium: 'S/50–90' }],
  ['Válvula de purga', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–240' }],
  ['Canister', { economico: 'S/70–130', intermedio: 'S/140–240', premium: 'S/260–450' }],

  // 9. CARROCERÍA E ILUMINACIÓN
  ['Faro delantero', { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–650' }],
  ['Stop posterior', { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–400' }],
  ['Neblineros', { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' }],
  ['Direccionales', { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' }],
  ['Manijas de puerta', { economico: 'S/20–40', intermedio: 'S/45–80', premium: 'S/90–150' }],
  ['Cerraduras de puerta', { economico: 'S/40–80', intermedio: 'S/85–150', premium: 'S/160–280' }],
  ['Bisagras de puerta', { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' }],
  ['Elevavidrios', { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' }],
  ['Motor de elevavidrios', { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' }],
  ['Guardapolvo de guardafango', { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' }],

  // 10. FILTROS Y MANTENIMIENTO
  ['Filtro de aceite', { economico: 'S/12–22', intermedio: 'S/25–40', premium: 'S/45–75' }],
  ['Filtro de aire', { economico: 'S/15–28', intermedio: 'S/30–50', premium: 'S/55–90' }],
  ['Filtro de cabina', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Filtro de aire (carbón)', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Filtro de combustible', { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' }],
  ['Aceite de motor', { economico: 'S/65–100', intermedio: 'S/110–160', premium: 'S/170–280' }],
  ['Aceite de transmisión', { economico: 'S/25–45', intermedio: 'S/50–80', premium: 'S/90–150' }],
  ['Líquido de frenos', { economico: 'S/10–18', intermedio: 'S/20–35', premium: 'S/40–70' }],
  ['Refrigerante / anticongelante', { economico: 'S/25–40', intermedio: 'S/45–75', premium: 'S/80–130' }],
  ['Limpiaparabrisas / escobillas', { economico: 'S/20–35', intermedio: 'S/40–70', premium: 'S/75–140' }],
  ['Plumillas', { economico: 'S/10–20', intermedio: 'S/25–40', premium: 'S/45–80' }],
  ['Neumáticos', { economico: 'S/200–350', intermedio: 'S/350–600', premium: 'S/600–1200' }],
  ['Alineación y balanceo', { economico: 'S/40–70', intermedio: 'S/80–140', premium: 'S/150–250' }],
]);

const ROWS: Row[] = [
  // ══════════════════ 1. SUSPENSIÓN Y DIRECCIÓN ══════════════════
  { m: ['rotula inferior', 'rotula superior', 'rotulas', 'rotula', 'ball joint'], l: 'Rótulas', c: 'suspension_direccion', kp: 60000, kt: 35000, mp: 50, mt: 9, b: ['Moog', 'TRW', 'Sankey', 'Febest', '555'], n: 'Rango: 60,000–100,000 km. Con juego o golpeteo, reemplazar de inmediato.' },
  { m: ['terminal', 'terminales', 'tie rod end', 'puntera'], l: 'Terminales de dirección', c: 'suspension_direccion', kp: 60000, kt: 35000, mp: 50, mt: 9, b: ['Moog', 'TRW', 'Sankey', '555'], n: 'Rango: 60,000–100,000 km. Volante con juego → revisar.' },
  { m: ['axial', 'axiales', 'axial de direccion'], l: 'Axiales de dirección', c: 'suspension_direccion', kp: 70000, kt: 40000, mp: 58, mt: 10, b: ['Moog', 'Sankey'] },
  { m: ['trapecio', 'trapecios', 'control arm', 'wishbone'], l: 'Trapecios', c: 'suspension_direccion', kp: 100000, kt: 60000, mp: 83, mt: 15, b: ['Moog', 'Sankey', 'TRW'] },
  { m: ['brazo de suspension', 'brazo inferior', 'brazo superior'], l: 'Brazos de suspensión', c: 'suspension_direccion', kp: 100000, kt: 60000, mp: 83, mt: 15 },
  { m: ['bieleta', 'bielas estabilizadoras', 'stabilizer link'], l: 'Bieletas', c: 'suspension_direccion', kp: 40000, kt: 25000, mp: 33, mt: 6 },
  { m: ['barra estabilizadora', 'stabilizer bar', 'barra antivuelco'], l: 'Barra estabilizadora', c: 'suspension_direccion', kp: 180000, kt: 120000, mp: 150, mt: 30 },
  { m: ['bocina de trapecio', 'bocina trapecio'], l: 'Bocinas de trapecio', c: 'suspension_direccion', kp: 60000, kt: 35000, mp: 50, mt: 9 },
  { m: ['bocina de barra', 'bocina barra estabilizadora'], l: 'Bocinas de barra estabilizadora', c: 'suspension_direccion', kp: 40000, kt: 25000, mp: 33, mt: 6 },
  { m: ['soporte de amortiguador', 'base de amortiguador', 'rodamiento de amortiguador', 'top mount'], l: 'Soporte / base de amortiguador', c: 'suspension_direccion', kp: 70000, kt: 45000, mp: 58, mt: 11 },
  { m: ['amortiguador', 'amortiguadores', 'shock', 'shocks'], l: 'Amortiguadores', c: 'amortiguadores', kp: 60000, kt: 40000, mp: 50, mt: 10, b: ['KYB', 'Monroe', 'Bilstein', 'Tokico'], n: 'Delanteros 60,000–100,000 · posteriores 70,000–110,000 km.' },
  { m: ['espiral', 'espirales', 'resorte', 'resortes', 'coil spring', 'muelles'], l: 'Espirales', c: 'suspension_direccion', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['cremallera de direccion', 'cremallera', 'caja de direccion'], l: 'Cremallera / caja de dirección', c: 'suspension_direccion', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['bomba hidraulica', 'bomba de direccion hidraulica', 'power steering pump'], l: 'Bomba hidráulica de dirección', c: 'hidraulico', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['deposito de direccion', 'deposito hidraulico'], l: 'Depósito de dirección hidráulica', c: 'hidraulico', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['manguera de direccion', 'manguera hidraulica', 'tubo hidraulico'], l: 'Mangueras de dirección', c: 'hidraulico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['aceite hidraulico', 'liquido hidraulico', 'power steering fluid', 'aceite de direccion'], l: 'Aceite hidráulico', c: 'hidraulico', kp: 60000, kt: 40000, mp: 24, mt: 18 },
  { m: ['cruceta de direccion'], l: 'Cruceta de dirección', c: 'suspension_direccion', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['columna de direccion', 'columna'], l: 'Columna de dirección', c: 'suspension_direccion', kp: 200000, kt: 150000, mp: 167, mt: 38 },
  { m: ['munon', 'munones', 'muñon de direccion', 'king pin'], l: 'Muñones de dirección', c: 'suspension_direccion', kp: 200000, kt: 150000, mp: 167, mt: 38 },
  { m: ['rodamiento de rueda', 'ruleman', 'rulemanes', 'rodamientos', 'masa', 'masas', 'bearing', 'cojinete de rueda'], l: 'Rodamientos de rueda', c: 'suspension_direccion', kp: 80000, kt: 50000, mp: 67, mt: 13, b: ['Koyo', 'NSK', 'NTN'] },
  { m: ['bocamaza', 'boca maza'], l: 'Bocamaza', c: 'suspension_direccion', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['palier'], l: 'Palier', c: 'transmision', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['homocinetica', 'maleta', 'maletas', 'cv joint'], l: 'Homocinéticas', c: 'transmision', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['triceta'], l: 'Tricetas', c: 'transmision', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['guardapolvo de homocinetica', 'guardapolvo homocinetica', 'guardapolvo', 'fuelle de homocinetica'], l: 'Guardapolvo de homocinética', c: 'transmision', kp: 40000, kt: 25000, mp: 33, mt: 6, n: 'Guardapolvo roto destruye la homocinética: revisar en cada servicio.' },

  // ══════════════════ 2. SOPORTES Y BASES ══════════════════
  { m: ['soporte de motor', 'soporte del motor', 'soportes de motor'], l: 'Soportes de motor', c: 'soportes', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['soporte de caja', 'soporte de transmision'], l: 'Soportes de caja / transmisión', c: 'soportes', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['soporte de radiador'], l: 'Soporte de radiador', c: 'soportes', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['soporte de escape', 'soporte de mofle'], l: 'Soportes de escape', c: 'soportes', kp: 50000, kt: 30000, mp: 42, mt: 8 },
  { m: ['soporte de caja de direccion'], l: 'Soporte de caja de dirección', c: 'soportes', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['soporte de ventilador'], l: 'Soporte de ventilador', c: 'soportes', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['soporte de alternador'], l: 'Soporte de alternador', c: 'soportes', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['soporte de compresor'], l: 'Soporte de compresor', c: 'soportes', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['soporte de barra estabilizadora'], l: 'Soporte de barra estabilizadora', c: 'soportes', kp: 40000, kt: 25000, mp: 33, mt: 6 },
  { m: ['soporte de trapecio'], l: 'Soporte de trapecio', c: 'soportes', kp: 60000, kt: 35000, mp: 50, mt: 9 },

  // ══════════════════ 3. FRENOS ══════════════════
  { m: ['pastilla', 'pastillas', 'pad', 'pads', 'balata', 'pastillas de freno', 'pastilla freno', 'pastillas delanteras'], l: 'Pastillas de freno delanteras', c: 'pastillas_freno_del', kp: 30000, kt: 15000, mp: 25, mt: 4, b: ['Bosch', 'Akebono', 'TRW', 'Brembo', 'ATE'], n: 'Rango: 30,000–50,000 km. Revisar grosor mínimo y ruido.' },
  { m: ['pastilla trasera', 'pastillas traseras', 'pastillas posteriores', 'pastillas de freno traseras'], l: 'Pastillas de freno posteriores', c: 'pastillas_freno_tras', kp: 40000, kt: 20000, mp: 33, mt: 5, b: ['Bosch', 'Akebono', 'TRW'] },
  { m: ['disco', 'discos', 'disc rotor', 'rotor', 'discos delanteros', 'disco de freno'], l: 'Discos de freno delanteros', c: 'discos_freno_del', kp: 60000, kt: 35000, mp: 50, mt: 9, b: ['Brembo', 'Bendix', 'Bosch', 'ATE'] },
  { m: ['disco trasero', 'discos traseros', 'discos posteriores'], l: 'Discos de freno posteriores', c: 'discos_freno_tras', kp: 80000, kt: 45000, mp: 67, mt: 11, b: ['Brembo', 'Bendix', 'Bosch'] },
  { m: ['zapata', 'zapatas', 'brake shoe'], l: 'Zapatas de freno', c: 'zapatas_tambor', kp: 50000, kt: 25000, mp: 42, mt: 6, b: ['Bosch', 'TRW', 'Akebono'] },
  { m: ['tambor', 'tambores', 'campana', 'campanas'], l: 'Tambores de freno', c: 'zapatas_tambor', kp: 100000, kt: 60000, mp: 83, mt: 15 },
  { m: ['caliper', 'calipers', 'pinza de freno'], l: 'Calipers', c: 'liquido_frenos', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['reparacion de caliper', 'kit de caliper'], l: 'Reparación de caliper', c: 'liquido_frenos', kp: 50000, kt: 30000, mp: 42, mt: 8 },
  { m: ['bomba de freno', 'cilindro maestro', 'master cylinder', 'bomba freno'], l: 'Bomba de freno', c: 'liquido_frenos', kp: 120000, kt: 80000, mp: 100, mt: 20, b: ['Bosch', 'ATE'] },
  { m: ['bombin', 'bombines', 'bombin de freno'], l: 'Bombines de freno', c: 'liquido_frenos', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['servofreno', 'booster', 'freno hidrovac'], l: 'Servofreno', c: 'liquido_frenos', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['deposito de liquido de freno'], l: 'Depósito de líquido de freno', c: 'liquido_frenos', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['manguera de freno', 'flexible de freno', 'manguera flexible', 'brake hose'], l: 'Mangueras de freno', c: 'liquido_frenos', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['cable de freno de mano', 'cable de freno de estacionamiento', 'handbrake', 'cable de freno', 'cable freno'], l: 'Cable de freno de mano', c: 'frenos_estacionamiento', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['sensor abs', 'sensor de abs'], l: 'Sensores ABS', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['corona abs'], l: 'Corona ABS', c: 'electrico', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['valvula compensadora'], l: 'Válvula compensadora', c: 'liquido_frenos', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['grampas de pastillas', 'grapas de pastillas'], l: 'Grampas de pastillas', c: 'pastillas_freno_del', kp: 30000, kt: 20000, mp: 25, mt: 5 },
  { m: ['pernos de caliper', 'perno de caliper'], l: 'Pernos de caliper', c: 'liquido_frenos', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['liquido freno', 'liquido de frenos', 'dot 3', 'dot 4', 'brake fluid', 'liquido de freno'], l: 'Líquido de frenos', c: 'liquido_frenos', kp: 30000, kt: 25000, mp: 24, mt: 18, b: ['Bosch', 'Castrol', 'Valvoline', 'ATE'], n: 'DOT 3 o DOT 4 según el manual. Absorbe humedad: cambiar también por tiempo.' },

  // ══════════════════ 4. REFRIGERACIÓN ══════════════════
  { m: ['radiador', 'radiator', 'radiador de agua'], l: 'Radiador', c: 'refrigeracion', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['tapa de radiador'], l: 'Tapa de radiador', c: 'refrigeracion', kp: 40000, kt: 25000, mp: 33, mt: 6 },
  { m: ['manguera superior de radiador', 'manguera inferior de radiador', 'manguera radiador', 'manguera de radiador', 'manguera agua', 'hose'], l: 'Mangueras de radiador', c: 'refrigeracion', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['manguera de calefaccion'], l: 'Manguera de calefacción', c: 'refrigeracion', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['manguera de deposito'], l: 'Manguera de depósito', c: 'refrigeracion', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['deposito de refrigerante'], l: 'Depósito de refrigerante', c: 'refrigeracion', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['bomba de agua', 'bomba agua', 'water pump'], l: 'Bomba de agua', c: 'refrigeracion', kp: 60000, kt: 40000, mp: 50, mt: 10, b: ['GMB', 'Aisin', 'NPW'] },
  { m: ['termostato', 'thermostat', 'valvula termostatica'], l: 'Termostato', c: 'refrigeracion', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['carcasa de termostato', 'base de termostato'], l: 'Carcasa / base de termostato', c: 'refrigeracion', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['electroventilador', 'motor de electroventilador', 'ventilador', 'fan motor', 'turbo de agua'], l: 'Electroventilador', c: 'refrigeracion', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['aspa de ventilador', 'aspa ventilador'], l: 'Aspa de ventilador', c: 'refrigeracion', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['sensor de temperatura'], l: 'Sensor de temperatura', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['tapa de deposito'], l: 'Tapa de depósito', c: 'refrigeracion', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['refrigerante', 'anticongelante', 'coolant', 'antifreeze'], l: 'Refrigerante / anticongelante', c: 'refrigerante', kp: 40000, kt: 30000, mp: 24, mt: 18, b: ['Toyota', 'Honda', 'Prestone', 'Castrol', 'Peak'], n: 'Rango: 40,000–60,000 km. Usar especificación OEM y respetar el tiempo.' },

  // ══════════════════ 5. MOTOR ══════════════════
  { m: ['piston', 'pistones'], l: 'Pistones', c: 'motor_interno', kp: 180000, kt: 150000, mp: 150, mt: 38 },
  { m: ['anillos', 'juego de anillos'], l: 'Anillos', c: 'motor_interno', kp: 120000, kt: 100000, mp: 100, mt: 25 },
  { m: ['biela', 'bielas'], l: 'Bielas', c: 'motor_interno', kp: 200000, kt: 180000, mp: 167, mt: 45 },
  { m: ['ciguenal', 'cigüeñal'], l: 'Cigüeñal', c: 'motor_interno', kp: 250000, kt: 200000, mp: 208, mt: 50 },
  { m: ['arbol de levas'], l: 'Árbol de levas', c: 'motor_interno', kp: 200000, kt: 180000, mp: 167, mt: 45 },
  { m: ['culata'], l: 'Culata', c: 'motor_interno', kp: 200000, kt: 150000, mp: 167, mt: 38 },
  { m: ['valvula', 'valvulas'], l: 'Válvulas', c: 'motor_interno', kp: 150000, kt: 120000, mp: 125, mt: 30 },
  { m: ['guias de valvula', 'guia de valvula'], l: 'Guías de válvula', c: 'motor_interno', kp: 150000, kt: 120000, mp: 125, mt: 30 },
  { m: ['retenes de valvula', 'reten de valvula'], l: 'Retenes de válvula', c: 'motor_interno', kp: 100000, kt: 80000, mp: 83, mt: 20 },
  { m: ['metales de bancada'], l: 'Metales de bancada', c: 'motor_interno', kp: 150000, kt: 120000, mp: 125, mt: 30 },
  { m: ['metales de biela'], l: 'Metales de biela', c: 'motor_interno', kp: 150000, kt: 120000, mp: 125, mt: 30 },
  { m: ['empaque de culata', 'empaque culata', 'junta de culata'], l: 'Empaque de culata', c: 'motor_interno', kp: 120000, kt: 100000, mp: 100, mt: 25 },
  { m: ['empaque de tapa de valvula', 'empaque tapa valvula'], l: 'Empaque de tapa de válvula', c: 'motor_interno', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['empaque de carter', 'empaque carter', 'junta de carter'], l: 'Empaque de cárter', c: 'motor_interno', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['reten delantero de ciguenal', 'reten posterior de ciguenal', 'reten de ciguenal'], l: 'Retenes de cigüeñal', c: 'motor_interno', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['bomba de aceite'], l: 'Bomba de aceite', c: 'motor_interno', kp: 150000, kt: 120000, mp: 125, mt: 30 },
  { m: ['polea de ciguenal', 'polea del ciguenal'], l: 'Polea de cigüeñal', c: 'motor_interno', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['volante de motor', 'volante motor'], l: 'Volante de motor', c: 'motor_interno', kp: 180000, kt: 150000, mp: 150, mt: 38 },
  { m: ['faja de distribucion', 'correa de distribucion', 'correa distribucion', 'timing belt', 'correa tiempo'], l: 'Correa de distribución', c: 'correa_distribucion', kp: 60000, kt: 50000, mp: 50, mt: 13, b: ['Gates', 'Dayco', 'Contitech'], n: 'Rango: 60,000–100,000 km. Un reemplazo tardío destruye el motor.' },
  { m: ['cadena de distribucion', 'cadena de tiempo', 'timing chain'], l: 'Cadena de distribución', c: 'correa_distribucion', kp: 150000, kt: 120000, mp: 125, mt: 30 },
  { m: ['tensor de distribucion', 'tensor de correa', 'tensores', 'tensor', 'tensioner'], l: 'Tensores de distribución', c: 'correa_accesorios', kp: 60000, kt: 50000, mp: 50, mt: 13 },
  { m: ['faja auxiliar', 'correa accesorios', 'correa auxiliar', 'serpentine', 'correa alternador', 'correa de accesorios'], l: 'Correa de accesorios', c: 'correa_accesorios', kp: 40000, kt: 30000, mp: 33, mt: 8, b: ['Gates', 'Dayco', 'Contitech'] },
  { m: ['polea tensora', 'polea loca'], l: 'Poleas tensora / loca', c: 'correa_accesorios', kp: 60000, kt: 40000, mp: 50, mt: 10 },

  // ══════════════════ 6. EMBRAGUE Y TRANSMISIÓN ══════════════════
  { m: ['disco de clutch', 'disco de embrague', 'disco clutch', 'disco de embrague'], l: 'Disco de embrague', c: 'embrague', kp: 80000, kt: 40000, mp: 67, mt: 10, b: ['Exedy', 'Valeo', 'Sachs', 'LuK'] },
  { m: ['plato de embrague', 'prensa', 'prensa de clutch', 'prensa clutch'], l: 'Plato / prensa de embrague', c: 'embrague', kp: 100000, kt: 50000, mp: 83, mt: 13, b: ['Exedy', 'Valeo', 'Sachs'] },
  { m: ['collarin', 'collarín', 'release bearing'], l: 'Collarín', c: 'embrague', kp: 80000, kt: 40000, mp: 67, mt: 10 },
  { m: ['kit de clutch', 'kit clutch', 'kit de embrague', 'clutch'], l: 'Kit de embrague (clutch)', c: 'embrague', kp: 80000, kt: 40000, mp: 67, mt: 10, b: ['Exedy', 'Valeo', 'Sachs', 'LuK'], n: 'Rango: 80,000–150,000 km particular; en taxi/delivery baja a 40,000–90,000.' },
  { m: ['bomba de embrague', 'bomba embrague'], l: 'Bomba de embrague', c: 'embrague', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['bombin de embrague'], l: 'Bombín de embrague', c: 'embrague', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['horquilla de embrague'], l: 'Horquilla de embrague', c: 'embrague', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['cable de embrague', 'cable clutch'], l: 'Cable de embrague', c: 'embrague', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['caja de cambios', 'caja de velocidades'], l: 'Caja de cambios', c: 'transmision', kp: 200000, kt: 150000, mp: 167, mt: 38 },
  { m: ['reten de caja'], l: 'Retén de caja', c: 'transmision', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['selector de cambios'], l: 'Selector de cambios', c: 'transmision', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['varillaje de cambios'], l: 'Varillaje de cambios', c: 'transmision', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['diferencial'], l: 'Diferencial', c: 'transmision', kp: 200000, kt: 150000, mp: 167, mt: 38 },
  { m: ['rodamiento de caja'], l: 'Rodamiento de caja', c: 'transmision', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['sincronizador', 'sincronizadores'], l: 'Sincronizadores', c: 'transmision', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['engranajes de caja'], l: 'Engranajes de caja', c: 'transmision', kp: 200000, kt: 150000, mp: 167, mt: 38 },
  { m: ['aceite transmision', 'aceite de transmision', 'aceite de caja', 'atf', 'transmision'], l: 'Aceite de caja / transmisión', c: 'transmision', kp: 40000, kt: 30000, mp: 36, mt: 24, b: ['Mobil', 'Castrol', 'Toyota', 'Honda'] },

  // ══════════════════ 7. ELECTRICIDAD Y ARRANQUE ══════════════════
  { m: ['arrancador', 'motor de arranque', 'starter', 'auto arranque'], l: 'Arrancador', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['bendix'], l: 'Bendix', c: 'electrico', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['automatico de arrancador'], l: 'Automático de arrancador', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['carbones de arrancador', 'carbones'], l: 'Carbones de arrancador', c: 'electrico', kp: 50000, kt: 30000, mp: 42, mt: 8 },
  { m: ['inducido de arrancador'], l: 'Inducido de arrancador', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['solenoide'], l: 'Solenoide', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['alternador', 'alternator', 'dinamo'], l: 'Alternador', c: 'electrico', kp: 120000, kt: 80000, mp: 100, mt: 20, b: ['Denso', 'Bosch', 'Valeo'] },
  { m: ['regulador de voltaje'], l: 'Regulador de voltaje', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['porta carbones'], l: 'Porta carbones', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['bobina', 'bobinas', 'coil pack', 'ignition coil'], l: 'Bobinas de encendido', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13, b: ['Denso', 'NGK', 'Bosch'] },
  { m: ['bujia', 'bujias', 'bujía', 'bujías', 'spark plug'], l: 'Bujías', c: 'bujias', kp: 20000, kt: 15000, mp: 17, mt: 4, b: ['Denso', 'NGK', 'Brisk', 'Champion'], n: 'Rango: 20,000–60,000 km según tipo (cobre, platino, iridio).' },
  { m: ['cable de bujia', 'cables de bujia', 'cable bujia', 'spark plug wire'], l: 'Cables de bujías', c: 'bujias', kp: 60000, kt: 40000, mp: 50, mt: 10 },
  { m: ['distribuidor', 'tapa de distribuidor', 'rotor de distribuidor'], l: 'Distribuidor', c: 'electrico', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['sensor ckp', 'sensor cmp', 'sensor tps', 'sensor map'], l: 'Sensores CKP / CMP / TPS / MAP', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['sensor maf', 'maf', 'flujo de aire', 'mass air flow'], l: 'Sensor MAF', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['sensor oxigeno', 'sensor o2', 'sonda lambda', 'o2 sensor', 'lamda'], l: 'Sensor de oxígeno', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['relay', 'rele', 'relé'], l: 'Relays', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['switch de encendido', 'llave de encendido'], l: 'Switch de encendido', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['bateria', 'batería', 'battery', 'acumulador'], l: 'Batería', c: 'bateria', kp: 40000, kt: 30000, mp: 33, mt: 8, b: ['Yuasa', 'Exide', 'Bosch', 'Varta', 'Panasonic', 'Century'] },

  // ══════════════════ 8. COMBUSTIBLE E INYECCIÓN ══════════════════
  { m: ['bomba de gasolina', 'bomba de combustible', 'bomba combustible', 'fuel pump'], l: 'Bomba de gasolina', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['filtro de gasolina', 'filtro combustible', 'filtro de combustible', 'fuel filter'], l: 'Filtro de combustible', c: 'filtro_combustible', kp: 20000, kt: 15000, mp: 17, mt: 4, b: ['Bosch', 'Mann', 'Toyota'] },
  { m: ['filtro de combustible diesel', 'filtro diesel'], l: 'Filtro de combustible diésel', c: 'filtro_combustible', kp: 15000, kt: 10000, mp: 13, mt: 3, b: ['Bosch', 'Mann', 'Donaldson'] },
  { m: ['inyector', 'inyectores', 'injector', 'inyeccion'], l: 'Inyectores', c: 'electrico', kp: 120000, kt: 80000, mp: 100, mt: 20, n: 'Limpieza de inyectores recomendada cada 40,000 km con combustible peruano.' },
  { m: ['riel de inyectores', 'riel de combustible'], l: 'Riel de inyectores', c: 'electrico', kp: 200000, kt: 150000, mp: 167, mt: 38 },
  { m: ['regulador de presion'], l: 'Regulador de presión', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['cuerpo de aceleracion', 'mariposa', 'throttle body'], l: 'Cuerpo de aceleración', c: 'electrico', kp: 120000, kt: 80000, mp: 100, mt: 20 },
  { m: ['sensor de nivel de combustible', 'flotador de combustible', 'flotador'], l: 'Flotador / sensor de nivel', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['manguera de combustible'], l: 'Mangueras de combustible', c: 'electrico', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['valvula de purga'], l: 'Válvula de purga', c: 'electrico', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['canister'], l: 'Canister', c: 'electrico', kp: 150000, kt: 100000, mp: 125, mt: 25 },

  // ══════════════════ 9. CARROCERÍA E ILUMINACIÓN ══════════════════
  { m: ['faro delantero', 'faro', 'faros'], l: 'Faro delantero', c: 'carroceria', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['stop posterior', 'stop', 'luces traseras'], l: 'Stop posterior', c: 'carroceria', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['neblinero', 'neblineros'], l: 'Neblineros', c: 'carroceria', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['direccional', 'direccionales'], l: 'Direccionales', c: 'carroceria', kp: 80000, kt: 50000, mp: 67, mt: 13 },
  { m: ['manija exterior', 'manija interior', 'manija de puerta'], l: 'Manijas de puerta', c: 'carroceria', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['cerradura de puerta', 'cerradura'], l: 'Cerraduras de puerta', c: 'carroceria', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['bisagra de puerta', 'bisagras'], l: 'Bisagras de puerta', c: 'carroceria', kp: 150000, kt: 100000, mp: 125, mt: 25 },
  { m: ['elevavidrios', 'motor de elevavidrios'], l: 'Elevavidrios', c: 'carroceria', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['motor de elevavidrios'], l: 'Motor de elevavidrios', c: 'carroceria', kp: 100000, kt: 70000, mp: 83, mt: 18 },
  { m: ['guardapolvo de guardafango', 'guardafango'], l: 'Guardapolvo de guardafango', c: 'carroceria', kp: 80000, kt: 50000, mp: 67, mt: 13 },

  // ══════════════════ 10. FILTROS Y MANTENIMIENTO ══════════════════
  { m: ['filtro aceite', 'filtro de aceite', 'oil filter'], l: 'Filtro de aceite', c: 'filtro_aceite', kp: 5000, kt: 5000, mp: 4, mt: 1, b: ['Mann', 'Bosch', 'Toyota', 'Wix', 'Fram'] },
  { m: ['filtro aire', 'filtro de aire', 'air filter'], l: 'Filtro de aire', c: 'filtro_aire', kp: 10000, kt: 7000, mp: 8, mt: 2, b: ['Mann', 'Bosch', 'K&N', 'Toyota'] },
  { m: ['filtro cabina', 'filtro habitaculo', 'filtro polen', 'cabin filter', 'filtro aire habitaculo'], l: 'Filtro de cabina', c: 'filtro_cabina', kp: 10000, kt: 7000, mp: 8, mt: 2, b: ['Mann', 'Bosch', 'Filtron'] },
  { m: ['filtro carbon', 'filtro aire carbon', 'filtro de carbon', 'carbon filter'], l: 'Filtro de aire (carbón)', c: 'filtro_aire_carbon', kp: 10000, kt: 7000, mp: 8, mt: 2 },
  { m: ['aceite', 'oil', 'lubricante', 'aceite motor', 'aceite de motor'], l: 'Aceite de motor', c: 'aceite', kp: 5000, kt: 5000, mp: 4, mt: 1, b: ['Mobil', 'Castrol', 'Shell', 'Petronas', 'Chevron'], n: 'Rango: 5,000–10,000 km según viscosidad y manejo.' },
  { m: ['limpiaparabrisas', 'escobilla', 'escobillas', 'broilla', 'broillas', 'wiper'], l: 'Limpiaparabrisas / escobillas', c: 'otros', kp: 20000, kt: 15000, mp: 17, mt: 4, b: ['Bosch', 'Valeo', 'Denso'] },
  { m: ['plumilla', 'plumillas'], l: 'Plumillas', c: 'otros', kp: 10000, kt: 7000, mp: 8, mt: 2 },
  { m: ['neumatico', 'neumaticos', 'tire', 'llanta', 'llantas', 'cauchos'], l: 'Neumáticos', c: 'otros', kp: 50000, kt: 30000, mp: 42, mt: 8, b: ['Michelin', 'Bridgestone', 'Pirelli', 'Continental', 'Goodyear', 'Maxxis'], n: 'Rotar cada 10,000 km. Profundidad mínima legal: 1.6 mm.' },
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
  priceTiers: PRICE_MAP.get(row.l) ?? { economico: 'S/0', intermedio: 'S/0', premium: 'S/0' },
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
  priceTiers?: { economico: string; intermedio: string; premium: string };
}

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
    priceTiers: def.priceTiers,
  };
}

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