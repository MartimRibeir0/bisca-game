import { defineStore } from 'pinia'
import { inject, ref } from 'vue'
import { useAuthStore } from './auth'
import { useGameStore } from './game'

export const useSocketStore = defineStore('socket', () => {
  const socket = inject('socket')
  const authStore = useAuthStore()
  const gameStore = useGameStore()
  const joined = ref(false)

  // --- 1. LÓGICA DE CONEXÃO ---
  const handleConnection = () => {
    socket.on('connect', () => {
      console.log(`[Socket] Connected: ${socket.id}`)
      if (authStore.isLoggedIn && !joined.value) {
        emitJoin(authStore.currentUser)
      }
    })

    socket.on('disconnect', () => {
      joined.value = false
      console.log(`[Socket] Disconnected`)
    })
  }

  // --- 2. GESTÃO DE AUTENTICAÇÃO ---
  const emitJoin = (user) => {
    if (joined.value || !user) return
    console.log(`[Socket] Joining Server as ${user.id}`)
    socket.emit('join', user)
    joined.value = true
  }

  const emitLeave = () => {
    socket.emit('leave')
    console.log(`[Socket] Leaving Server`)
    joined.value = false
  }

  const handleAuthEvents = () => {
    window.addEventListener('auth-login', (event) => {
      if (!joined.value) {
        emitJoin(event.detail)
      }
    })

    window.addEventListener('auth-logout', () => {
      if (joined.value) {
        emitLeave()
      }
    })
  }

  // --- 3. EVENTOS DE JOGO (RECEBER) ---
  const handleGameEvents = () => {
    socket.on('games', (games) => {
        gameStore.setGames(games, authStore.currentUser?.id)
    })

    socket.on('game-change', (game) => {
        console.log('[Socket] Game update received')
        gameStore.setMultiplayerGame(game, authStore.currentUser?.id)
    })

    // --- NOVO: RECEBER ATUALIZAÇÃO DE SALDO ---
    socket.on('user-update', (user) => {
        console.log('[Socket] User update received (Saldo):', user.coins_balance)
        if (authStore.currentUser) {
            // Isto atualiza instantaneamente a barra de moedas no topo
            authStore.currentUser = user 
        }
    })
    // ------------------------------------------

    socket.on('game-ready', () => {
        window.dispatchEvent(new CustomEvent('game-ready'))
    })

    socket.on('error', (msg) => {
        console.error('Socket Error:', msg)
    })
  }

  // --- 4. ACÇÕES DE JOGO (ENVIAR) ---
  const emitGetGames = () => {
    socket.emit('get-games')
  }

  const emitCreateGame = (difficulty, betAmount) => {
    // CORREÇÃO: Enviar como um ÚNICO objeto { }
    // Assim o backend recebe 'data' e consegue ler data.difficulty e data.betAmount
    socket.emit('create-game', { difficulty, betAmount })
  }

  const emitJoinGame = (gameId) => {
    socket.emit('join-game', gameId, authStore.currentUser.id)
  }

  const emitPlayCard = (gameId, card, userId) => {
    // ENVIAR COMO OBJETO PARA O BACKEND NÃO CRASHAR
    socket.emit('play-card', { gameId, card, userId })
  }

  const emitNextRound = (gameId) => {
    socket.emit('next-round', gameId)
  }

  const emitLeaveGame = (gameId) => {
    socket.emit('leave-game', gameId)
  }

  const emitCancelGame = (gameId) => {
    socket.emit('cancel-game', gameId)
  }

  // --- 5. O RETURN ---
  return {
    socket,
    joined,
    handleConnection,
    handleAuthEvents, 
    emitJoin,
    emitLeave,
    emitGetGames,
    handleGameEvents,
    emitJoinGame,
    emitPlayCard,
    emitNextRound,
    emitLeaveGame,
    emitCreateGame,
    emitCancelGame
  }
})