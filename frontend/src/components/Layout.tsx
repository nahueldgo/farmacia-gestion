import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { menuPorRol } from '../config/menuPorRol';

export function Layout() {
  const { usuario, logout } = useAuth();

  if (!usuario) return null;

  const opciones = menuPorRol[usuario.rol] || [];

  return (
    <div className="app-layout">
      <nav className="menu-lateral">
        <h3>Sistema Farmacia</h3>
        <p className="menu-usuario">
          {usuario.nombre} ({usuario.rol})
        </p>

        <ul className="menu-lista">
          {opciones.map((item) => (
            <li key={item.path}>
              <NavLink to={item.path}>{item.label}</NavLink>
            </li>
          ))}
        </ul>

        <p className="menu-extra">
          <NavLink to="/cambiar-contrasena">Cambiar mi contraseña</NavLink>
        </p>
        <button onClick={logout}>Cerrar sesión</button>
      </nav>

      <main className="contenido">
        <Outlet /> {/* Acá se inserta la pantalla que corresponda según la ruta: el menú queda fijo a la izquierda y el contenido cambia a la derecha. */}
      </main>
    </div>
  );
}