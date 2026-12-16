import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import profileImg from "../../assets/player.png";
import styles from "./Profile.module.css";
import { useGame } from "../../hook/useGame";
import { UsersService } from "../../service/userService";
import type { GameStateResponseDto } from "../../types/game";
import type { PlayerDto } from "../../types/player";
import AvatarModal from "../../components/AvatarModal/AvatarModal";

const SAVE_ERROR_GENERIC = "Não foi possível salvar as alterações. Tente novamente.";

function saveErrorMessage(error: unknown): string {
  const status = (error as { response?: { status?: number } })?.response?.status;
  if (status === 409) return "Esse nome de usuário já está em uso.";
  if (status === 403) return "Você só pode editar o seu próprio perfil.";
  return SAVE_ERROR_GENERIC;
}

interface ProfileProps {
  isInGame?: boolean;
  onClose?: () => void;
  isOwnProfile?: boolean;
  userId?: string;
}

export default function Profile({
  isInGame = false,
  onClose,
  isOwnProfile = true,
}: ProfileProps) {
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [visibleMatches, setVisibleMatches] = useState(2);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<number | null>(null);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<string>(profileImg);

  const [currentPlayer, setCurrentPlayer] = useState<PlayerDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [formData, setFormData] = useState({ nomeCompleto: "", email: "" });

  const gameApi = useGame();
  const [finishedGames, setFinishedGames] = useState<GameStateResponseDto[]>(
    []
  );

  useEffect(() => {
    let mounted = true;
    const loadAllData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const svc = new UsersService();
        const [playerData, gamesData] = await Promise.all([
          svc.getCurrentPlayer(),
          gameApi.getFinishedGames(),
        ]);

        if (mounted) {
          setCurrentPlayer(playerData);
          setSelectedAvatar(playerData.imageUrl ?? profileImg);
          setFormData({
            nomeCompleto: playerData.username ?? "",
            email: playerData.email ?? "",
          });
          setFinishedGames(gamesData || []);
        }
      } catch {
        if (mounted) {
          setError("Falha ao carregar dados do perfil.");
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadAllData();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAvatarSelect = (avatarSrc: string) => {
    setSelectedAvatar(avatarSrc);
    setIsAvatarModalOpen(false);
  };

  const handleAccordionToggle = (partidaId: number) => {
    setOpenAccordion(openAccordion === partidaId ? null : partidaId);
  };

  const handleEditToggle = () => {
    setSaveError(null);
    if (isEditing) {
      setFormData({
        nomeCompleto: currentPlayer?.username ?? "",
        email: currentPlayer?.email ?? "",
      });
      setSelectedAvatar(currentPlayer?.imageUrl ?? profileImg);
    }
    setIsEditing(!isEditing);
  };

  const handleSave = async () => {
    if (!currentPlayer) return;
    setSaveError(null);
    try {
      const svc = new UsersService();
      const updatePayload = {
        username: formData.nomeCompleto,
        email: formData.email,
        imageUrl: selectedAvatar,
      };
      const updated = await svc.updatePlayer(currentPlayer.id, updatePayload);
      setCurrentPlayer(updated);
      setFormData({
        nomeCompleto: updated.username ?? "",
        email: updated.email ?? "",
      });
      setIsEditing(false);
    } catch (err) {
      setSaveError(saveErrorMessage(err));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLoadMore = () => {
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleMatches((prev) => prev + 2);
      setIsLoadingMore(false);
    }, 800);
  };

  const handleBack = () => {
    if (isInGame && onClose) {
      onClose();
    } else {
      navigate("/");
    }
  };

  const partidasCount = finishedGames.length;
  const vitoriasCount = currentPlayer
    ? finishedGames.filter((g) => g.winner?.player?.id === currentPlayer.id)
        .length
    : 0;

  const partidasVisiveis = finishedGames.slice(0, visibleMatches);
  const hasMoreMatches = visibleMatches < finishedGames.length;

  if (isLoading) {
    return <div className={styles.spinner}>Carregando...</div>;
  }

  if (error) {
    return <div className={styles.errorText}>{error}</div>;
  }

  const canEdit = isOwnProfile && !isInGame;
  const editing = isEditing && canEdit;

  const profileContent = (
    <div
      className={`${styles.containerProfile} ${
        isInGame ? styles.inGameContainer : ""
      }`}
    >
      <header className={styles.topBar}>
        <button
          className={styles.backButton}
          onClick={handleBack}
          aria-label={isInGame ? "Fechar perfil" : "Voltar ao menu"}
        >
          {isInGame ? "✕" : "← Voltar"}
        </button>
        <h1 className={styles.pageTitle}>Perfil</h1>
      </header>

      <div className={styles.profileGrid}>
        <section className={styles.profileHeader} aria-label="Resumo do jogador">
          <div className={styles.avatarContainer}>
            <img
              src={selectedAvatar}
              alt={`Avatar de ${currentPlayer?.username ?? "jogador"}`}
              className={styles.avatar}
              onError={() => {
                if (selectedAvatar !== profileImg) setSelectedAvatar(profileImg);
              }}
            />
            {editing && (
              <button
                className={styles.editAvatarBtn}
                onClick={() => setIsAvatarModalOpen(true)}
              >
                Alterar Avatar
              </button>
            )}
          </div>
          <h2 className={styles.userName}>{currentPlayer?.username ?? ""}</h2>
          <dl className={styles.stats}>
            <div className={styles.stat}>
              <dt className={styles.statLabel}>Partidas</dt>
              <dd className={styles.statValue}>{partidasCount}</dd>
            </div>
            <div className={styles.stat}>
              <dt className={styles.statLabel}>Vitórias</dt>
              <dd className={styles.statValue}>{vitoriasCount}</dd>
            </div>
          </dl>
          {canEdit && !editing && (
            <button className={styles.editBtn} onClick={handleEditToggle}>
              Editar Perfil
            </button>
          )}
        </section>

        <div className={styles.profileDetails}>
          <section className={styles.cardSection} aria-labelledby="profile-info-title">
            <h3 id="profile-info-title" className={styles.cardTitle}>
              Informações Pessoais
            </h3>
            {editing ? (
              <form
                className={styles.editForm}
                onSubmit={(event) => {
                  event.preventDefault();
                  handleSave();
                }}
              >
                <label className={styles.field}>
                  <span className={styles.infoLabel}>Nome de Usuário</span>
                  <input
                    type="text"
                    name="nomeCompleto"
                    value={formData.nomeCompleto}
                    onChange={handleChange}
                    className={styles.editInput}
                    autoComplete="username"
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.infoLabel}>Email</span>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={styles.editInput}
                    autoComplete="email"
                  />
                </label>
                {saveError && (
                  <p className={styles.saveError} role="alert">
                    {saveError}
                  </p>
                )}
                <div className={styles.editControls}>
                  <button type="button" className={styles.cancelBtn} onClick={handleEditToggle}>
                    Cancelar
                  </button>
                  <button type="submit" className={styles.saveBtn}>
                    Salvar
                  </button>
                </div>
              </form>
            ) : (
              <dl className={styles.infoGrid}>
                <dt className={styles.infoLabel}>Nome de Usuário</dt>
                <dd className={styles.infoValue}>{currentPlayer?.username ?? ""}</dd>
                <dt className={styles.infoLabel}>Email</dt>
                <dd className={styles.infoValue}>{currentPlayer?.email ?? ""}</dd>
              </dl>
            )}
          </section>

          <section className={styles.cardSection} aria-labelledby="profile-history-title">
            <h3 id="profile-history-title" className={styles.cardTitle}>
              Histórico de Partidas
            </h3>
            {partidasVisiveis.length === 0 ? (
              <p className={styles.emptyText}>Nenhuma partida encontrada.</p>
            ) : (
              <ul className={styles.matchList}>
                {partidasVisiveis.map((partida) => {
                  const won = partida.winner?.player?.id === currentPlayer?.id;
                  const isOpen = openAccordion === partida.id;
                  return (
                    <li key={partida.id} className={styles.accordionItem}>
                      <button
                        type="button"
                        className={styles.matchHistoryItem}
                        onClick={() => handleAccordionToggle(partida.id)}
                        aria-expanded={isOpen}
                      >
                        <span className={styles.matchInfo}>
                          <span className={styles.matchName}>
                            Partida {partida.id} - {partida.name}
                          </span>
                          <span className={styles.matchWinner}>
                            Vencedor: {partida.winner?.player?.username ?? "Não definido"}
                          </span>
                        </span>
                        <span className={`${styles.matchResult} ${won ? styles.win : styles.loss}`}>
                          {won ? "Vitória" : "Derrota"}
                        </span>
                      </button>
                      {isOpen && (
                        <div className={styles.accordionContent}>
                          <h4>Jogadores na Partida:</h4>
                          <ul>
                            {partida.playerGames.map((playerGame) => (
                              <li key={playerGame.id}>
                                <strong>{playerGame.player.username}</strong>
                                {partida.winner?.player?.id === playerGame.player.id
                                  ? " - Vitorioso"
                                  : ""}
                              </li>
                            ))}
                          </ul>
                          <button
                            className={styles.viewFinalStateButton}
                            onClick={() => navigate(`/game/${partida.id}`)}
                          >
                            Ver estado final
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {hasMoreMatches && (
              <button
                className={styles.moreButton}
                onClick={handleLoadMore}
                disabled={isLoadingMore}
              >
                {isLoadingMore ? "Carregando..." : "Ver mais"}
              </button>
            )}
          </section>
        </div>
      </div>
      <AvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        onSelectAvatar={handleAvatarSelect}
      />
    </div>
  );

  if (isInGame) {
    return <div className={styles.overlay}>{profileContent}</div>;
  }

  return profileContent;
}