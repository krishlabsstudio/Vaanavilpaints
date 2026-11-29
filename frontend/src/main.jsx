import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { SettingsProvider, CartProvider, AuthProvider } from "./store";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <SettingsProvider><AuthProvider><CartProvider><App /></CartProvider></AuthProvider></SettingsProvider>
  </BrowserRouter>
);
