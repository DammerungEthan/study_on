// Punto de entrada Expo protegido por un fallback visible ante errores de render.
import React from 'react';
import Inicio from './src/pantallas/Inicio';
import { VentanaEstudioActivo } from './src/pantallas/VentanaEstudioActivo';
import { VentanaConfiguracion } from './src/pantallas/VentanaConfiguracion';
import { ErrorGlobal } from './src/componentes/ErrorGlobal';

export default function App() {
  const vista = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('vista') : null;
  const contenido = vista === 'estudio-activo' ? <VentanaEstudioActivo />
    : vista === 'configuracion' ? <VentanaConfiguracion />
      : <Inicio />;
  return <ErrorGlobal>{contenido}</ErrorGlobal>;
}
