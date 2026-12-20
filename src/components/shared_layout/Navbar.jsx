/**
 * @file Shared application-layout component: Navbar.
 * Sections: layout-specific helpers/state and rendered navigation or shell markup.
 * Preserve responsive desktop/mobile behavior and keep feature logic out of layout components.
 */
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../auth/useAuth";

function Navbar({ onDrawerToggle }) {
  const navigate = useNavigate();
  const { session, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const identity = [
    session?.username,
    session?.employeeName,
    session?.businessUnitName,
  ].filter(Boolean).join(", ");

  return (
    <nav className={"health-navbar"}>
      <div className={"health-navbar-container"}>
        <button
          type={"button"}
          className={"health-navbar-drawer-toggle"}
          aria-label={"Toggle navigation drawer"}
          onClick={onDrawerToggle}
        >
          <span aria-hidden={"true"}>&#9776;</span>
        </button>
        <Link className={"health-navbar-brand"} to={"/"}>
          <img
            className={"health-navbar-logo"}
            src={"/images/TimeERP.png"}
            alt={"TimeERP.bd"}
          />
        </Link>
        <div className={"health-navbar-session"}>
          <span className={"health-navbar-user"}>
            <svg
              className={"health-navbar-icon"}
              viewBox={"0 0 24 24"}
              fill={"currentColor"}
              aria-hidden={"true"}
            >
              <path
                d={
                  "M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.34 0-10 1.68-10 5v2h20v-2c0-3.32-6.66-5-10-5z"
                }
              />
            </svg>
            <span>
              <strong>User:</strong> {identity}
            </span>
          </span>
          <span className={"health-navbar-divider"} aria-hidden={"true"} />
          <button
            type={"button"}
            className={"health-navbar-action"}
            onClick={() => navigate("/change-password")}
          >
            <svg
              className={"health-navbar-icon"}
              viewBox={"0 0 24 24"}
              fill={"currentColor"}
              aria-hidden={"true"}
            >
              <path
                d={
                  "M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96a7.14 7.14 0 00-1.63-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84a.48.48 0 00-.48.41l-.36 2.54c-.59.24-1.13.56-1.63.94l-2.39-.96a.49.49 0 00-.59.22L2.71 8.87a.49.49 0 00.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.04.7 1.63.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.63-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.03-1.58zM12 15.6A3.6 3.6 0 1115.6 12 3.6 3.6 0 0112 15.6z"
                }
              />
            </svg>
            <span>Change Password</span>
          </button>
          <button
            type={"button"}
            className={"health-navbar-action"}
            onClick={handleLogout}
          >
            <svg
              className={"health-navbar-icon"}
              viewBox={"0 0 24 24"}
              fill={"none"}
              stroke={"currentColor"}
              strokeWidth={"2"}
              strokeLinecap={"round"}
              strokeLinejoin={"round"}
              aria-hidden={"true"}
            >
              <path d={"M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"} />
              <polyline points={"16 17 21 12 16 7"} />
              <line x1={"21"} y1={"12"} x2={"9"} y2={"12"} />
            </svg>
            <span>Logout</span>
          </button>
          <span className={"health-navbar-avatar"} aria-hidden={"true"}>
            <svg viewBox={"0 0 24 24"} fill={"currentColor"}>
              <path
                d={
                  "M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.34 0-10 1.68-10 5v2h20v-2c0-3.32-6.66-5-10-5z"
                }
              />
            </svg>
          </span>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
