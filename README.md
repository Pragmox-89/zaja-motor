<div align="center">

# ⚙️ TORKO

**Tu auto no avisa, Torko sí.**

App de mantenimiento preventivo para conductores en Perú: Torko calcula solo
cuándo toca el próximo servicio de tu auto y te avisa a tiempo.

[![Descargar APK](https://img.shields.io/badge/⬇_Descargar-APK_v1.5-FF6B1A?style=for-the-badge&labelColor=121417)](https://github.com/Pragmox-89/zaja-motor/releases/latest/download/torko-v1.5.0.apk)
[![Todas las versiones](https://img.shields.io/badge/Todas_las_releases-Ver-1E2227?style=for-the-badge&labelColor=121417)](https://github.com/Pragmox-89/zaja-motor/releases)

*Android 8.0+ · 91 MB · Sin registro ni cuentas*

</div>

---

## 🧭 Qué hace TORKO por ti

| Función | Descripción |
|---------|-------------|
| ⚙️ **Plan automático** | Genera 12 mantenimientos (aceite, filtros, frenos, bujías, correa…) con intervalos por **kilómetros y meses**, calculados para tu marca, modelo y año. |
| 🚗 **Tu tipo de uso** | *Particular* (≈1.200 km/mes) o *trabajo* (≈4.000 km/mes): los intervalos de vida útil se ajustan solos — también los meses. |
| 📜 **Historial** | Cada servicio marcado como "Hecho" y cada repuesto que registras queda guardado con fecha, kilometraje y próximo cambio. |
| 💰 **Precios de referencia** | 3 niveles automáticos en soles — **Económico / Intermedio / Premium-OEM** — para cada repuesto. Elige un nivel o escribe el tuyo. |
| ⏱️ **Contadores vivos** | Los kilómetros que recorres (GPS o manual) descuentan solos el "faltan X km" de cada tarea y repuesto. |
| 🔔 **Avisos a tiempo** | Notificaciones cuando un servicio se acerca… y cuando ya quedó vencido. |

## 📲 Cómo instalar

1. Toca el botón naranja **⬇ Descargar APK** de arriba
2. Abre el archivo en tu teléfono y acepta *"instalar apps de origen desconocido"*
3. Registra tu vehículo → Torko genera el plan en segundos

> La app arranca vacía y no pide cuenta ni datos personales: todo se guarda en tu teléfono.

## 🛠️ Tecnología

React Native + Expo (SDK 58) · Expo Router · TypeScript · AsyncStorage · expo-location · expo-notifications · EAS Build

```bash
npm install          # instalar dependencias
npx expo start       # desarrollo
npx tsc --noEmit     # typecheck
npx expo lint        # lint
npx eas build --platform android --profile preview   # APK
```

## 🗺️ Hoja de ruta

- [x] Plan automático con intervalos km + meses
- [x] Historial de mantenimientos y repuestos
- [x] Precios por niveles (S/)
- [x] Seguimiento de kilómetros por GPS
- [x] Notificaciones locales
- [ ] Exportar historial a PDF / WhatsApp
- [ ] Recordatorios por correo
- [ ] Versión iOS

---

<div align="center">

**TORKO** · Desarrollado por [Pragmox Dev](mailto:Pragmox.89@gmail.com) · Lima, Perú
💬 [Escríbenos por WhatsApp](https://wa.me/51918417993)

</div>
