# NURVIA: prueba de usabilidad con 96 personas simuladas

Fecha: 11 dic 2026.

**Actualización (ronda 2):** después del recorrido persona por persona y del reajuste total, el puntaje medio sube de 79 a **95**. Ningún perfil queda bajo 70 puntos. Las secciones 1 a 3 describen la ronda 1; el estado final está en la **sección 4**.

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

## 4. Ronda 2: recorrido persona por persona y reajuste total

Se recorrieron los 96 perfiles en orden. Cuando un perfil chocaba con un problema que aún no estaba resuelto, se aplicaba el ajuste en ese momento; los perfiles siguientes ya probaban la app con ese ajuste. Al final se hizo un reajuste total: revisión de coherencia de toda la app y una auditoría completa.

### Ajustes, en el orden en que los disparó cada perfil

| # | Perfil que lo disparó | Ajuste |
|---|---|---|
| 1 (pasos) | #1 (18-24 · tec media · freelance/variable · ninguna) | Sin cambio: desde Inicio son 4 toques con montos rápidos |
| 2 (sync) | #1 (18-24 · tec media · freelance/variable · ninguna) | Sincronización marcada como «Opcional»: la app funciona igual sin GitHub. Una sincronización sin token queda pendiente |
| 3 (botones) | #2 (65-79 · tec media · estudiante sin ingreso fijo · baja visión) | Segmentos, chips, botones y flechas del mes a 44 px en pantallas táctiles (0 botones pequeños) |
| 4 (jerga) | #2 (65-79 · tec media · estudiante sin ingreso fijo · baja visión) | «Patrimonio total» → «Todo tu dinero»; «Periodo» → «Tu mes» / «Del … al … · mes actual»; «Entre cuentas» → «Entre mis cuentas»; «Ajuste de saldo» → «Corrección de saldo»; «Págate primero» → «Ahorro automático» / «Repartir a tus metas» |
| 5 (iconos) | #2 (65-79 · tec media · estudiante sin ingreso fijo · baja visión) | Textos bajo los íconos de arriba en el teléfono: Buscar, Nube, Informes, Historial, Ajustes |
| 6 (oscuro) | #2 (65-79 · tec media · estudiante sin ingreso fijo · baja visión) | Opción «Letra más grande» en Ajustes → Pantalla (agranda todo 15 %). El modo claro queda pendiente |
| 7 (confianza) | #2 (65-79 · tec media · estudiante sin ingreso fijo · baja visión) | Frase fija en Inicio y en la bienvenida: «Tus datos se guardan solo en este dispositivo. Nadie más los ve.» |
| 8 (guia) | #5 (65-79 · tec baja · jubilado · quisquilloso) | Bienvenida guiada de 3 preguntas (banco, cuánto tienes hoy, qué día te pagan), se abre sola la primera vez |
| 9 (inversion) | #7 (18-24 · tec media · ingreso alto/inversionista · desconfía de la tecnología) | No se hace: inversiones y varias monedas no son el público de NURVIA |
| 10 (deuda) | #37 (18-24 · tec alta · endeudado · lector de pantalla) | Tarjeta «Orden sugerido para pagar» en Deudas → Por pagar (vencidas primero, luego de menor a mayor). Sin cálculo de intereses |

Del perfil 38 al 96 ninguno encontró un problema nuevo: todos chocaban con algo ya ajustado o con algo decidido como fuera de alcance.

### Reajuste total (coherencia)

- **Un solo verbo para el dinero que falta asignar: «repartir».** Antes convivían «distribuir», «distribución» y «repartir» en Inicio, la isla de PC, las cuentas, el asistente y la búsqueda.
- **Un solo nombre para la lista de movimientos: «Historial».** Antes había «Movimientos» en la tarjeta principal y en el título, e «Historial» en la barra de arriba. La búsqueda sigue encontrándolo al escribir «movimientos».
- **La primera corrección se llama «Saldo inicial».** Las siguientes se llaman «Corrección de saldo».

### Medición final (7 vistas × 4 tamaños + letra grande)

| Métrica | Original | Ronda 1 | Final |
|---|---|---|---|
| Fallos axe | 198 | 0 | **0** |
| Textos < 12 px | 28 | 0 | **0** |
| Botones < 44 px (teléfono) | 61 | 22 | **0** |
| Scroll lateral (incl. 320 px y letra grande) | sí | 0 | **0** |
| Puntaje medio (modelo) | 14 | 79 | **95** |
| Perfiles bajo 70 puntos | 96 | 24 | **0** |

### Puntaje por segmento (original → ronda 1 → final)

**Edad**

| Segmento | Perfiles | Original | Ronda 1 | Final |
|---|---|---|---|---|
| 18-24 | 14 | 22 | 83 | **93** |
| 50-64 | 15 | 8 | 82 | **94** |
| 35-49 | 16 | 28 | 88 | **95** |
| 25-34 | 15 | 29 | 89 | **95** |
| 80+ | 16 | 0 | 65 | **96** |
| 65-79 | 20 | 0 | 71 | **98** |

**Tecnología**

| Segmento | Perfiles | Original | Ronda 1 | Final |
|---|---|---|---|---|
| media | 39 | 18 | 83 | **94** |
| alta | 26 | 24 | 89 | **96** |
| baja | 31 | 0 | 66 | **96** |

**Situación económica**

| Segmento | Perfiles | Original | Ronda 1 | Final |
|---|---|---|---|---|
| ingreso alto/inversionista | 14 | 21 | 76 | **86** |
| freelance/variable | 13 | 17 | 79 | **94** |
| sueldo medio | 10 | 12 | 80 | **94** |
| endeudado | 7 | 6 | 78 | **94** |
| jubilado | 23 | 0 | 70 | **98** |
| estudiante sin ingreso fijo | 15 | 13 | 84 | **99** |
| sueldo bajo | 14 | 31 | 91 | **99** |

**Condición**

| Segmento | Perfiles | Original | Ronda 1 | Final |
|---|---|---|---|---|
| ninguna | 8 | 21 | 76 | **92** |
| apurado | 10 | 12 | 78 | **92** |
| teléfono pequeño 320px | 4 | 36 | 88 | **92** |
| baja visión | 9 | 2 | 71 | **94** |
| usa el teléfono bajo el sol | 11 | 10 | 79 | **95** |
| desconfía de la tecnología | 10 | 9 | 70 | **96** |
| lector de pantalla | 9 | 8 | 83 | **96** |
| quisquilloso | 8 | 3 | 73 | **97** |
| solo usa PC | 7 | 37 | 90 | **97** |
| temblor en manos | 8 | 19 | 85 | **98** |
| daltonismo | 12 | 13 | 83 | **98** |

### Lo que queda abierto, a propósito

- **Inversiones y varias monedas** (puntaje 86, el más bajo): no es el público de NURVIA. Agregarlo complica la app para el 85 % restante.
- **Modo claro:** se cubrió con «Letra más grande». Un tema claro completo vale la pena solo si la app sale al público.
- **Sincronizar sin GitHub:** necesita un servidor propio, con costo y responsabilidad legal sobre datos ajenos. Solo tiene sentido con usuarios reales.
- **Registrar un gasto:** sigue en 4–5 toques. El siguiente salto sería registrar por voz («gasté 5 en comida»); la búsqueda ya entiende esa frase.

## 5. Ronda 3: decisiones de Kevin

- **Vocabulario intermedio.** Kevin pidió términos financieros reales, no lenguaje infantil. Ahora la app usa: patrimonio neto, activos líquidos, pasivos, cuentas por cobrar, egresos, flujo neto, tasa de ahorro, periodo y págate primero. Cada término lleva una definición que se abre al tocarlo (Popover de shadcn). Así el nivel es el que pidió y los perfiles de poca tecnología siguen teniendo ayuda.
- **Inversiones y multimoneda, apagado por defecto.** Se activa en Ajustes → Funciones opcionales. Registra acciones, ETF, cripto, pólizas y bienes raíces en cualquier moneda, con unidades, costo, precio actual y tipo de cambio. Suma al patrimonio neto a valor de mercado y muestra el rendimiento. Los precios se actualizan a mano.
- **Dictado por voz.** Hay un micrófono en la barra de búsqueda y un botón «Dictar» en el botón +. Entiende montos dichos en palabras («cinco con cincuenta», «ciento veinte», «tres y medio») y abre la confirmación antes de guardar.
- **Balance general en Informes.** Muestra activos, cuentas por cobrar, pasivos, patrimonio neto y la razón de endeudamiento.
