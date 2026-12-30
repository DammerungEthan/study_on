// Prueba de humo (`npm run smoke:linux`): recorre la app real con un perfil temporal.
// `estado` son funciones porque esos valores cambian mientras corre la prueba.
async function ejecutarPruebaDeHumo({ app, BrowserWindow, fs, path, ventana, carpetaSmoke, carpetaAplicacion, estado }) {
  const carpetaCapturas = path.join(carpetaSmoke, 'capturas');
  await fs.promises.mkdir(carpetaCapturas, { recursive: true, mode: 0o700 });
  if (process.platform === 'linux') await fs.promises.chmod(carpetaCapturas, 0o700);
  const guardarCaptura = async (nombre, ventanaCapturada = ventana) => {
    const imagen = await ventanaCapturada.webContents.capturePage();
    await fs.promises.writeFile(path.join(carpetaCapturas, `${nombre}.png`), imagen.toPNG(), { mode: 0o600 });
  };
  let textoVisible = '';
  let navegacionLista = false;
  for (let intento = 0; intento < 60 && !navegacionLista; intento++) {
    await new Promise(resolve => setTimeout(resolve, 500));
    const estadoVista = await ventana.webContents.executeJavaScript(`(() => ({ texto: document.body?.innerText || '', navegacion: ['Inicio', 'Calendario', 'Universidad', 'Proyectos'].every(nombre => [...document.querySelectorAll('[data-study-list-row][role="button"]')].some(fila => fila.textContent.trim() === nombre)) }))()`).catch(() => ({ texto: '', navegacion: false }));
    textoVisible = estadoVista.texto;
    navegacionLista = estadoVista.navegacion;
  }
  if (!navegacionLista || textoVisible.includes('No se pudo mostrar Study On') || estado.huboError()) {
    console.error('Smoke test: Study On cargó la ventana, pero no presentó contenido visible.');
    process.exitCode = 1;
  } else {
      ventana.showInactive();
      await new Promise(resolve => setTimeout(resolve, 300));
      await ventana.webContents.executeJavaScript(`[...document.querySelectorAll('[data-study-list-row][role="button"]')].find(x => x.textContent.trim() === 'Inicio')?.click()`);
      await new Promise(resolve => setTimeout(resolve, 500));
      await guardarCaptura('inicio');
      const ipcDisponible = await ventana.webContents.executeJavaScript(
        'typeof window.electronAPI?.katexCss === "function" ? window.electronAPI.katexCss().then(css => typeof css === "string" ? "ok" : "respuesta inválida") : "preload no disponible"'
      ).catch(() => 'IPC falló.');
      if (ipcDisponible !== 'ok') {
        console.error(`Smoke test: ${ipcDisponible}.`);
        process.exitCode = 1;
      }
    for (const pagina of ['Calendario', 'Universidad', 'Proyectos', 'Inicio']) {
        if (process.exitCode === 1) break;
      const estado = await ventana.webContents.executeJavaScript(`(() => { const b = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(x => x.textContent.trim() === ${JSON.stringify(pagina)}); if (!b) return 'falta botón ${pagina}'; b.click(); return 'ok'; })()`);
      if (estado !== 'ok') { console.error(`Smoke test: ${estado}.`); process.exitCode = 1; break; }
      await new Promise(resolve => setTimeout(resolve, 500));
      const seleccionada = await ventana.webContents.executeJavaScript(`document.querySelector('[data-study-active-page="${pagina.toLowerCase()}"]') !== null`);
      if (!seleccionada) { console.error(`Smoke test: no se seleccionó la pestaña ${pagina}.`); process.exitCode = 1; break; }
      await guardarCaptura(pagina.toLowerCase());
    }
    for (const [tecla, pagina] of [['1', 'inicio'], ['2', 'calendario'], ['3', 'apuntes'], ['4', 'mazos'], ['5', 'universidad'], ['6', 'proyectos'], ['1', 'inicio']]) {
      if (process.exitCode === 1) break;
      await ventana.webContents.executeJavaScript(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(tecla)}, code: ${JSON.stringify(`Digit${tecla}`)}, ctrlKey: true, bubbles: true }));`);
      await new Promise(resolve => setTimeout(resolve, 180));
      const activa = await ventana.webContents.executeJavaScript(`document.querySelector('[data-study-active-page="${pagina}"]') !== null`);
      if (!activa) { console.error(`Smoke test: Ctrl+${tecla} no abrió ${pagina}.`); process.exitCode = 1; break; }
    }
    if (process.exitCode !== 1) {
      ventana.setSize(800, 600);
      await new Promise(resolve => setTimeout(resolve, 500));
      for (const pagina of ['Inicio', 'Calendario', 'Universidad', 'Proyectos']) {
        const seleccionada = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(fila => fila.textContent.trim() === ${JSON.stringify(pagina)}); boton?.click(); return Boolean(boton); })()`);
        await new Promise(resolve => setTimeout(resolve, 500));
        const vistaActiva = await ventana.webContents.executeJavaScript(`document.querySelector('[data-study-active-page="${pagina.toLowerCase()}"]') !== null`);
        if (!seleccionada || !vistaActiva) {
          console.error(`Smoke test: no se pudo capturar ${pagina} en ventana compacta.`);
          process.exitCode = 1;
          break;
        }
        await guardarCaptura(`compacto-${pagina.toLowerCase()}`);
      }
      ventana.setSize(1366, 768);
    }
    if (process.exitCode !== 1) {
      const abrirCalendario = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(fila => fila.textContent.trim() === 'Calendario'); boton?.click(); return Boolean(boton); })()`);
      await new Promise(resolve => setTimeout(resolve, 350));
      const abrirAgenda = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Agenda'); boton?.click(); return Boolean(boton); })()`);
      await new Promise(resolve => setTimeout(resolve, 300));
      const agregarEvento = await ventana.webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label^="Agregar evento el "]'); boton?.click(); return Boolean(boton); })()`);
      await new Promise(resolve => setTimeout(resolve, 200));
      const eventoCreado = await ventana.webContents.executeJavaScript(`(() => {
        const set = (selector, valor) => {
          const input = document.querySelector(selector);
          if (!input) return false;
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(input, valor);
          input.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        };
        const porTexto = texto => [...document.querySelectorAll('[role="radio"], [role="button"]')].find(item => item.textContent.trim() === texto);
        const titulo = set('input[placeholder="Ej. Estudiar cálculo"]', 'Evento smoke');
        const diario = porTexto('Diaria'); diario?.click();
        const colores = [...document.querySelectorAll('[role="radio"][aria-label^="Color "]')];
        const color = colores[1]?.getAttribute('aria-label') || '';
        colores[1]?.click();
        return { titulo, diario: Boolean(diario), color };
      })()`);
      await new Promise(resolve => setTimeout(resolve, 180));
      const cantidadPuesta = await ventana.webContents.executeJavaScript(`(() => { const input = [...document.querySelectorAll('input')].find(item => item.inputMode === 'numeric'); if (!input) return false; const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; setter.call(input, '2'); input.dispatchEvent(new Event('input', { bubbles: true })); return input.value === '2'; })()`);
      const guardarEvento = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Guardar evento'); boton?.click(); return Boolean(boton); })()`);
      await new Promise(resolve => setTimeout(resolve, 500));
      const diagnosticoEvento = await ventana.webContents.executeJavaScript(`(() => ({ texto: (document.body?.innerText || '').slice(-900), inputs: [...document.querySelectorAll('input')].map(item => ({ placeholder: item.placeholder, type: item.type, inputMode: item.inputMode, value: item.value, aria: item.getAttribute('aria-label') })), botones: [...document.querySelectorAll('[role="button"]')].map(item => item.textContent.trim()).filter(Boolean).slice(-18) }))()`);
      const cantidadOcurrencias = await ventana.webContents.executeJavaScript(`(() => [...document.querySelectorAll('*')].filter(item => item.textContent.trim() === 'Evento smoke').length)()`);
      const ocurrencias = cantidadOcurrencias;
      let cambioColorEvento = false;
      let ocurrenciasConColor = 0;
      let borrarUnaOcurrencia = false;
      let diagnosticoCambio = null;
      if (ocurrencias === 2 && eventoCreado?.color) {
        const abrirPrimeraOcurrencia = await ventana.webContents.executeJavaScript(`(() => { const etiqueta = [...document.querySelectorAll('*')].find(item => item.textContent.trim() === 'Evento smoke'); const fila = etiqueta?.parentElement; fila?.click(); return Boolean(fila); })()`);
        await new Promise(resolve => setTimeout(resolve, 180));
        const alcanceSolo = await ventana.webContents.executeJavaScript(`(() => {
          const solo = [...document.querySelectorAll('[role="radio"], [role="button"]')].find(item => item.textContent.trim() === 'Solo este evento');
          solo?.click(); return Boolean(solo);
        })()`);
        await new Promise(resolve => setTimeout(resolve, 100));
        const cambio = await ventana.webContents.executeJavaScript(`(() => {
          const radios = [...document.querySelectorAll('[role="radio"][aria-label^="Color "]')];
          const otra = radios.find(item => item.getAttribute('aria-label') !== ${JSON.stringify(eventoCreado.color)});
          otra?.click();
          return { color: otra?.getAttribute('aria-label') || '' };
        })()`);
        await new Promise(resolve => setTimeout(resolve, 100));
        const guardarColor = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Guardar evento'); boton?.click(); return Boolean(boton); })()`);
        await new Promise(resolve => setTimeout(resolve, 350));
        ocurrenciasConColor = await ventana.webContents.executeJavaScript(`(() => [...document.querySelectorAll('*')].filter(item => item.textContent.trim() === 'Evento smoke').length)()`);
        const abrirEventoEditado = await ventana.webContents.executeJavaScript(`(() => { const etiqueta = [...document.querySelectorAll('*')].find(item => item.textContent.trim() === 'Evento smoke'); const fila = etiqueta?.parentElement; fila?.click(); return Boolean(fila); })()`);
        await new Promise(resolve => setTimeout(resolve, 150));
        const estadoColor = await ventana.webContents.executeJavaScript(`(() => { const item = document.querySelector('[role="radio"][aria-label="${String(cambio.color).replace(/"/g, '\\"')}"]'); return { encontrado: Boolean(item), checked: item?.getAttribute('aria-checked'), selected: item?.getAttribute('aria-selected'), borderWidth: item ? getComputedStyle(item).borderWidth : null, label: item?.getAttribute('aria-label') }; })()`).catch(() => null);
        const colorPersistido = estadoColor?.checked === 'true' || estadoColor?.selected === 'true' || estadoColor?.borderWidth === '3px';
        const cerrarEditor = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Cancelar'); boton?.click(); return Boolean(boton); })()`);
        await new Promise(resolve => setTimeout(resolve, 150));
        const abrirParaBorrar = await ventana.webContents.executeJavaScript(`(() => { const etiqueta = [...document.querySelectorAll('*')].find(item => item.textContent.trim() === 'Evento smoke'); const fila = etiqueta?.parentElement; fila?.click(); return Boolean(fila); })()`);
        await new Promise(resolve => setTimeout(resolve, 150));
        const elegirUna = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="radio"], [role="button"]')].find(item => item.textContent.trim() === 'Solo este evento'); boton?.click(); return Boolean(boton); })()`);
        const solicitarBorrado = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Eliminar evento'); boton?.click(); return Boolean(boton); })()`);
        await new Promise(resolve => setTimeout(resolve, 100));
        const confirmarBorrado = await ventana.webContents.executeJavaScript(`(() => { const botones = [...document.querySelectorAll('[role="button"]')].filter(item => item.textContent.trim() === 'Eliminar evento'); const boton = botones.at(-1); if (!boton) return false; boton.click(); return true; })()`);
        await new Promise(resolve => setTimeout(resolve, 400));
        const ocurrenciasRestantes = await ventana.webContents.executeJavaScript(`(() => [...document.querySelectorAll('*')].filter(item => item.textContent.trim() === 'Evento smoke').length)()`);
        await ventana.webContents.executeJavaScript(`[...document.querySelectorAll('[data-study-list-row][role="button"]')].find(item => item.textContent.trim() === 'Inicio')?.click()`);
        await new Promise(resolve => setTimeout(resolve, 300));
        await ventana.webContents.executeJavaScript(`[...document.querySelectorAll('[data-study-list-row][role="button"]')].find(item => item.textContent.trim() === 'Calendario')?.click()`);
        await new Promise(resolve => setTimeout(resolve, 350));
        const volverAAgenda = await ventana.webContents.executeJavaScript(`(() => { if (document.body?.innerText.includes('Agenda semanal')) return true; const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Agenda'); boton?.click(); return Boolean(boton); })()`);
        await new Promise(resolve => setTimeout(resolve, 300));
        const ocurrenciasTrasNavegar = await ventana.webContents.executeJavaScript(`(() => [...document.querySelectorAll('*')].filter(item => item.textContent.trim() === 'Evento smoke').length)()`);
        cambioColorEvento = Boolean(abrirPrimeraOcurrencia && alcanceSolo && guardarColor && abrirEventoEditado && colorPersistido && cerrarEditor);
        borrarUnaOcurrencia = Boolean(elegirUna && solicitarBorrado && confirmarBorrado && ocurrenciasRestantes === 1 && volverAAgenda && ocurrenciasTrasNavegar === 1);
        diagnosticoCambio = { abrirPrimeraOcurrencia, alcanceSolo, cambio, guardarColor, abrirEventoEditado, estadoColor, cerrarEditor, abrirParaBorrar, elegirUna, solicitarBorrado, confirmarBorrado, ocurrenciasRestantes, volverAAgenda, ocurrenciasTrasNavegar };
      }
      if (!abrirCalendario || !abrirAgenda || !agregarEvento || !eventoCreado?.titulo || !eventoCreado.diario
        || !cantidadPuesta || !guardarEvento || ocurrencias !== 2 || ocurrenciasConColor !== 2
        || !cambioColorEvento || !borrarUnaOcurrencia) {
        console.error('Smoke test: falló crear una serie, cambiar color/ocurrencia o borrar solo una fecha del calendario.', JSON.stringify({ abrirCalendario, abrirAgenda, agregarEvento, eventoCreado, cantidadPuesta, guardarEvento, ocurrencias, ocurrenciasConColor, cambioColorEvento, borrarUnaOcurrencia, diagnosticoCambio, diagnosticoEvento }));
        process.exitCode = 1;
      } else await guardarCaptura('calendario-eventos', ventana);
    }
    if (process.exitCode !== 1) {
      const resultadoAbrir = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(fila => fila.getAttribute('aria-label') === 'Mazos'); boton?.click(); return Boolean(boton); })()`);
      if (resultadoAbrir !== true) {
        console.error('Smoke test: la navegación no abrió Mazos.');
        process.exitCode = 1;
      } else {
        let contenidoEstudio = '';
        for (let intento = 0; intento < 30 && !contenidoEstudio.includes('Crea tu primer mazo'); intento++) {
          await new Promise(resolve => setTimeout(resolve, 250));
          contenidoEstudio = await ventana?.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '') || '';
        }
        if (!ventana || ventana.isDestroyed() || !contenidoEstudio.includes('Crea tu primer mazo')) {
          const diagnostico = ventana && !ventana.isDestroyed()
            ? await ventana.webContents.executeJavaScript('({ url: location.href, estado: document.readyState, longitud: document.body?.innerText?.length || 0 })').catch(() => null)
            : null;
          console.error('Smoke test: Mazos no mostró el estado vacío de mazos.', JSON.stringify({ longitud: contenidoEstudio.length, diagnostico }));
          process.exitCode = 1;
        } else {
          const crearMazo = await ventana.webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Crear mazo"]'); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 180));
          const mazoNombrado = await ventana.webContents.executeJavaScript(`(() => { const input = document.querySelector('[aria-label="Nombre del mazo"]'); if (!input) return false; const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; setter.call(input, 'Mazo de prueba'); input.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
          const guardarMazo = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Crear mazo'); boton?.click(); return Boolean(boton); })()`);
          let idMazoSmoke = null;
          for (let intento = 0; intento < 30 && !idMazoSmoke; intento++) {
            await new Promise(resolve => setTimeout(resolve, 250));
            const contextoMazo = estado.contexto();
            idMazoSmoke = contextoMazo?.asignaturas?.find(item => item.nombre === 'Mazo de prueba')?.id || null;
          }
          if (!crearMazo || !mazoNombrado || !guardarMazo || !idMazoSmoke) {
            console.error('Smoke test: no se pudo crear y sincronizar un mazo desde Mazos.');
            process.exitCode = 1;
          }
        }
        if (process.exitCode !== 1) {
            const crearTarjeta = await ventana.webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Crear tarjeta"]'); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 180));
          const camposTarjeta = await ventana.webContents.executeJavaScript(`(() => { const poner = (selector, valor) => { const input = document.querySelector(selector); if (!input) return false; const prototipo = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(prototipo, 'value').set.call(input, valor); input.dispatchEvent(new Event('input', { bubbles: true })); return true; }; return poner('[aria-label="Pregunta o concepto que debes recordar"]', 'Pregunta de prueba') && poner('[aria-label="Respuesta o explicación"]', 'Respuesta de prueba'); })()`);
          const guardarTarjeta = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Guardar tarjeta'); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 700));
          const crearSegundaTarjeta = await ventana.webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Crear tarjeta"]'); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 180));
          const camposSegundaTarjeta = await ventana.webContents.executeJavaScript(`(() => { const poner = (selector, valor) => { const input = document.querySelector(selector); if (!input) return false; const prototipo = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(prototipo, 'value').set.call(input, valor); input.dispatchEvent(new Event('input', { bubbles: true })); return true; }; return poner('[aria-label="Pregunta o concepto que debes recordar"]', 'Segunda pregunta de prueba') && poner('[aria-label="Respuesta o explicación"]', 'Segunda respuesta de prueba'); })()`);
          const guardarSegundaTarjeta = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.trim() === 'Guardar tarjeta'); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 700));
          const contextoRecibido = estado.contexto();
          const tarjetasRecibidas = ['Pregunta de prueba', 'Segunda pregunta de prueba'].every(pregunta => contextoRecibido?.preguntas?.some(item => item.pregunta === pregunta && contextoRecibido.asignaturas?.some(mazo => mazo.id === item.asignaturaId)));
          if (!crearTarjeta || !camposTarjeta || !guardarTarjeta || !crearSegundaTarjeta || !camposSegundaTarjeta || !guardarSegundaTarjeta || !tarjetasRecibidas) {
            const diagnosticoTarjeta = await ventana.webContents.executeJavaScript('({ texto: (document.body?.innerText || "").slice(-700), campos: [...document.querySelectorAll("input,textarea")].map(item => ({ etiqueta: item.getAttribute("aria-label"), valor: item.value })) })').catch(() => null);
            console.error('Smoke test: no se pudieron crear y persistir dos tarjetas desde Mazos.', JSON.stringify({ crearTarjeta, camposTarjeta, guardarTarjeta, crearSegundaTarjeta, camposSegundaTarjeta, guardarSegundaTarjeta, tarjetasRecibidas, diagnosticoTarjeta }));
            process.exitCode = 1;
          } else {
            const anioActualMapa = new Date().getFullYear();
            const avanzarAnioMapa = await ventana.webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Año siguiente"]'); boton?.click(); return Boolean(boton); })()`);
            await new Promise(resolve => setTimeout(resolve, 180));
            const mapaVisitado = await ventana.webContents.executeJavaScript(`document.querySelector('[aria-label="Mapa anual de tarjetas ${anioActualMapa + 1}"]') !== null`).catch(() => false);
            const salirDeMazos = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(fila => fila.getAttribute('aria-label') === 'Inicio'); boton?.click(); return Boolean(boton); })()`);
            await new Promise(resolve => setTimeout(resolve, 350));
            const mazosCerrados = await ventana.webContents.executeJavaScript(`!document.querySelector('[aria-label="Crear mazo"]')`);
            const abrirDeNuevo = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(fila => fila.getAttribute('aria-label') === 'Mazos'); boton?.click(); return Boolean(boton); })()`);
            let textoMazoReabierto = '';
            for (let intento = 0; intento < 30 && !textoMazoReabierto.includes(`Mapa de calor de tarjetas · ${anioActualMapa}`); intento++) {
              await new Promise(resolve => setTimeout(resolve, 200));
              textoMazoReabierto = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            }
            const contextoMazoReabierto = estado.contexto();
            const tarjetasPersistidasAlReabrir = ['Pregunta de prueba', 'Segunda pregunta de prueba'].every(pregunta => contextoMazoReabierto?.preguntas?.some(item => item.pregunta === pregunta));
            if (!avanzarAnioMapa || !mapaVisitado || !salirDeMazos || !mazosCerrados || !abrirDeNuevo
              || !textoMazoReabierto.includes(`Mapa de calor de tarjetas · ${anioActualMapa}`) || !tarjetasPersistidasAlReabrir) {
              console.error('Smoke test: el mazo no volvió al año local actual o perdió tarjetas al salir y volver a entrar.', JSON.stringify({ avanzarAnioMapa, mapaVisitado, salirDeMazos, mazosCerrados, abrirDeNuevo, tarjetasPersistidasAlReabrir, textoMazo: textoMazoReabierto.slice(-350) }));
              process.exitCode = 1;
            }
          }
        }
        if (process.exitCode !== 1) {
            await guardarCaptura('mazo', ventana);
          await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.includes('Practicar todo el mazo')); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 700));
          const contenidoTarjeta = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
          if (!contenidoTarjeta.includes('Pregunta de prueba')) {
            console.error('Smoke test: no se pudo iniciar el repaso del mazo.');
            process.exitCode = 1;
          } else {
            const cerrarRepaso = await ventana.webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Cerrar sesión de estudio"]'); boton?.click(); return Boolean(boton); })()`);
            await new Promise(resolve => setTimeout(resolve, 220));
            const repasoConservado = await ventana.webContents.executeJavaScript('document.body?.innerText.includes("Continuar repaso") || false').catch(() => false);
            const reanudarRepaso = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.includes('Continuar repaso')); boton?.click(); return Boolean(boton); })()`);
            await new Promise(resolve => setTimeout(resolve, 300));
            const repasoReanudado = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            await guardarCaptura('repaso', ventana);
            const mostrarRespuesta = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.includes('Mostrar respuesta')); boton?.click(); return Boolean(boton); })()`);
            await new Promise(resolve => setTimeout(resolve, 250));
            const respuestaVisible = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            if (respuestaVisible.includes('Respuesta de prueba')) await guardarCaptura('repaso-respuesta', ventana);
            const calificar = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.startsWith('Bien')); boton?.click(); return Boolean(boton); })()`);
            await new Promise(resolve => setTimeout(resolve, 500));
            const siguientePregunta = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            if (siguientePregunta.includes('Segunda pregunta de prueba')) await guardarCaptura('repaso-segunda', ventana);
            const mostrarRespuestaSegunda = await ventana.webContents.executeJavaScript(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); true`);
            await new Promise(resolve => setTimeout(resolve, 180));
            const respuestaSegundaVisible = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            const calificarSegunda = await ventana.webContents.executeJavaScript(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: '3', bubbles: true })); true`);
            await new Promise(resolve => setTimeout(resolve, 700));
            const sesionCompletada = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            const contextoCalificado = estado.contexto();
            const calificacionPersistida = ['Pregunta de prueba', 'Segunda pregunta de prueba'].every(pregunta => contextoCalificado?.preguntas?.some(item => item.pregunta === pregunta && item.intentos > 0 && contextoCalificado.historialRepasos?.some(evento => evento.preguntaId === item.id)));
            if (!cerrarRepaso || !repasoConservado || !reanudarRepaso || !repasoReanudado.includes('Pregunta de prueba')
              || !mostrarRespuesta || !respuestaVisible.includes('Respuesta de prueba') || !calificar
              || !siguientePregunta.includes('Segunda pregunta de prueba') || !mostrarRespuestaSegunda
              || !respuestaSegundaVisible.includes('Segunda respuesta de prueba') || !calificarSegunda
              || !sesionCompletada.includes('Sesión completada') || !calificacionPersistida) {
              console.error('Smoke test: falló conservar/reanudar la sesión, mostrar respuesta, guardar la calificación o cerrar el repaso.');
              process.exitCode = 1;
            } else {
              await guardarCaptura('repaso-completado', ventana);
              const ahoraMapa = new Date();
              const fechaMapa = `${ahoraMapa.getFullYear()}-${String(ahoraMapa.getMonth() + 1).padStart(2, '0')}-${String(ahoraMapa.getDate()).padStart(2, '0')}`;
              const mapaMazoSoloRepasos = await ventana.webContents.executeJavaScript(`Array.from(document.querySelectorAll('[aria-label]')).some(item => item.getAttribute('aria-label') === ${JSON.stringify(`${fechaMapa}: 2 repasos de tarjetas`)})`).catch(() => false);
              await ventana.webContents.executeJavaScript(`[...document.querySelectorAll('[data-study-list-row][role="button"]')].find(item => item.textContent.trim() === 'Inicio')?.click()`);
              let mapasSeparadosCorrectos = false;
              for (let intento = 0; intento < 20 && !mapasSeparadosCorrectos; intento++) {
                await new Promise(resolve => setTimeout(resolve, 200));
                const mapaGeneralConRepasos = await ventana.webContents.executeJavaScript(`Array.from(document.querySelectorAll('[aria-label]')).some(item => item.getAttribute('aria-label') === ${JSON.stringify(`${fechaMapa}: 0 minutos de estudio y 2 repasos de tarjetas`)})`).catch(() => false);
                mapasSeparadosCorrectos = mapaGeneralConRepasos && mapaMazoSoloRepasos;
              }
              if (!mapasSeparadosCorrectos) {
                console.error('Smoke test: Inicio y Estudio activo no muestran los dos repasos con unidades separadas en la fecha local.');
                process.exitCode = 1;
              }
            }
          }
        }
      }
    }
    // El paquete no incluye src/: esta comprobación solo corre desde el código fuente.
    if (app.isPackaged) console.log('Smoke test: bloqueo de imágenes remotas omitido en el paquete.');
    if (process.exitCode !== 1 && !app.isPackaged) {
      const servidorHttp = require('node:http').createServer();
      let solicitudesImagen = 0;
      servidorHttp.on('request', (_solicitud, respuesta) => {
        solicitudesImagen += 1;
        respuesta.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
        respuesta.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/t9sAAAAASUVORK5CYII=', 'base64'));
      });
      let navegadorPrueba;
      try {
        await new Promise((resolve, reject) => {
          servidorHttp.once('error', reject);
          servidorHttp.listen(0, '127.0.0.1', resolve);
        });
        const direccionImagen = `http://127.0.0.1:${servidorHttp.address().port}/nota-remota.png`;
        const codigoSanitizador = (await fs.promises.readFile(path.join(carpetaAplicacion, 'src', 'datos', 'seguridad.js'), 'utf8'))
          // Sin módulos en la página de prueba: lo importado se sustituye por lo más estricto.
          .replace(/^import .*$/gm, '')
          .replace(/^/, "const decodificarMapaMental = () => null, normalizarFigura = () => null, normalizarLenguaje = () => '';\n")
          .replace(/\bexport const /g, 'const ');
        navegadorPrueba = new BrowserWindow({
          show: false,
          webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
        });
        await navegadorPrueba.loadURL('data:text/html;charset=utf-8,<body></body>');
        const resultadoSanitizado = await navegadorPrueba.webContents.executeJavaScript(`${codigoSanitizador}
          ;(() => {
            const html = sanitizarHtmlNotas(${JSON.stringify(`<p>Nota restaurada</p><img src="${direccionImagen}" alt="Abrir recurso externo" onerror="alert(1)">`)});
            document.body.innerHTML = html;
            return { html: document.body.innerHTML, texto: document.body.innerText, imagenes: document.images.length };
          })()`);
        await new Promise(resolve => setTimeout(resolve, 350));
        if (solicitudesImagen !== 0 || resultadoSanitizado.imagenes !== 0
          || !resultadoSanitizado.html.includes('<a href=')
          || !resultadoSanitizado.texto.includes('Nota restaurada')) {
          console.error('Smoke test: una imagen remota de nota no quedó bloqueada.', JSON.stringify({ solicitudes: solicitudesImagen, imagenes: resultadoSanitizado.imagenes }));
          process.exitCode = 1;
        }
      } catch (error) {
        console.error('Smoke test: no se pudo verificar el bloqueo de imágenes remotas.', error?.name || 'Error');
        process.exitCode = 1;
      } finally {
        if (navegadorPrueba && !navegadorPrueba.isDestroyed()) navegadorPrueba.destroy();
        await new Promise(resolve => servidorHttp.close(resolve));
      }
    }
    if (process.exitCode !== 1) {
      const abrirConfiguracion = await ventana.webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Configuración"]'); boton?.click(); return Boolean(boton); })()`);
      let textoConfiguracion = '';
      for (let intento = 0; intento < 30 && !textoConfiguracion.includes('Apariencia y legibilidad'); intento++) {
        await new Promise(resolve => setTimeout(resolve, 250));
        textoConfiguracion = estado.configuracion() && !estado.configuracion().isDestroyed()
          ? await estado.configuracion().webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '') : '';
      }
      if (!abrirConfiguracion || !estado.configuracion() || estado.configuracion().isDestroyed() || !textoConfiguracion.includes('Apariencia y legibilidad')) {
        console.error('Smoke test: la ventana de Configuración no cargó la sección de apariencia.');
        process.exitCode = 1;
      } else {
        await guardarCaptura('configuracion-oscura', estado.configuracion());
        const temaClaroSeleccionado = await estado.configuracion().webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Usar tema Lavanda suave"]'); boton?.click(); return Boolean(boton); })()`);
        let temaConfiguracion = '';
        for (let intento = 0; intento < 20 && temaConfiguracion !== 'Lavanda'; intento++) {
          await new Promise(resolve => setTimeout(resolve, 150));
          temaConfiguracion = (await estado.configuracion().webContents.executeJavaScript('window.electronAPI.getSettingsContext()').catch(() => null))?.datos?.tema || '';
        }
        await new Promise(resolve => setTimeout(resolve, 350));
        const fondosClaro = await Promise.all([
          ventana.webContents.executeJavaScript('getComputedStyle(document.body).backgroundColor').catch(() => ''),
          estado.configuracion().webContents.executeJavaScript('getComputedStyle(document.body).backgroundColor').catch(() => '')
        ]);
        const aplicacionesClarasCorrectas = fondosClaro.length === 2 && fondosClaro.every(color => {
          const canales = color.match(/\d+/g)?.slice(0, 3).map(Number) || [];
          return canales.length === 3 && canales.every(canal => canal >= 180);
        });
        if (!temaClaroSeleccionado || temaConfiguracion !== 'Lavanda' || !aplicacionesClarasCorrectas) {
          console.error('Smoke test: el tema claro no se aplicó de forma coherente en sus ventanas.', JSON.stringify({ temaClaroSeleccionado, temaConfiguracion, ventanasActualizadas: aplicacionesClarasCorrectas }));
          process.exitCode = 1;
        } else {
          await guardarCaptura('configuracion-clara', estado.configuracion());
          await ventana.webContents.executeJavaScript(`[...document.querySelectorAll('[data-study-list-row][role="button"]')].find(item => item.textContent.trim() === 'Inicio')?.click()`);
          await new Promise(resolve => setTimeout(resolve, 350));
          await guardarCaptura('inicio-tema-claro', ventana);
          await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(fila => fila.getAttribute('aria-label') === 'Mazos'); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 600));
          await guardarCaptura('mazo-tema-claro', ventana);
          const volverTemaOscuro = await estado.configuracion().webContents.executeJavaScript(`(() => { const boton = document.querySelector('[aria-label="Usar tema Violeta profundo"]'); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 350));
          const temaRestaurado = (await estado.configuracion().webContents.executeJavaScript('window.electronAPI.getSettingsContext()').catch(() => null))?.datos?.tema;
          if (!volverTemaOscuro || temaRestaurado !== 'Violeta nocturno') {
            console.error('Smoke test: no se pudo restaurar el tema oscuro desde Configuración.');
            process.exitCode = 1;
          }
        }
      }
    }
    if (process.exitCode !== 1) console.log('Smoke test correcto: render, navegación, serie de calendario/color/ocurrencia, creación de mazo/tarjetas, persistencia/reanudación/calificación del repaso, e IPC seguro.');
    console.log(`Capturas de Electron (1366×768, compacto, mazo y repaso): ${carpetaCapturas}`);
  }
  const codigoSalidaSmoke = process.exitCode === 1 ? 1 : 0;
  if (!ventana.isDestroyed()) await new Promise(resolve => { ventana.once('closed', resolve); ventana.close(); });
  await fs.promises.rm(path.join(carpetaSmoke, 'profile'), { recursive: true, force: true });
  process.exit(codigoSalidaSmoke);
  return;
}

module.exports = { ejecutarPruebaDeHumo };
