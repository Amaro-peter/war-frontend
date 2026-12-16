import style from "./home.module.css"
import logo from "../../assets/war_logo.png"
import { Link, useNavigate } from "react-router-dom"
import { useAuthStore } from "../../store/useAuthStore"
import { useLobbyStore } from "../../store/lobbyStore"
import { useCallback, useState } from "react"
import { useLobbyWebSocket } from "../../hook/useWebSocket"
import { useGame } from "../../hook/useGame"
import SinglePlayerModal from "../../components/SinglePlayerModal/SinglePlayerModal"
import { BOT_NAMES } from "../../components/SinglePlayerModal/botNames"

const CREATE_ERROR = "Não foi possível criar a partida. Tente novamente.";

export default function Home(){
    const { clearUser } = useAuthStore();
    const navigate = useNavigate();
    const { createLobby } = useLobbyWebSocket();
    const { addBot } = useGame();

    const [showBotModal, setShowBotModal] = useState(false);
    const [progressMessage, setProgressMessage] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleLogout = () => {
        clearUser();
        navigate("/login");
    };

    const handleSinglePlayer = () => {
        setErrorMessage(null);
        setShowBotModal(true);
    };

    const handleCancelBotModal = useCallback(() => {
        setShowBotModal(false);
        setErrorMessage(null);
    }, []);

    const handleCreateSinglePlayerLobby = async (botCount: number) => {
        if (progressMessage !== null) return;

        setErrorMessage(null);
        setProgressMessage("Criando partida…");
        try {
            const lobbyName = `SinglePlayer - ${new Date().toLocaleTimeString()}`;
            await createLobby(lobbyName);

            const lobbyId = useLobbyStore.getState().currentLobbyId;
            if (!lobbyId) {
                throw new Error("Falha ao obter ID do lobby");
            }

            // Aguarda um pouco para o lobby ser completamente criado
            await new Promise(resolve => setTimeout(resolve, 500));

            const botsToAdd = BOT_NAMES.slice(0, botCount);
            for (const [index, botName] of botsToAdd.entries()) {
                setProgressMessage(`Adicionando bots (${index + 1} de ${botsToAdd.length})…`);
                try {
                    await addBot(lobbyId, botName);
                    // Pequeno delay entre bots
                    await new Promise(resolve => setTimeout(resolve, 200));
                } catch (error) {
                    console.error(`Erro ao adicionar bot ${botName}:`, error);
                }
            }

            setShowBotModal(false);
        } catch (error) {
            console.error("Erro ao criar lobby single player:", error);
            setErrorMessage(CREATE_ERROR);
        } finally {
            setProgressMessage(null);
        }
    };

    return(
        <div className={style.container}>
            <img src={logo} alt="" />
            <div className={style.buttons}>
                <button onClick={()=>navigate("/profile")}><Link to="/profile">Perfil</Link></button>
                <button onClick={handleSinglePlayer}>SinglePlayer</button>
                <button onClick={()=>navigate("/hub")}><Link to="/hub">MultiPlayer</Link></button>
                <button onClick={handleLogout}>Logout</button>
            </div>

            {showBotModal && (
                <SinglePlayerModal
                    isOpen
                    onCancel={handleCancelBotModal}
                    onConfirm={handleCreateSinglePlayerLobby}
                    progressMessage={progressMessage}
                    errorMessage={errorMessage}
                />
            )}
        </div>
    )
}
