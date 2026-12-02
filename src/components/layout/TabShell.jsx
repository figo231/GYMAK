import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import RouteEffects from "../RouteEffects";

export default function TabShell() {
  return (
    <>
      <RouteEffects />
      <div className="bg-ambient" />
      <div className="app">
        <Outlet />
      </div>
      <BottomNav />
    </>
  );
}
