import "../src/app/globals.css";
import { useEffect, type ReactNode } from "react";
import type { Preview } from "@storybook/nextjs-vite";

/**
 * Applies the selected Storybook theme to the global design tokens.
 */
function ThemeDecorator({
  children,
  theme,
}: {
  children: ReactNode;
  theme: "dark" | "light";
}) {
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return <div className="min-h-screen bg-bg text-text">{children}</div>;
}

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Switch the design-system color theme",
      toolbar: {
        title: "Theme",
        icon: "circlehollow",
        items: [
          { value: "dark", title: "Dark" },
          { value: "light", title: "Light" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "dark" },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme === "light" ? "light" : "dark";
      return (
        <ThemeDecorator theme={theme}>
          <Story />
        </ThemeDecorator>
      );
    },
  ],
  parameters: {
    layout: "fullscreen",
    nextjs: { appDirectory: true },
    a11y: { test: "todo" },
  },
};

export default preview;
