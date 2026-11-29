import axios from "axios"
import { getUser, getUsers } from "../state/connection.js"
import { createGame, getGames, getGame, joinGame, playCard, resolveTrick, nextRound, cancelGame } from "../state/game.js"

export const handleGameEvents = (io, socket) => {
    // Função utilitária: persiste o saldo do vencedor na API e emite atualização ao socket (se conectado)
    const syncBalance = async (userId, amount) => {
        try {
            const API_HOST = process.env.API_URL
            const { data: json } = await axios.post(`${API_HOST}/api/users/${userId}/update-balance`, { amount })

            // Atualiza a cópia em memória (se o user estiver conectado)
            const users = getUsers()
            for (const [socketId, user] of users) {
                if (String(user.id) === String(userId)) {
                    if (json.new_balance !== undefined) user.coins_balance = json.new_balance
                    io.to(socketId).emit('user-update', user)
                    break
                }
            }

            return json
        } catch (err) {
            console.error('[syncBalance] Erro ao persistir saldo:', err.message)
            throw err
        }
    }

    // Persiste a partida na API para registo (usa token server-side se definido)
    const persistMatch = async (gameObj) => {
        try {
            const API_HOST = process.env.API_URL 
            const token = process.env.API_BEARER_TOKEN || null
            const matchScore = gameObj.matchScore || { player: 0, opponent: 0 }
            const playerMatch = matchScore.player || 0
            const opponentMatch = matchScore.opponent || 0

            const playerHandPoints = gameObj.score?.player ?? 0
            const opponentHandPoints = gameObj.score?.opponent ?? 0

            let winnerId = null
            let loserId = null
            let isDraw = false

            if (playerHandPoints === opponentHandPoints) {
                isDraw = true
            } else if (playerHandPoints > opponentHandPoints) {
                winnerId = gameObj.player1
                loserId = gameObj.player2
            } else {
                winnerId = gameObj.player2
                loserId = gameObj.player1
            }

            const resolvedType = gameObj.type || (gameObj.numCards >= 9 ? '9' : '3')
            const matchFinished = (playerMatch >= 4 || opponentMatch >= 4)

            const payload = {
                type: resolvedType,
                status: 'Ended',
                player1_user_id: gameObj.player1,
                player2_user_id: gameObj.player2,
                winner_user_id: winnerId,
                loser_user_id: loserId,
                is_draw: isDraw,
                player1_points: playerHandPoints,
                player2_points: opponentHandPoints,
                began_at: gameObj.began_at || new Date().toISOString(),
                ended_at: gameObj.ended_at || new Date().toISOString(),
                total_time: gameObj.total_time || null,
                custom: {
                    betAmount: gameObj.betAmount || 0,
                    matchScore,
                    matchFinished,
                    matchPoints: gameObj.matchPoints || { player: 0, opponent: 0 }
                }
            }

            if (gameObj.matchId) {
                payload.match_id = gameObj.matchId
            }

            const headers = {}
            if (token) headers['Authorization'] = `Bearer ${token}`

            const response = await axios.post(`${API_HOST}/api/games`, payload, { headers })
            const savedPayload = response?.data?.data ?? response?.data ?? null

            // Guarda o match_id devolvido na primeira ronda para reutilizar nas seguintes
            if (!gameObj.matchId && savedPayload?.match_id) {
                gameObj.matchId = savedPayload.match_id
            }

            console.log('[persistMatch] Game saved:', savedPayload?.id || savedPayload)
            return savedPayload
        } catch (err) {
            console.error('[persistMatch] Error:', err.message)
            return null
        }
    }

    // --- CORREÇÃO AQUI ---
    // Agora aceita um objeto 'data' e extrai 'difficulty' e 'betAmount'
    socket.on("create-game", async (data) => {
        const user = getUser(socket.id)
        if (!user) return

        // Verifica se 'data' é um objeto (novo frontend) ou argumentos soltos (caso antigo)
        let diff, bet
        
        if (typeof data === 'object' && data !== null) {
            // Novo formato: { difficulty: 'normal', betAmount: 10 }
            diff = data.difficulty
            bet = data.betAmount
        } else {
            // Fallback (caso o socket receba da forma antiga): (diff, bet)
            // Nota: Socket.io trata múltiplos argumentos como uma lista
            // Se o frontend enviar emit('create-game', 'normal', 10), o 'data' aqui seria apenas 'normal'
            // Por isso, para suportar o formato antigo a 100%, terias de mudar a assinatura da função,
            // mas como mudaste o frontend, foca-te no objeto:
            diff = data
            // O segundo argumento 'bet' perder-se-ia aqui se não usasses (...args), 
            // mas como já corrigiste o frontend, vamos assumir o objeto.
        }

        const betAmount = parseFloat(bet) || 0

        if (betAmount > 0 && user.coins_balance < betAmount) {
            return socket.emit("error", "Moedas insuficientes!")
        }

        if (betAmount > 0) {
            try {
                await syncBalance(user.id, -betAmount)
            } catch (err) {
                return socket.emit("error", "Não foi possível reservar a aposta. Tenta novamente.")
            }
        }

        console.log(`[Create Game] User: ${user.nickname}, Diff: ${diff}, Bet: ${betAmount}`)

        const result = createGame(diff, user, betAmount, {
            // A aposta já foi reservada via syncBalance, por isso evitamos duplicar validação
            skipBalanceCheck: betAmount > 0
        })
        
        if (result.error) {
            if (betAmount > 0) {
                try { await syncBalance(user.id, betAmount) } catch (err) { console.error('[create-game] Falha ao devolver aposta:', err.message) }
            }
            return socket.emit("error", result.error)
        }

        socket.join(`game-${result.id}`)
        socket.emit("user-update", user) 
        io.emit("games", getGames())
        socket.emit("game-change", result)
    })

    socket.on("cancel-game", async (gameId) => {
        const user = getUser(socket.id)
        const game = getGame(gameId)
        if (cancelGame(gameId, user)) {
            if (game?.betAmount) {
                try {
                    await syncBalance(user.id, game.betAmount)
                } catch (err) {
                    console.error('[cancel-game] Falha ao devolver aposta:', err.message)
                }
            }
            socket.emit("user-update", user)
            io.emit("games", getGames())
            // Opcional: Avisar quem está na sala que o jogo fechou
            io.to(`game-${gameId}`).emit("game-cancelled")
        }
    })

    socket.on("join-game", async (gameId) => {
        const user = getUser(socket.id)
        if (!user) return

        const currentGame = getGame(gameId)
        if (!currentGame) {
            return socket.emit("error", "Jogo não encontrado ou expirado!")
        }

        const betToCharge = parseFloat(currentGame.betAmount) || 0

        if (betToCharge > 0 && user.coins_balance < betToCharge) {
            return socket.emit("error", "Sem moedas suficientes para cobrir a aposta!")
        }

        if (betToCharge > 0) {
            try {
                await syncBalance(user.id, -betToCharge)
            } catch (err) {
                return socket.emit("error", "Não foi possível reservar a tua aposta. Tenta novamente.")
            }
        }

        const res = joinGame(gameId, user)
        
        if (res === true) {
            socket.join(`game-${gameId}`)
            socket.emit("user-update", user)
            io.emit("games", getGames())
            io.to(`game-${gameId}`).emit("game-change", getGame(gameId))
            setTimeout(() => io.to(`game-${gameId}`).emit("game-ready"), 200)
        } else {
            if (betToCharge > 0) {
                try {
                    await syncBalance(user.id, betToCharge)
                } catch (err) {
                    console.error('[join-game] Falha ao devolver aposta após erro:', err.message)
                }
            }
            socket.emit("error", res.error || "Erro ao entrar na sala")
            io.emit("games", getGames())
        }
    })

    socket.on("play-card", (data) => {
        const game = playCard(data.gameId, data.card, data.userId)
        
        if (game) {
            // Atualiza a mesa para todos
            io.to(`game-${data.gameId}`).emit("game-change", game)
            
            // Se a vaza acabou (ambos jogaram), resolve o vencedor da vaza
            if (game.gameStatus === 'resolving') {
                setTimeout(() => {
                    const updated = resolveTrick(data.gameId)
                    
                    if (updated) {
                        io.to(`game-${data.gameId}`).emit("game-change", updated)

                        const shouldPersistHand = ['ended', 'match_ended'].includes(updated.gameStatus)
                        if (shouldPersistHand && updated.player2) {
                            persistMatch(updated)
                                .then((res) => {
                                    if (res) console.log('[game.js] Hand persisted to API.');
                                    else console.warn('[game.js] Failed to persist hand to API.');
                                })
                                .catch(err => console.error('[game.js] Persist error:', err.message))
                        }
                        
                        // VERIFICAÇÃO CRÍTICA: Alguém ganhou a PARTIDA (4 pontos)?
                        if (updated.gameStatus === 'match_ended') {
                            console.log("--- 🏆 FIM DA PARTIDA DETETADO 🏆 ---");
                            
                            // Determinar vencedor e prémio
                            const winnerId = updated.matchScore.player >= 4 ? updated.player1 : updated.player2
                            
                            // Garante que o betAmount é um número válido
                            const bet = parseFloat(updated.betAmount) || 0
                            const totalPrize = bet * 2 

                            console.log(`> Vencedor ID: ${winnerId}`);
                            console.log(`> Aposta Original: ${bet}`);
                            console.log(`> Prémio a enviar: ${totalPrize}`);

                            if (totalPrize > 0) {
                                // Atualizar saldo na API; o helper trata de sincronizar utilizadores ligados
                                syncBalance(winnerId, totalPrize)
                                    .then(() => {
                                        console.log("✅ Prémio entregue na BD com sucesso.")
                                    })
                                    .catch(err => {
                                        console.error("❌ Erro ao entregar prémio na BD:", err.message)
                                    })
                            } else {
                                console.warn("⚠️ O prémio calculado é 0. Verifique se a aposta foi guardada corretamente.");
                            }
                        }
                    }
                }, 2000)
            }
        }
    })

    socket.on("next-round", (gameID) => {
        const game = nextRound(gameID)
        if (game) io.to(`game-${game.id}`).emit("game-change", game)
    })
}