# Thomas Barber

Página de la barbería de Thomas, en Santiago de Chile. El logo está pegado en un espejo real de barbería; al bajar, una tijera lo quiebra. Más abajo, otro espejo mide la cara y dice qué corte pedir, una lección enseña a degradar y la reserva y los cursos se piden ahí mismo.

Hecha por Impulse Studio. HTML, CSS y JavaScript directos: no hay que instalar ni compilar nada.

## Verla en tu computador

Los navegadores no dejan abrir módulos con doble clic, así que hay que servir la carpeta:

```bash
python3 -m http.server 8000
```

Después se abre `http://localhost:8000`. La cámara solo funciona en `localhost` o en una dirección `https`.

## Qué tocar

| Quiero cambiar | Archivo |
| --- | --- |
| WhatsApp, dirección, horario, precios, servicios, cursos y cupos | `js/datos.js` |
| Los 70 cortes y las 12 barbas: nombres, instrucciones, con qué lados combinan | `js/catalogo.js` (borrar una línea saca ese corte de la página) |
| Las reglas que deciden cuál conviene, lo que se le dice a la persona y las seis preguntas | `js/cortes.js` |
| Qué se busca en Google Imágenes para cada corte y cada barba | `FOTOS` y `FOTOS_BARBA`, al final de `js/catalogo.js` |
| Textos | `index.html` |
| Colores, tamaños, espacios | `css/estilo.css` (los colores están arriba, en `:root`), `css/secciones.css`, `css/espejo.css` y `css/cortes.css` |
| En qué momento del scroll pasa cada cosa | `HITOS`, en `js/escena.js` |

**Hoy los precios, la dirección, el horario, las horas ocupadas y los cursos son de ejemplo.** La página lo avisa mientras `datos.js` diga `ejemplo: true`.

## Antes de publicar

- [ ] Thomas aprueba la página y el uso de su logo.
- [ ] Thomas revisa los cortes (`js/catalogo.js`) y las reglas (`js/cortes.js`). Son reglas generales de barbería, no suyas.
- [ ] Thomas dice si hace permanentes, trenzas, twists y dreadlocks. Si no, se borran esas líneas del catálogo. Mientras tanto la página avisa que hay que preguntarle.
- [ ] Completar `js/datos.js` con datos reales y poner `ejemplo: false`.
- [ ] Conectar la reserva (ver abajo). Sin eso, las horas no le llegan a nadie.
- [ ] Quitar la línea `robots` / `noindex` de `index.html`, que hoy evita que Google la muestre.

## Reservas y cupos: qué falta

Lo que se reserva queda guardado solo en el navegador de quien reserva (`localStorage`, clave `thomas-barber`). Thomas no lo recibe y dos personas pueden pedir la misma hora. Todo lo que guarda y lee pasa por `js/agenda.js`: ahí se cambia por una base de datos sin tocar el resto. Con el WhatsApp puesto en `datos.js`, al reservar aparece además un botón para avisarle.

## El espejo que mide

1. `js/rostro.js` encuentra 478 puntos de la cara con MediaPipe Face Landmarker, en la cámara o en una foto. Se descarga recién cuando alguien usa el espejo (16 MB sin comprimir) y corre en su equipo. La imagen no se envía ni se guarda.
2. `js/visagismo.js` endereza la cara, corrige la distancia (una selfie de cerca alarga la cara) y saca 7 medidas.
3. `js/visagismo-datos.js` compara esas medidas con 242 personas y calcula la forma. Es un archivo generado: no se edita a mano.
4. `js/cortes.js` ordena los cortes de `js/catalogo.js`. Cada tipo de cara tiene reglas con peso (altura, frente tapada, lados pegados, ancho, líneas marcadas); se mezclan según cuánto tiene la persona de cada tipo y se les suman sus medidas exactas. Después entran las seis respuestas: tipo de pelo, largo de hoy, cantidad o entradas, estilo, cada cuánto se corta y barba.
5. `js/medidor.js` maneja los pasos: resultado corto, medidas solo si la persona las abre, y la opción de corregir la forma o elegirla sin foto. `js/vidrio.js` pinta las líneas sobre el espejo. De una foto se hacen cinco lecturas y de la cámara 16, y se usa la del medio. Si la segunda forma queda cerca de la primera, la persona elige entre las dos viendo el borde de su cara encima.
6. `js/preguntas.js` hace las seis preguntas, una por pantalla. `js/peluqueria.js` muestra los tres mejores cortes y después todos. `js/hoja.js` es la hoja que se abre al tocar uno.

Precisión medida con 500 fotos clasificadas por expertos, probando siempre con fotos no usadas para ajustar: 69 % acierta la forma exacta y 87 % la tiene entre las dos primeras. Casi todas esas fotos son de mujeres famosas, así que con hombres puede acertar menos. Por eso la persona puede cambiar el resultado. No hay estudios que prueben qué corte le queda mejor a cada cara: esa parte es oficio de barbería, reunido de guías y academias.

## Las fotos de los cortes

La página no trae fotos de cortes. Cada uno tiene un botón que abre Google Imágenes en otra pestaña con lo que dice `FOTOS`, más los lados elegidos (por ejemplo «textured quiff men low taper»). Las búsquedas van en inglés porque salen más fotos y mejores. Si Google cambia su dirección, se arregla en una línea: `google`, en `js/cortes.js`.

La versión de MediaPipe es la 0.10.35 a propósito. Desde la 1.0 manda estadísticas de uso a Google; esta no. Los modelos están separados en `vendor/mediapipe/modelos/*.json`, sin modificar y escritos en base64, porque algunos servicios no publican el paquete original.

## El resto

- `js/espejo.js` calcula el quiebre del espejo de la portada y `js/herramienta.js` dibuja tijera, máquina y navaja.
- `js/escena.js` decide qué se ve según el scroll. Si nadie mueve nada, no se dibuja nada.
- `js/leccion.js` y `js/pelo.js` son la lección de degradado; `js/reserva.js`, `js/cursos.js`, `js/fechas.js` y `js/nodo.js`, la reserva y los cursos.
- `js/pagina.js` une todo.

Si el equipo no tiene WebGL2, o la persona pidió menos movimiento en su sistema, aparece la misma página con imágenes quietas.

`fuentes-3d/` tiene los programas que generaron los modelos y las imágenes. La página no los necesita para funcionar.

## Licencias

- Tipografía Archivo, de Omnibus-Type, licencia SIL Open Font (`fonts/LICENCIA-archivo.txt`).
- MediaPipe, de Google, licencia Apache 2.0 (`vendor/mediapipe/LICENSE.txt`).
- Las medidas de comparación salen de fotos de investigación con licencia CC BY 4.0 (detalle en `js/visagismo-datos.js`). La página no incluye esas fotos.
- `img/cara-ejemplo.webp` es el promedio de varias caras, no una persona: DeBruine (2016), CC BY 4.0.
- El logo es de Thomas Barber.
