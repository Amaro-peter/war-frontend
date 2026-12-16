import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLobbyStore } from "../../store/lobbyStore";
import Home from "./home";

// Network boundary: lobby creation (REST + WebSocket) and bot creation (REST).
const createLobby = vi.fn();
const addBot = vi.fn();
vi.mock("../../hook/useWebSocket", () => ({
  useLobbyWebSocket: () => ({ createLobby }),
}));
vi.mock("../../hook/useGame", () => ({
  useGame: () => ({ addBot }),
}));

function renderHome() {
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  );
}

describe("Home single player flow", () => {
  beforeEach(() => {
    createLobby.mockReset();
    addBot.mockReset();
    useLobbyStore.getState().setCurrentLobbyId(null);
  });

  it("creates a lobby and then adds the chosen bots to it, in order", async () => {
    createLobby.mockImplementation(async () => {
      useLobbyStore.getState().setCurrentLobbyId(42);
    });
    addBot.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderHome();

    await user.click(screen.getByRole("button", { name: /singleplayer/i }));
    await user.click(screen.getByRole("radio", { name: "3" }));
    await user.click(screen.getByRole("button", { name: /criar partida/i }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument(), {
      timeout: 3000,
    });
    expect(createLobby).toHaveBeenCalledTimes(1);
    expect(addBot.mock.calls).toEqual([
      [42, "GabrielBOT"],
      [42, "LucasBOT"],
      [42, "PedroBOT"],
    ]);
  });

  it("shows the creation error inside the modal instead of a browser alert", async () => {
    createLobby.mockRejectedValue(new Error("network down"));
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const user = userEvent.setup();
    renderHome();

    await user.click(screen.getByRole("button", { name: /singleplayer/i }));
    await user.click(screen.getByRole("button", { name: /criar partida/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível criar a partida. Tente novamente.",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(alertSpy).not.toHaveBeenCalled();
    expect(addBot).not.toHaveBeenCalled();
  });
});
