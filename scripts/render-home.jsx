import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { LandingPage } from "../src/App.jsx";
import { localizePath } from "../src/lib/i18nRoutes.js";

export async function renderHome(language, translation) {
  const i18n = createInstance();
  await i18n.init({
    lng: language,
    resources: { [language]: { translation } },
    interpolation: { escapeValue: false },
  });
  return renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter initialEntries={[localizePath("/", language)]}>
        <LandingPage initial />
      </MemoryRouter>
    </I18nextProvider>,
  );
}
