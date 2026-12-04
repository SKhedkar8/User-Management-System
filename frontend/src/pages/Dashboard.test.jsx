import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { api } from "../api.js";
import Dashboard from "./Dashboard.jsx";

vi.mock("../api.js", () => ({
  api: {
    listUsers: vi.fn(),
  },
}));

describe("Dashboard", () => {
  it("shows the user form and directory together", async () => {
    api.listUsers.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: "People directory" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save user" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "User directory" })).toBeInTheDocument();
  });
});
