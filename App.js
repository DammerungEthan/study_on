// Punto de entrada Expo protegido por un fallback visible ante errores de render.
import React from 'react';
import Inicio from './src/pantallas/Inicio';
import { ErrorGlobal } from './src/componentes/ErrorGlobal';

export default function App() {
  return <ErrorGlobal><Inicio /></ErrorGlobal>;
}
