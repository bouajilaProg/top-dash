"use client";

import { generateThemeStylesheet } from "@cloudscape-design/components/theming";

const stylesheet = generateThemeStylesheet({
  selector: 'body[data-theme="midnight"]',
  theme: {
    tokens: {
      colorBackgroundLayoutMain: "#0a1222",
      colorBackgroundContainerContent: "#14223a",
      colorBackgroundContainerHeader: "#14223a",
    },
  },
});

export default function MidnightTheme() {
  return <style>{stylesheet}</style>;
}
