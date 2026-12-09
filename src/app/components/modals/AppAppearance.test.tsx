import Icon from "@cloudscape-design/components/icon";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import AppAppearance from "./AppAppearance";
import AppIconView from "../AppIconView";

it("renders the entire icon picker, including saved Github selections", () => {
  const html = renderToStaticMarkup(<AppAppearance icon={{ type: "icon", name: "Github" }}
    appUrl="https://example.com" color="#0ea5e9" onIconChange={() => {}} onColorChange={() => {}} />);
  expect(html).toContain('aria-label="Github"');
  expect(html).toContain("lucide-git-fork");
});

it("falls back safely for an icon missing from the installed pack", () => {
  const html = renderToStaticMarkup(<AppIconView icon={{ type: "icon", name: "UnknownFutureIcon" }} appUrl="https://example.com" />);
  expect(html).toBe(renderToStaticMarkup(<Icon name="globe" size="large" />));
});
