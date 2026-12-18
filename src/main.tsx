import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { GameApp } from "@/components/game/GameApp";
import { bootGame, startLoop } from "@/game/store";
import "./styles.css";

function App() {
  useEffect(() => {
    bootGame();
    return startLoop();
  }, []);
  return <GameApp />;
}

createRoot(document.getElementById("root")!).render(<App />);
