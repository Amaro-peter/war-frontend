import { useEffect, useId, useState } from "react";
import { BOT_NAMES } from "./botNames";
import style from "./SinglePlayerModal.module.css";

const BOT_COUNTS = [1, 2, 3, 4, 5] as const;

interface SinglePlayerModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: (botCount: number) => void;
  /** While set, the match is being created: the text is shown and every control is locked. */
  progressMessage?: string | null;
  errorMessage?: string | null;
}

export default function SinglePlayerModal({
  isOpen,
  onCancel,
  onConfirm,
  progressMessage = null,
  errorMessage = null,
}: SinglePlayerModalProps) {
  const [botCount, setBotCount] = useState(1);
  const titleId = useId();
  const listId = useId();
  const isBusy = progressMessage !== null;

  useEffect(() => {
    if (!isOpen || isBusy) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isBusy, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className={style.overlay}
      data-testid="single-player-overlay"
      onClick={(event) => {
        if (!isBusy && event.target === event.currentTarget) onCancel();
      }}
    >
      <div className={style.panel} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId} className={style.title}>
          Modo Single Player
        </h2>

        <fieldset className={style.picker} disabled={isBusy}>
          <legend className={style.legend}>Selecione quantos bots deseja adicionar</legend>
          <div className={style.options}>
            {BOT_COUNTS.map((count) => (
              <label key={count} className={style.option}>
                <input
                  type="radio"
                  name="botCount"
                  value={count}
                  checked={botCount === count}
                  onChange={() => setBotCount(count)}
                  autoFocus={count === botCount}
                />
                <span>{count}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={style.roster}>
          <p id={listId} className={style.rosterTitle}>
            Bots que serão adicionados
          </p>
          <ul className={style.opponents} aria-labelledby={listId}>
            {BOT_NAMES.slice(0, botCount).map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>

        {errorMessage && (
          <p className={style.error} role="alert">
            {errorMessage}
          </p>
        )}
        {isBusy && (
          <p className={style.progress} role="status">
            {progressMessage}
          </p>
        )}

        <div className={style.actions}>
          <button type="button" className={style.cancel} onClick={onCancel} disabled={isBusy}>
            Cancelar
          </button>
          <button
            type="button"
            className={style.confirm}
            onClick={() => onConfirm(botCount)}
            disabled={isBusy}
          >
            Criar partida
          </button>
        </div>
      </div>
    </div>
  );
}
