import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import defaultAvatar from "../../assets/player.png";
import Profile from "./Profile";

// Network boundary: the players API (UsersService) and finished games (useGame).
const getCurrentPlayer = vi.fn();
const updatePlayer = vi.fn();
vi.mock("../../service/userService", () => ({
  UsersService: vi.fn().mockImplementation(() => ({ getCurrentPlayer, updatePlayer })),
}));
vi.mock("../../hook/useGame", () => ({
  useGame: () => ({ getFinishedGames: async () => [] }),
}));

const PLAYER = {
  id: 2,
  username: "usertest",
  email: "usertest@example.com",
  imageUrl: "https://broken.example/avatar.png",
};

async function renderProfile() {
  render(
    <MemoryRouter>
      <Profile />
    </MemoryRouter>,
  );
  return screen.findByRole("heading", { name: PLAYER.username });
}

describe("Profile page", () => {
  beforeEach(() => {
    getCurrentPlayer.mockReset().mockResolvedValue({ ...PLAYER });
    updatePlayer.mockReset();
  });

  it("falls back to the default avatar when the stored image cannot be loaded", async () => {
    await renderProfile();
    const avatar = screen.getByRole("img", { name: /avatar de usertest/i });
    expect(avatar).toHaveAttribute("src", PLAYER.imageUrl);

    fireEvent.error(avatar);

    expect(avatar).toHaveAttribute("src", defaultAvatar);
  });

  it("shows a single, labelled username field while editing", async () => {
    const user = userEvent.setup();
    await renderProfile();

    await user.click(screen.getByRole("button", { name: /editar perfil/i }));

    expect(screen.getAllByDisplayValue(PLAYER.username)).toHaveLength(1);
    expect(screen.getByLabelText(/nome de usuário/i)).toHaveValue(PLAYER.username);
    expect(screen.getByLabelText(/email/i)).toHaveValue(PLAYER.email);
  });

  it("keeps the profile on screen with an inline error when saving fails", async () => {
    updatePlayer.mockRejectedValue(new Error("Network Error"));
    const user = userEvent.setup();
    await renderProfile();

    await user.click(screen.getByRole("button", { name: /editar perfil/i }));
    await user.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível salvar as alterações. Tente novamente.",
    );
    expect(screen.getByRole("heading", { name: PLAYER.username })).toBeInTheDocument();
    expect(screen.getByLabelText(/nome de usuário/i)).toHaveValue(PLAYER.username);
  });

  it.each([
    [409, "Esse nome de usuário já está em uso."],
    [403, "Você só pode editar o seu próprio perfil."],
  ])("explains a %i response from the server", async (status, message) => {
    updatePlayer.mockRejectedValue(Object.assign(new Error("Request failed"), { response: { status } }));
    const user = userEvent.setup();
    await renderProfile();

    await user.click(screen.getByRole("button", { name: /editar perfil/i }));
    await user.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });

  it("leaves edit mode and shows the saved values after a successful save", async () => {
    updatePlayer.mockImplementation(async (_id: number, update: { username: string; email: string }) => ({
      ...PLAYER,
      ...update,
    }));
    const user = userEvent.setup();
    await renderProfile();

    await user.click(screen.getByRole("button", { name: /editar perfil/i }));
    await user.clear(screen.getByLabelText(/nome de usuário/i));
    await user.type(screen.getByLabelText(/nome de usuário/i), "comandante");
    await user.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByRole("heading", { name: "comandante" })).toBeInTheDocument();
    expect(updatePlayer).toHaveBeenCalledWith(PLAYER.id, expect.objectContaining({ username: "comandante" }));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
