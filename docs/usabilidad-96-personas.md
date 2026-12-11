# NURVIA: prueba de usabilidad con 96 personas simuladas

Fecha: 11 dic 2026.

> **Aviso.** No son personas reales. Son 96 perfiles simulados: varían en edad, manejo de tecnología, situación económica y condición física. Cada perfil se cruzó con fallos que sí se midieron en la app:
> - Auditoría automática **axe-core** en 7 pantallas y 4 tamaños: teléfono de 320 px, teléfono de 390 px, zoom al 200 % y PC.
> - Medición de letras y botones.
> - Recorridos de tareas con Playwright.
>
> Los puntajes (0–100) son un modelo con gravedad × afectados. Sirven para ordenar prioridades, no para predecir ventas ni retención. Para eso hacen falta al menos 5 personas reales.

## 1. Conclusión accionable

- **Puntaje medio**: de 14 a 79. Ningún perfil queda con un bloqueo grave conocido; antes lo tenían los 96.
- **El mayor bloqueo no era de diseño.** Una persona que abría la app por primera vez veía la configuración de Kevin:
  - «Banco Guayaquil», «Diezmo» y el gasto fijo «Claude $23».
  - Fuentes de ingreso con nombres reales: Tania, Yomaira, Paola, Papi y Kleber.
  - La «Cuenta de mami».

  Esos nombres además viajaban en el código público de GitHub Pages. **Ya se cambió** por una configuración genérica. Los datos de Kevin no se tocaron.
- **Los que siguen peor**:
  - Mayores de 80 años: 65 puntos.
  - Personas con poca tecnología: 66.
  - Jubilados: 70.
  - Personas que desconfían de la tecnología: 70.

  El motivo ya no es visual. Es la **jerga** y la **falta de una guía inicial**.
- **Decisión pendiente para Kevin**: ¿NURVIA es tu herramienta personal o un producto para otros?
  - Si es personal, lo que queda abierto pesa poco. Sigue usándola.
  - Si es un producto, los dos siguientes pasos obligatorios son una bienvenida guiada y lenguaje sin jerga. La sincronización con token de GitHub no sirve para el público.

## 2. Diagnóstico

### Qué se midió antes y después

| Métrica | Antes | Después |
|---|---|---|
| Fallos de accesibilidad axe (7 vistas × 4 tamaños) | 198 (192 de contraste) | **0** |
| Textos de menos de 12 px | 28 | **0** |
| Botones de menos de 44 px (teléfono 390 px) | 61 | 22 (todos de 36–40 px, sobre el mínimo WCAG 2.2 de 24 px) |
| Scroll lateral | Inicio a 390 px y PC | **ninguno** (también a 320 px y zoom 200 %) |
| Registrar gasto en el teléfono | Teclado no aparecía: escribir no hacía nada | El campo «Monto» recibe el foco solo; 5 toques |
| Foco con teclado | Quedaba tapado por la barra inferior | Visible siempre |
| Borrar | Inmediato | Pide confirmación |
| Usuario nuevo | Veía datos y nombres de Kevin | Configuración genérica: Cuenta principal, Efectivo, Fondo de emergencia |

### Problemas por % de perfiles afectados

| Problema | Afecta | Gravedad | Estado |
|---|---|---|---|
| Configuración de Kevin para usuarios nuevos | 100 % | Alta | Resuelto |
| Borrar sin confirmar | 100 % | Media | Resuelto |
| Teclado no salía al registrar gasto (teléfono) | 93 % | Alta | Resuelto |
| Scroll lateral en Inicio | 93 % | Media | Resuelto |
| Contraste bajo | 65 % | Alta | Resuelto |
| Jerga: «Págate primero», «Patrimonio», «Periodo 5 dic–4 ene», «Entre cuentas», «Ajuste de saldo» | 61 % | Media | Parcial |
| Letra pequeña | 54 % | Media | Resuelto |
| No explica dónde se guardan los datos | 47 % | Media | Parcial |
| Íconos de arriba sin texto (teléfono) | 46 % | Baja | Abierto |
| Botones pequeños | 44 % | Media | Parcial |
| Sin recorrido de bienvenida | 39 % | Media | Abierto |
| Solo modo oscuro | 33 % | Baja | Abierto |
| Sincronizar exige token de GitHub | 27 % | Media | Abierto |
| Registrar gasto en 5–6 toques | 24 % | Baja | Parcial (montos rápidos $1–$20) |
| Foco tapado por la barra | 17 % | Media | Resuelto |
| No maneja inversiones ni varias monedas | 15 % | Media | Abierto |
| Lector de pantalla: encabezados y roles | 9 % | Alta | Resuelto |
| Sin plan para salir de deudas | 7 % | Media | Abierto |

### Puntaje por segmento (antes → después)

**Edad**

| Segmento | Puntaje |
|---|---|
| 18–24 | 22 → 83 |
| 25–34 | 29 → 89 |
| 35–49 | 28 → 88 |
| 50–64 | 8 → 82 |
| 65–79 | 0 → 71 |
| 80+ | 0 → 65 |

**Tecnología**

| Segmento | Puntaje |
|---|---|
| Baja | 0 → 66 |
| Media | 18 → 83 |
| Alta | 24 → 89 |

**Situación económica**

| Segmento | Puntaje |
|---|---|
| Sueldo bajo | 31 → 91 |
| Estudiante | 13 → 84 |
| Sueldo medio | 12 → 80 |
| Freelance | 17 → 79 |
| Endeudado | 6 → 78 |
| Inversionista | 21 → 76 |
| Jubilado | 0 → 70 |

**Condición**

| Segmento | Puntaje |
|---|---|
| Solo PC | 37 → 90 |
| Teléfono 320 px | 36 → 88 |
| Temblor | 19 → 85 |
| Daltonismo | 13 → 83 |
| Lector de pantalla | 8 → 83 |
| Bajo el sol | 10 → 79 |
| Apurado | 12 → 78 |
| Ninguna | 21 → 76 |
| Quisquilloso | 3 → 73 |
| Baja visión | 2 → 71 |
| Desconfiado | 9 → 70 |

### Lectura psicológica por perfil

- **Viejito sin tecnología.** Ya puede leer y tocar los botones. Se pierde con palabras como «Patrimonio» o «Periodo 5 dic–4 ene». Si no entiende la primera pantalla, cierra la app y no vuelve. Su sesgo es el miedo a «dañar algo»: la confirmación al borrar le baja ese miedo.
- **Quisquilloso.** Busca incoherencias. Antes veía «Claude $23» siendo nuevo y concluía «app de otro, abandonada». Ahora su crítica pasa a «¿dónde están mis datos?» y al modo oscuro obligatorio.
- **Apurado.** Quiere registrar un gasto en menos de 5 segundos. Los montos rápidos ayudan, pero 5 toques siguen siendo muchos frente a una nota de voz.
- **Desconfiado.** Pregunta «¿quién ve mi plata?». La respuesta «se guarda en este dispositivo» está en el menú de sincronización, pero no en la primera pantalla.
- **Inversionista.** La app le queda corta: no maneja acciones, cripto ni varias monedas. No es su público, y forzarlo diluye el producto.
- **Endeudado.** Ve «Por pagar» en rojo, lo que es correcto, pero no tiene un plan de qué deuda pagar primero.

## 3. Plan táctico

### Ruta A: rápida y visible (1–2 días, solo si NURVIA será para otros)

1. **Bienvenida de 3 pantallas.** Preguntar:
   - ¿Cómo se llama tu banco?
   - ¿Cuánto tienes hoy?
   - ¿Qué día te pagan?

   Con eso se crean las cuentas y el día de inicio de mes.
2. **Lenguaje simple.** «Patrimonio» → «Todo tu dinero». «Periodo» → «Este mes». «Entre cuentas» → «Mover dinero». «Ajuste de saldo» → «Corregir saldo».
3. **Una línea fija en Inicio**: «Tus datos se guardan solo en este teléfono».

### Ruta B: lenta y sigilosa

- Probar con **5 personas reales** de los segmentos débiles (2 mayores de 65, 1 con poca tecnología, 1 desconfiado, 1 apurado). Usar una tarea cronometrada: «registra que gastaste $5 en comida».
- Si 4 de 5 lo logran en menos de 60 s sin ayuda, se valida este modelo.

### Ruta C: repliegue táctico

- Declarar NURVIA como herramienta personal de Kevin y no invertir en onboarding ni en sincronización pública. Hoy cuesta cero y ya está pulida para su uso.

### Respaldos

- **Respaldo 1.** Si la bienvenida no funciona: crear una plantilla de ejemplo que se borra con un toque.
- **Respaldo 2.** Si la jerga persiste: agregar un ícono «?» junto a cada término con una explicación de una línea.
- **Si todo falla**: mantener el uso personal, que funciona, y no gastar más horas en público general.

### Riesgos

| Riesgo | Probabilidad / coste |
|---|---|
| Éxito de la Ruta A | Alto (~80 %), coste bajo |
| Reputacional | Bajo. Ya no se filtran nombres de terceros. |
| Legal | Si se abre al público y se guardan datos financieros en servidores, haría falta una política de privacidad. Hoy no aplica: todo queda en el dispositivo y en el repo privado de Kevin. |

### Métricas a seguir

- Tiempo de primer gasto registrado: menos de 60 s.
- % de personas que terminan la bienvenida: más del 80 %.
- Fallos de axe: mantener 0 en cada cambio.
- Botones de menos de 44 px: bajar de 22 a 0.
