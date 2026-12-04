import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api.js";
import Register from "./Register.jsx";

vi.mock("../api.js", () => ({
  api: { register: vi.fn() },
}));

describe("Register", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates an account and signs it in", async () => {
    const account = { email: "person@example.com" };
    const onRegister = vi.fn();
    api.register.mockResolvedValue(account);

    render(
      <MemoryRouter initialEntries={["/register"]}>
        <Routes>
          <Route path="/register" element={<Register onRegister={onRegister} />} />
          <Route path="/dashboard" element={<p>Dashboard</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: " person@example.com " },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: "correct-horse" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "correct-horse" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    await screen.findByText("Dashboard");
    expect(api.register).toHaveBeenCalledWith({
      email: "person@example.com",
      password: "correct-horse",
    });
    expect(onRegister).toHaveBeenCalledWith(account);
  });

  it("rejects mismatched passwords before sending a request", async () => {
    render(
      <MemoryRouter>
        <Register onRegister={vi.fn()} />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/work email/i), {
      target: { value: "person@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/^password/i), {
      target: { value: "correct-horse" },
    });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: "different-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Passwords do not match.");
    expect(api.register).not.toHaveBeenCalled();
  });
});
