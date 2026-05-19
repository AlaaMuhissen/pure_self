import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import Navbar from "../../components/Navbar";

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [paletteId, setPaletteId] = useState("default");

  return (
    <>
      <Navbar
        navigate={(path) => navigate(`/${path === "landing" ? "" : path}`)}
        isDarkMode={isDarkMode}
        toggleDarkMode={() => setIsDarkMode((v) => !v)}
        currentPaletteId={paletteId}
        onPaletteChange={setPaletteId}
        currentPath={location.pathname}
      />

      {/* <div style={{ paddingTop: 64 }}> */}
        <Outlet />
      {/* </div> */}
    </>
  );
}