/**
 * Credenciales del modo demo (datos ficticios). Se muestran en el aviso del login para que
 * cualquiera pruebe la app; el backend simulado solo guarda su hash SHA-256.
 */
export const USUARIOS_DEMO = [
  {
    rol: 'Administración',
    nombre: 'Mariana Robles',
    correo: 'admin@demo.kore.test',
    contrasena: 'KoreAdmin2027',
  },
  {
    rol: 'Empleado',
    nombre: 'Ana Lucía Torres',
    correo: 'empleado@demo.kore.test',
    contrasena: 'KoreDemo2027',
  },
] as const;
