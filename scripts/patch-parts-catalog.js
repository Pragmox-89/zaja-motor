/**
 * Genera partsCatalog.ts completo con:
 *  - intervalKm / severeIntervalKm (ya estaban)
 *  - intervalMonths / severeIntervalMonths (nuevo, de tu tabla)
 *  - priceTiers: { economico, intermedio, premium } (nuevo, de tu tabla de precios)
 *
 * Lee la tabla actual, la expande y escribe el nuevo archivo.
 */

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'src', 'services', 'partsCatalog.ts');

// ─── Helper: parse "S/30–55" → { min: 30, max: 55 } ──────────────────────────
function parsePrice(str) {
  if (!str) return { min: 0, max: 0 };
  const m = str.match(/S\/?\s*(\d+)\s*[–-]\s*(\d+)/);
  if (m) return { min: parseInt(m[1]), max: parseInt(m[2]) };
  const single = str.match(/S\/?\s*(\d+)/);
  if (single) { const v = parseInt(single[1]); return { min: v, max: v }; }
  return { min: 0, max: 0 };
}

// ─── Mapeo: nombre canónico en el catálogo → fila de tu tabla de precios ──────
// Clave = label exacto del catálogo actual
const PRICE_MAP = {
  // 1. SUSPENSIÓN Y DIRECCIÓN
  'Rótulas': { economico: 'S/30–55', intermedio: 'S/60–100', premium: 'S/110–190' },
  'Terminales de dirección': { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–160' },
  'Axiales de dirección': { economico: 'S/30–55', intermedio: 'S/60–100', premium: 'S/110–190' },
  'Trapecios': { economico: 'S/100–170', intermedio: 'S/180–300', premium: 'S/320–550' },
  'Brazos de suspensión': { economico: 'S/90–160', intermedio: 'S/170–280', premium: 'S/300–500' },
  'Bieletas': { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' },
  'Barra estabilizadora': { economico: 'S/120–220', intermedio: 'S/230–380', premium: 'S/400–700' },
  'Bocinas de trapecio': { economico: 'S/15–35', intermedio: 'S/35–65', premium: 'S/70–120' },
  'Bocinas de barra estabilizadora': { economico: 'S/15–30', intermedio: 'S/30–55', premium: 'S/60–100' },
  'Soporte / base de amortiguador': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Amortiguadores': { economico: 'S/100–160', intermedio: 'S/170–280', premium: 'S/300–530' },
  'Espirales': { economico: 'S/70–120', intermedio: 'S/130–210', premium: 'S/230–380' },
  'Cremallera / caja de dirección': { economico: 'S/250–450', intermedio: 'S/480–800', premium: 'S/850–1500' },
  'Bomba hidráulica de dirección': { economico: 'S/150–250', intermedio: 'S/270–450', premium: 'S/480–850' },
  'Depósito de dirección hidráulica': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' },
  'Mangueras de dirección': { economico: 'S/40–90', intermedio: 'S/100–180', premium: 'S/190–350' },
  'Cruceta de dirección': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' },
  'Columna de dirección': { economico: 'S/180–350', intermedio: 'S/380–650', premium: 'S/700–1200' },
  'Muñones de dirección': { economico: 'S/120–220', intermedio: 'S/240–400', premium: 'S/420–750' },
  'Rodamientos de rueda': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–240' },
  'Bocamaza': { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' },
  'Palier': { economico: 'S/140–250', intermedio: 'S/270–450', premium: 'S/480–850' },
  'Homocinéticas': { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–380' },
  'Tricetas': { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' },
  'Guardapolvo de homocinética': { economico: 'S/15–30', intermedio: 'S/35–55', premium: 'S/60–100' },

  // 2. SOPORTES Y BASES
  'Soportes de motor': { economico: 'S/40–75', intermedio: 'S/80–140', premium: 'S/150–280' },
  'Soportes de caja / transmisión': { economico: 'S/40–80', intermedio: 'S/85–150', premium: 'S/160–300' },
  'Soporte de radiador': { economico: 'S/15–35', intermedio: 'S/35–65', premium: 'S/70–120' },
  'Soportes de escape': { economico: 'S/10–25', intermedio: 'S/25–45', premium: 'S/50–85' },
  'Soporte de caja de dirección': { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–160' },
  'Soporte de ventilador': { economico: 'S/20–45', intermedio: 'S/50–85', premium: 'S/90–150' },
  'Soporte de alternador': { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' },
  'Soporte de compresor': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–240' },
  'Soporte de barra estabilizadora': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Soporte de trapecio': { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–130' },

  // 3. FRENOS
  'Pastillas de freno delanteras': { economico: 'S/40–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Pastillas de freno traseras': { economico: 'S/35–60', intermedio: 'S/65–110', premium: 'S/120–200' },
  'Discos de freno delanteros': { economico: 'S/100–170', intermedio: 'S/180–300', premium: 'S/320–550' },
  'Discos de freno traseros': { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/340–580' },
  'Zapatas de freno': { economico: 'S/40–70', intermedio: 'S/75–125', premium: 'S/135–230' },
  'Tambores de freno': { economico: 'S/120–200', intermedio: 'S/210–350', premium: 'S/380–650' },
  'Calipers': { economico: 'S/130–220', intermedio: 'S/230–400', premium: 'S/420–750' },
  'Reparación de caliper': { economico: 'S/20–45', intermedio: 'S/50–85', premium: 'S/90–150' },
  'Bomba de freno': { economico: 'S/80–140', intermedio: 'S/150–250', premium: 'S/270–450' },
  'Bombines de freno': { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–150' },
  'Servofreno': { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' },
  'Depósito de líquido de freno': { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' },
  'Mangueras de freno': { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' },
  'Cable de freno de mano': { economico: 'S/25–50', intermedio: 'S/55–95', premium: 'S/100–180' },
  'Sensores ABS': { economico: 'S/50–100', intermedio: 'S/110–200', premium: 'S/220–450' },
  'Corona ABS': { economico: 'S/25–50', intermedio: 'S/55–95', premium: 'S/100–180' },
  'Válvula compensadora': { economico: 'S/70–130', intermedio: 'S/140–240', premium: 'S/260–450' },
  'Grampas de pastillas': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Pernos de caliper': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–100' },

  // 4. REFRIGERACIÓN
  'Radiador': { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' },
  'Tapa de radiador': { economico: 'S/10–20', intermedio: 'S/25–45', premium: 'S/50–90' },
  'Mangueras de radiador': { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' },
  'Manguera de calefacción': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Manguera de depósito': { economico: 'S/10–25', intermedio: 'S/25–45', premium: 'S/50–85' },
  'Depósito de refrigerante': { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–210' },
  'Bomba de agua': { economico: 'S/70–120', intermedio: 'S/130–220', premium: 'S/240–400' },
  'Termostato': { economico: 'S/20–40', intermedio: 'S/45–80', premium: 'S/90–160' },
  'Carcasa / base de termostato': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' },
  'Electroventilador': { economico: 'S/130–220', intermedio: 'S/230–400', premium: 'S/420–750' },
  'Aspa de ventilador': { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' },
  'Sensor de temperatura': { economico: 'S/20–40', intermedio: 'S/45–80', premium: 'S/90–160' },
  'Refrigerante / anticongelante': { economico: 'S/25–40', intermedio: 'S/45–75', premium: 'S/80–130' },
  'Tapa de depósito': { economico: 'S/10–20', intermedio: 'S/25–40', premium: 'S/45–75' },

  // 5. MOTOR
  'Pistones': { economico: 'S/60–100', intermedio: 'S/110–180', premium: 'S/190–320' },
  'Anillos': { economico: 'S/70–120', intermedio: 'S/130–220', premium: 'S/240–400' },
  'Bielas': { economico: 'S/70–120', intermedio: 'S/130–220', premium: 'S/240–400' },
  'Cigüeñal': { economico: 'S/350–600', intermedio: 'S/650–1000', premium: 'S/1100–1900' },
  'Árbol de levas': { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' },
  'Culata': { economico: 'S/500–850', intermedio: 'S/900–1500', premium: 'S/1600–2800' },
  'Válvulas': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Guías de válvula': { economico: 'S/8–18', intermedio: 'S/20–35', premium: 'S/40–65' },
  'Retenes de válvula': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Metales de bancada': { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' },
  'Metales de biela': { economico: 'S/40–75', intermedio: 'S/80–130', premium: 'S/140–230' },
  'Empaque de culata': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–230' },
  'Juego de empaquetaduras de motor': { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' },
  'Retenes de cigüeñal': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Bomba de aceite': { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' },
  'Polea de cigüeñal': { economico: 'S/80–140', intermedio: 'S/150–250', premium: 'S/270–450' },
  'Volante de motor': { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' },
  'Correa de distribución': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Cadena de distribución': { economico: 'S/90–160', intermedio: 'S/170–280', premium: 'S/300–520' },
  'Tensores de distribución': { economico: 'S/45–85', intermedio: 'S/90–150', premium: 'S/160–280' },
  'Correa de accesorios': { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–150' },
  'Poleas tensora / loca': { economico: 'S/45–80', intermedio: 'S/85–140', premium: 'S/150–260' },

  // 6. EMBRAGUE Y TRANSMISIÓN
  'Kit de embrague (clutch)': { economico: 'S/200–350', intermedio: 'S/380–650', premium: 'S/700–1200' },
  'Disco de embrague': { economico: 'S/100–170', intermedio: 'S/180–300', premium: 'S/320–550' },
  'Plato / prensa de embrague': { economico: 'S/110–180', intermedio: 'S/190–320', premium: 'S/340–580' },
  'Collarín': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Bomba de embrague': { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' },
  'Bombín de embrague': { economico: 'S/40–80', intermedio: 'S/85–140', premium: 'S/150–260' },
  'Horquilla de embrague': { economico: 'S/40–75', intermedio: 'S/80–130', premium: 'S/140–230' },
  'Cable de embrague': { economico: 'S/25–45', intermedio: 'S/50–85', premium: 'S/90–150' },
  'Caja de cambios': { economico: 'S/700–1200', intermedio: 'S/1300–2200', premium: 'S/2400–4500' },
  'Retén de caja': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Selector de cambios': { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' },
  'Varillaje de cambios': { economico: 'S/40–80', intermedio: 'S/85–140', premium: 'S/150–260' },
  'Palier': { economico: 'S/140–250', intermedio: 'S/270–450', premium: 'S/480–850' },
  'Homocinéticas': { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–380' },
  'Tricetas': { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' },
  'Diferencial': { economico: 'S/350–600', intermedio: 'S/650–1100', premium: 'S/1200–2000' },
  'Rodamiento de caja': { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' },
  'Sincronizador': { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' },
  'Engranajes de caja': { economico: 'S/80–150', intermedio: 'S/160–270', premium: 'S/290–500' },

  // 7. ELECTRICIDAD Y ARRANQUE
  'Arrancador': { economico: 'S/180–300', intermedio: 'S/320–520', premium: 'S/550–950' },
  'Bendix': { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' },
  'Automático de arrancador': { economico: 'S/40–75', intermedio: 'S/80–130', premium: 'S/140–240' },
  'Carbones de arrancador': { economico: 'S/15–30', intermedio: 'S/35–55', premium: 'S/60–100' },
  'Inducido de arrancador': { economico: 'S/60–100', intermedio: 'S/110–180', premium: 'S/190–320' },
  'Solenoide': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Alternador': { economico: 'S/220–380', intermedio: 'S/400–650', premium: 'S/700–1200' },
  'Regulador de voltaje': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Porta carbones': { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–130' },
  'Bobinas de encendido': { economico: 'S/35–70', intermedio: 'S/75–140', premium: 'S/150–300' },
  'Bujías': { economico: 'S/25–45', intermedio: 'S/50–90', premium: 'S/100–220' },
  'Cables de bujías': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Distribuidor': { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–600' },
  'Sensores CKP / CMP / TPS / MAP': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' },
  'Sensor MAF': { economico: 'S/70–130', intermedio: 'S/140–250', premium: 'S/270–500' },
  'Sensor de oxígeno': { economico: 'S/60–110', intermedio: 'S/120–220', premium: 'S/240–500' },
  'Relays': { economico: 'S/8–18', intermedio: 'S/20–35', premium: 'S/40–70' },
  'Switch de encendido': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' },
  'Batería': { economico: 'S/180–260', intermedio: 'S/270–380', premium: 'S/390–600' },

  // 8. COMBUSTIBLE E INYECCIÓN
  'Bomba de gasolina': { economico: 'S/50–100', intermedio: 'S/110–200', premium: 'S/220–400' },
  'Filtro de combustible': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Inyectores': { economico: 'S/50–100', intermedio: 'S/110–200', premium: 'S/220–450' },
  'Riel de inyectores': { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–380' },
  'Regulador de presión': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' },
  'Cuerpo de aceleración': { economico: 'S/120–220', intermedio: 'S/230–400', premium: 'S/420–750' },
  'Flotador / sensor de nivel': { economico: 'S/30–60', intermedio: 'S/65–110', premium: 'S/120–200' },
  'Mangueras de combustible': { economico: 'S/10–25', intermedio: 'S/25–45', premium: 'S/50–90' },
  'Válvula de purga': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–240' },
  'Canister': { economico: 'S/70–130', intermedio: 'S/140–240', premium: 'S/260–450' },

  // 9. CARROCERÍA E ILUMINACIÓN
  'Faro delantero': { economico: 'S/100–180', intermedio: 'S/190–320', premium: 'S/350–650' },
  'Stop posterior': { economico: 'S/60–110', intermedio: 'S/120–200', premium: 'S/220–400' },
  'Neblineros': { economico: 'S/35–70', intermedio: 'S/75–130', premium: 'S/140–250' },
  'Direccionales': { economico: 'S/20–40', intermedio: 'S/45–75', premium: 'S/80–140' },
  'Manijas de puerta': { economico: 'S/20–40', intermedio: 'S/45–80', premium: 'S/90–150' },
  'Cerraduras de puerta': { economico: 'S/40–80', intermedio: 'S/85–150', premium: 'S/160–280' },
  'Bisagras de puerta': { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' },
  'Elevavidrios': { economico: 'S/35–65', intermedio: 'S/70–120', premium: 'S/130–220' },
  'Motor de elevavidrios': { economico: 'S/50–90', intermedio: 'S/100–170', premium: 'S/180–300' },
  'Guardapolvo de guardafango': { economico: 'S/25–50', intermedio: 'S/55–90', premium: 'S/100–170' },

  // 10. FILTROS Y MANTENIMIENTO
  'Filtro de aceite': { economico: 'S/12–22', intermedio: 'S/25–40', premium: 'S/45–75' },
  'Filtro de aire': { economico: 'S/15–28', intermedio: 'S/30–50', premium: 'S/55–90' },
  'Filtro de cabina': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Filtro de aire (carbón)': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Filtro de combustible': { economico: 'S/15–30', intermedio: 'S/35–60', premium: 'S/65–110' },
  'Aceite de motor': { economico: 'S/65–100', intermedio: 'S/110–160', premium: 'S/170–280' },
  'Aceite de transmisión': { economico: 'S/25–45', intermedio: 'S/50–80', premium: 'S/90–150' },
  'Líquido de frenos': { economico: 'S/10–18', intermedio: 'S/20–35', premium: 'S/40–70' },
  'Refrigerante / anticongelante': { economico: 'S/25–40', intermedio: 'S/45–75', premium: 'S/80–130' },
  'Limpiaparabrisas / escobillas': { economico: 'S/20–35', intermedio: 'S/40–70', premium: 'S/75–140' },
  'Plumillas': { economico: 'S/10–20', intermedio: 'S/25–40', premium: 'S/45–80' },
};

// ─── Fallback genérico si no hay match ───────────────────────────────────────
function getPriceTiers(label) {
  const exact = PRICE_MAP[label];
  if (exact) return exact;
  // Intenta match parcial
  for (const [key, val] of Object.entries(PRICE_MAP)) {
    if (label.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(label.toLowerCase())) {
      return val;
    }
  }
  return { economico: 'S/0', intermedio: 'S/0', premium: 'S/0' };
}

// ─── Lee el catálogo actual y lo expande ────────────────────────────────────
const CATALOG_FILE = path.join(__dirname, '..', 'src', 'services', 'partsCatalog.ts');
const src = fs.readFileSync(CATALOG_FILE, 'utf8');

// Extraer el array PARTS_CATALOG
const match = src.match(/export const PARTS_CATALOG: PartDefinition\[\] = (\[[\s\S]*?\]);/);
if (!match) {
  console.error('No se encontró PARTS_CATALOG');
  process.exit(1);
}

let catalog = eval('(' + match[1] + ')');

// Expandir cada entrada
catalog = catalog.map(def => {
  const tiers = getPriceTiers(def.label);
  return {
    ...def,
    priceTiers: {
      economico: tiers.economico,
      intermedio: tiers.intermedio,
      premium: tiers.premium,
    },
  };
});

// Generar el nuevo archivo
function formatTiers(t) {
  return `    priceTiers: { economico: '${t.economico}', intermedio: '${t.intermedio}', premium: '${t.premium}' },`;
}

function formatDef(d) {
  return `  {
    match: [${d.match.map(m => `'${m}'`).join(', ')}],
    label: '${d.label}',
    category: '${d.category}',
    intervalKm: ${d.intervalKm},
    intervalMonths: ${d.intervalMonths},
    severeIntervalKm: ${d.severeIntervalKm ?? d.intervalKm},
    severeIntervalMonths: ${d.severeIntervalMonths ?? d.intervalMonths},
    brands: [${(d.brands ?? []).map(b => `'${b}'`).join(', ')}],
    notes: ${d.notes ? `'${d.notes.replace(/'/g, "\\'")}'` : 'undefined'},
    ${formatTiers(d.priceTiers ?? { economico: 'S/0', intermedio: 'S/0', premium: 'S/0' })}
  }`;
}

const newCatalog = catalog.map(formatDef).join(',\n');

const newFile = `/**
 * Catálogo de repuestos — mercado peruano.
 *
 * Valores de vida útil estimada por tipo de uso:
 *  - Uso particular: 1,200 km/mes particular · 4,000 km/mes trabajo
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

export const PARTS_CATALOG: PartDefinition[] = [
${newCatalog}
];

// ============================================================================
// MATCHING INTELIGENTE
// ============================================================================

export function normalizeText(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '')
    .replace(/[^a-z0-9\\s]/g, ' ')
    .replace(/\\s+/g, ' ')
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

`;

fs.writeFileSync(CATALOG_FILE, newFile, 'utf8');
console.log('✅ partsCatalog.ts regenerado con priceTiers + intervalMonths');