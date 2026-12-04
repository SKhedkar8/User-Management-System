import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../api.js";
import Users from "./Users.jsx";

vi.mock("../api.js", () => ({
  api: {
    listUsers: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
  },
}));

const activeUser = {
  id: 1,
  fullName: "Active Person",
  email: "active@example.com",
  phone: null,
  department: "Engineering",
  active: true,
};

describe("Users", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("creates a user from the directory page and shows it below the form", async () => {
    api.listUsers.mockResolvedValue([]);
    api.createUser.mockResolvedValue({
      id: 2,
      fullName: "New Person",
      email: "new@example.com",
      phone: "555-0101",
      department: "Design",
      active: true,
    });

    render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: "New Person" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "new@example.com" } });
    fireEvent.change(screen.getByLabelText(/Phone number/), { target: { value: "555-0101" } });
    fireEvent.change(screen.getByLabelText("Department"), { target: { value: "Design" } });
    fireEvent.click(screen.getByRole("button", { name: "Save user" }));

    expect(await screen.findByText("New Person")).toBeInTheDocument();
    expect(api.createUser).toHaveBeenCalledWith({
      fullName: "New Person",
      email: "new@example.com",
      phone: "555-0101",
      department: "Design",
    });
    expect(api.listUsers).toHaveBeenCalledWith(true);
    expect(screen.getByRole("article", { name: "Total users" })).toHaveTextContent("1");
    expect(screen.getByRole("article", { name: "Active users" })).toHaveTextContent("1");
    expect(screen.getByRole("article", { name: "Inactive users" })).toHaveTextContent("0");
    expect(screen.getByRole("status")).toHaveTextContent("was added to the directory");
    expect(screen.getByLabelText(/Full name/)).toHaveValue("");
  });

  it("edits a user inline without navigating away", async () => {
    api.listUsers.mockResolvedValue([activeUser]);
    api.updateUser.mockResolvedValue({ ...activeUser, fullName: "Updated Person" });

    render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Edit Active Person" }));
    expect(screen.getByLabelText(/Full name/)).toHaveValue("Active Person");
    fireEvent.change(screen.getByLabelText(/Full name/), { target: { value: "Updated Person" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Updated Person")).toBeInTheDocument();
    expect(api.updateUser).toHaveBeenCalledWith(activeUser.id, {
      fullName: "Updated Person",
      email: "active@example.com",
      phone: "",
      department: "Engineering",
    });
    expect(screen.getByRole("status")).toHaveTextContent("was updated");
  });

  it("switches between list and grid layouts without changing the user actions", async () => {
    api.listUsers.mockResolvedValue([activeUser]);

    render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("table")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Grid view" }));

    const userCard = screen.getByRole("article", { name: "User Active Person" });
    expect(userCard).toHaveTextContent("active@example.com");
    expect(userCard).toHaveTextContent("Engineering");
    expect(screen.getByRole("button", { name: "Edit Active Person" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Active Person" })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("soft deletes a user and reveals it when inactive users are shown", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.listUsers.mockResolvedValue([activeUser]);
    api.deleteUser.mockResolvedValue(null);

    render(
      <MemoryRouter>
        <Users />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Active Person")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Active Person" }));
    await waitFor(() => expect(api.deleteUser).toHaveBeenCalledWith(activeUser.id));
    expect(screen.queryByText("Active Person")).not.toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Active users" })).toHaveTextContent("0");
    expect(screen.getByRole("article", { name: "Inactive users" })).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("checkbox", { name: "Show inactive" }));
    expect(await screen.findByText("Active Person")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });
});
