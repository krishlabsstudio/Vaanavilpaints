import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import "./AppSplash.css";

export default function AppSplash() {
  const [visible, setVisible] = useState(
    Capacitor.isNativePlatform()
  );

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let timer;

    const startAnimation = async () => {
      await SplashScreen.hide();

      timer = setTimeout(() => {
        setVisible(false);
      }, 3000);
    };

    startAnimation();

    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="vp-app-splash">
      <div className="vp-splash-content">

        <div className="vp-splash-logo">
          <svg viewBox="0 0 180 150" fill="none">
            <path
              d="M15 15 L65 15 L90 65 L145 15 L170 15 L90 135 Z"
              stroke="#ffffff"
              strokeWidth="10"
              strokeLinejoin="miter"
              className="vp-v-outer"
            />

            <path
              d="M35 30 L55 30 L90 90 L145 30"
              stroke="#d4af62"
              strokeWidth="5"
              strokeLinejoin="miter"
              className="vp-v-inner"
            />
          </svg>
        </div>

        <h1 className="vp-splash-title">
          VAANAVIL
        </h1>

        <p className="vp-splash-subtitle">
          P A I N T S
        </p>

        <div className="vp-splash-loader">
          <span />
        </div>

        <p className="vp-splash-loading">
          Bringing Colours to Life
        </p>

      </div>
    </div>
  );
}