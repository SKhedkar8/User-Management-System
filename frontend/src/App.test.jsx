import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { api } from "./api.js";
import App from "./App.jsx";

vi.mock("./api.js", () => ({
  api: {
    me: vi.fn(),
    listUsers: vi.fn(),
    logout: vi.fn(),
  },
}));

describe("App theme", () => {
  beforeEach(() => {
    window.localStorage.removeItem("peopledesk-theme");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.removeItem("peopledesk-theme");
  });

  it("keeps the selected dashboard theme after the app is mounted again", async () => {
    api.me.mockResolvedValue({ email: "admin@example.com" });
    api.listUsers.mockResolvedValue([]);

    const firstRender = render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <App />
      </MemoryRouter>,
    );

    const darkModeButton = await screen.findByRole("button", { name: "Switch to dark mode" });
    expect(firstRender.container.querySelector(".app-shell")).not.toHaveClass("theme-dark");

    fireEvent.click(darkModeButton);
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toHaveAttribute("aria-pressed", "true");
    expect(firstRender.container.querySelector(".app-shell")).toHaveClass("theme-dark");
    expect(window.localStorage.getItem("peopledesk-theme")).toBe("dark");

    firstRender.unmount();
    const refreshedRender = render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <App />
      </MemoryRouter>,
    );

    const lightModeButton = await screen.findByRole("button", { name: "Switch to light mode" });
    expect(refreshedRender.container.querySelector(".app-shell")).toHaveClass("theme-dark");
    fireEvent.click(lightModeButton);
    expect(refreshedRender.container.querySelector(".app-shell")).not.toHaveClass("theme-dark");
    expect(window.localStorage.getItem("peopledesk-theme")).toBe("light");
  });
});
