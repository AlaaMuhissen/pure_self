import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import Navbar from "./navbar/Navbar";
import { PageFade } from "../../shared/motion/PageFade";

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [isDarkMode, setIsDarkMode] = useState(false);

  return (
    <>
      <Navbar
        navigate={(path) => navigate(`/${path === "landing" ? "" : path}`)}
        isDarkMode={isDarkMode}
        toggleDarkMode={() => setIsDarkMode((v) => !v)}
        currentPath={location.pathname}
      />

      <PageFade>
        <Outlet />
      </PageFade>
    </>
  );
}