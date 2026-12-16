import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SinglePlayerModal from "./SinglePlayerModal";

function renderModal(overrides: Partial<Parameters<typeof SinglePlayerModal>[0]> = {}) {
  const props = {
    isOpen: true,
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
    ...overrides,
  };
  render(<SinglePlayerModal {...props} />);
  return props;
}

describe("SinglePlayerModal", () => {
  it("lists exactly the bots for the chosen count and creates the match with that count", async () => {
    const user = userEvent.setup();
    const { onConfirm } = renderModal();

    await user.click(screen.getByRole("radio", { name: "3" }));

    const opponents = within(screen.getByRole("list", { name: /bots que serão adicionados/i }));
    expect(opponents.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "GabrielBOT",
      "LucasBOT",
      "PedroBOT",
    ]);

    await user.click(screen.getByRole("button", { name: /criar partida/i }));
    expect(onConfirm).toHaveBeenCalledWith(3);
  });

  it("cancels via the Cancel button, the Escape key and a click outside the panel", async () => {
    const user = userEvent.setup();
    const { onCancel } = renderModal();

    await user.click(screen.getByRole("dialog", { name: /modo single player/i }));
    expect(onCancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /cancelar/i }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByTestId("single-player-overlay"));

    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it("locks every control and ignores Escape/outside clicks while the match is being created", async () => {
    const user = userEvent.setup();
    const { onCancel } = renderModal({ progressMessage: "Adicionando bots (2 de 3)…" });

    expect(screen.getByRole("status")).toHaveTextContent("Adicionando bots (2 de 3)…");
    for (const radio of screen.getAllByRole("radio")) expect(radio).toBeDisabled();
    expect(screen.getByRole("button", { name: /cancelar/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /criar partida/i })).toBeDisabled();

    await user.keyboard("{Escape}");
    await user.click(screen.getByTestId("single-player-overlay"));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("shows a creation error inline", () => {
    renderModal({ errorMessage: "Não foi possível criar a partida. Tente novamente." });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível criar a partida. Tente novamente.",
    );
  });
});
