// state/game.js

const games = new Map()
let currentGameID = 0

// Hierarquia das cartas na Bisca
const hierarchy = { '2': 1, '3': 2, '4': 3, '5': 4, '6': 5, 'QUEEN': 6, 'JACK': 7, 'KING': 8, '7': 9, 'ACE': 10 };

// Função auxiliar para gerar o baralho
const generateDeck = () => {
    const deck = []
    const suits = ['HEARTS', 'SPADES', 'DIAMONDS', 'CLUBS']
    const ranks = ['2', '3', '4', '5', '6', 'QUEEN', 'JACK', 'KING', '7', 'ACE']
    const values = { '2': 0, '3': 0, '4': 0, '5': 0, '6': 0, 'QUEEN': 2, 'JACK': 3, 'KING': 4, '7': 10, 'ACE': 11 };
    
    suits.forEach(suit => {
        ranks.forEach(rank => {
            deck.push({ suit, rank, points: values[rank], id: `${rank}-${suit}` })
        })
    })
    // Baralhar
    return deck.sort(() => Math.random() - 0.5)
}

// --- CRIAÇÃO DO JOGO (COM LOGS DE DEBUG) ---
export const createGame = (numCards, user, betAmount = 0, options = {}) => {
    const { skipBalanceCheck = false } = options
    // LOGS PARA DEBUG DA APOSTA
    console.log("--- [GAME.JS] DEBUG CREATE GAME ---")
    console.log(`Criador: ${user.nickname} (ID: ${user.id})`)
    console.log(`Saldo Atual: ${user.coins_balance}`)
    console.log(`Aposta Recebida (raw):`, betAmount)

    const bet = parseFloat(betAmount) || 0
    console.log(`Aposta Processada: ${bet}`)

    if (!skipBalanceCheck && user.coins_balance < bet) {
        console.error("Erro: Saldo insuficiente.")
        return { error: "Moedas insuficientes!" }
    }

    currentGameID++
    
    const parsedCards = parseInt(numCards)
    const gameType = parsedCards >= 9 ? '9' : '3'

    const game = {
        id: currentGameID.toString(),
        numCards: parsedCards,
        type: gameType,
        betAmount: bet, // O valor é guardado aqui
        creator: user.id,
        created_by_name: user.nickname, // Útil para mostrar no lobby
        player1: user.id,
        player2: null,
        deck: generateDeck(),
        playerHand: [],
        opponentHand: [],
        table: { player: null, opponent: null },
        trumpCard: null,
        turn: 'player1',
        leadPlayer: null,
        score: { player: 0, opponent: 0 },
        matchScore: { player: 0, opponent: 0 },
        matchPoints: { player: 0, opponent: 0 },
        matchId: null,
        gameStatus: 'idle',
        began_at: null,
        ended_at: null,
        total_time: null
    }

    games.set(game.id, game)
    return game
}

// --- ENTRAR NO JOGO ---
export const joinGame = (gameID, user2) => {
    const game = games.get(gameID.toString())

    if (!game || !game.deck) {
        return { error: "Jogo não encontrado ou expirado!" }
    }

    if (game.player2) return { error: "Sala cheia!" }
    
    // Verificar se o oponente tem saldo
    if (user2.coins_balance < game.betAmount) {
        return { error: "Sem moedas suficientes para cobrir a aposta!" }
    }

    game.player2 = user2.id
    game.started = true
    if (!game.began_at) {
        game.began_at = new Date().toISOString()
    }

    // Define o trunfo (última carta)
    game.trumpCard = game.deck[game.deck.length - 1]

    // Distribui as cartas iniciais
    const count = game.numCards || 3
    game.playerHand = game.deck.splice(0, count)
    game.opponentHand = game.deck.splice(0, count)
    
    game.gameStatus = 'playing'
    
    console.log(`[GAME] Jogador ${user2.nickname} entrou no jogo ${gameID}. Aposta: ${game.betAmount}`)
    
    return true
}

// --- CANCELAR JOGO ---
export const cancelGame = (gameID, user) => {
    const game = games.get(gameID.toString())
    if (game && game.gameStatus === 'idle' && String(game.creator) === String(user.id)) {
        games.delete(gameID.toString())
        console.log(`[GAME] Jogo ${gameID} cancelado. Reembolso: ${game.betAmount}`)
        return true
    }
    return false
}

export const getGames = () => Array.from(games.values())
export const getGame = (gameID) => games.get(gameID.toString())

// --- JOGAR CARTA ---
export const playCard = (gameID, card, userID) => {
    const game = games.get(gameID.toString())
    if (!game || game.gameStatus !== 'playing') return null
    
    const uID = userID.toString()
    const isP1 = uID === game.player1.toString()
    const isP2 = uID === game.player2.toString()

    // Regra de assistir ao naipe (se o baralho acabou)
    if (game.deck.length === 0) {
        const tableCard = isP1 ? game.table.opponent : game.table.player
        if (tableCard) {
            const hand = isP1 ? game.playerHand : game.opponentHand
            const hasSuit = hand.some(c => c.suit === tableCard.suit)
            if (hasSuit && card.suit !== tableCard.suit) return null
        }
    }

    // Define quem jogou primeiro nesta vaza
    if (!game.table.player && !game.table.opponent) game.leadPlayer = isP1 ? 'player1' : 'player2'

    if (isP1 && game.turn === 'player1' && !game.table.player) {
        game.table.player = card
        game.playerHand = game.playerHand.filter(c => c.id !== card.id)
        game.turn = 'player2'
    } else if (isP2 && game.turn === 'player2' && !game.table.opponent) {
        game.table.opponent = card
        game.opponentHand = game.opponentHand.filter(c => c.id !== card.id)
        game.turn = 'player1'
    } else {
        return null // Não é a vez deste jogador ou jogada inválida
    }

    if (game.table.player && game.table.opponent) game.gameStatus = 'resolving'
    return game
}

// --- RESOLVER VAZA E FINAL DE JOGO ---
export const resolveTrick = (gameID) => {
    const game = games.get(gameID.toString())
    if (!game) return null

    const pCard = game.table.player
    const oCard = game.table.opponent
    const tSuit = game.trumpCard.suit
    const p1Opened = (game.leadPlayer === 'player1')

    let firstCardWins = true
    const first = p1Opened ? pCard : oCard
    const second = p1Opened ? oCard : pCard

    // Lógica de quem ganha a vaza
    if (pCard.suit === oCard.suit) {
        if (hierarchy[second.rank] > hierarchy[first.rank]) firstCardWins = false
    } else if (second.suit === tSuit) {
        firstCardWins = false
    }

    let trickWinner = p1Opened ? (firstCardWins ? 'player1' : 'player2') : (firstCardWins ? 'player2' : 'player1')
    
    // Adicionar pontos ao vencedor da vaza
    game.score[trickWinner === 'player1' ? 'player' : 'opponent'] += (pCard.points + oCard.points)

    // Limpar mesa e definir turno
    game.table = { player: null, opponent: null }
    game.turn = trickWinner
    game.leadPlayer = null

    // Biscar cartas do baralho
    if (game.deck.length > 0) {
        const pA = trickWinner === 'player1' ? game.playerHand : game.opponentHand
        const pB = trickWinner === 'player1' ? game.opponentHand : game.playerHand
        
        pA.push(game.deck.shift())
        if (game.deck.length > 0) pB.push(game.deck.shift())
    }

    // Verificar Fim de Jogo (Pontuação Bisca)
    if (game.playerHand.length === 0 && game.deck.length === 0) {
        const pP = game.score.player
        const oP = game.score.opponent
        
        // Atualiza totais acumulados de pontos deste match
        if (!game.matchPoints) game.matchPoints = { player: 0, opponent: 0 }
        game.matchPoints.player += pP
        game.matchPoints.opponent += oP

        // Atribuição de pontos de partida (1, 2 ou 4 pontos)
        if (pP >= 61) game.matchScore.player += (pP === 120 ? 4 : (pP >= 91 ? 2 : 1))
        if (oP >= 61) game.matchScore.opponent += (oP === 120 ? 4 : (oP >= 91 ? 2 : 1))

        // Verificar se alguém ganhou a Partida (4 pontos)
        if (game.matchScore.player >= 4 || game.matchScore.opponent >= 4) {
            game.gameStatus = 'match_ended'
            game.ended_at = new Date().toISOString()
            if (game.began_at) {
                const end = new Date(game.ended_at)
                const start = new Date(game.began_at)
                game.total_time = Math.max(1, Math.round((end - start) / 1000))
            }
            
            const winnerId = game.matchScore.player >= 4 ? game.player1 : game.player2
            const totalPrize = game.betAmount * 2

            console.log(`[GAME] Fim da partida ${gameID}. Vencedor: ${winnerId}. Prémio: ${totalPrize}`)

        } else {
            game.gameStatus = 'ended' // Apenas acabou a ronda, mas a partida continua
        }
    } else {
        game.gameStatus = 'playing'
    }
    
    return game
}

// --- PRÓXIMA RONDA (Se ninguém tiver chegado aos 4 pontos) ---
export const nextRound = (gameID) => {
    const game = games.get(gameID.toString())
    if (!game) return null
    
    // Reinicia o baralho e mãos
    game.deck = generateDeck()
    game.trumpCard = game.deck[game.deck.length - 1]
    
    const count = game.numCards || 3
    game.playerHand = game.deck.splice(0, count)
    game.opponentHand = game.deck.splice(0, count)
    
    game.table = { player: null, opponent: null }
    game.score = { player: 0, opponent: 0 }
    game.gameStatus = 'playing'
    
    return game
}