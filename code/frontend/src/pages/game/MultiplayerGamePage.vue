<template>
  <div class="min-h-screen bg-slate-900 p-2 md:p-4 flex flex-col">
    <div v-if="!gameStore.multiplayerGameId" class="flex-1 flex items-center justify-center text-white text-center">
        <div>
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p>A carregar partida...</p>
        </div>
    </div>

    <template v-else>
        <div v-if="gameStore.gameStatus === 'ended' || gameStore.gameStatus === 'match_ended'"
             class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
           <div class="bg-white p-8 rounded-xl shadow-2xl max-w-sm w-full text-center space-y-4 border-4 border-yellow-500">
               <h1 class="text-3xl font-black text-black uppercase tracking-tighter">
                 {{ gameStore.gameStatus === 'match_ended' ? '🏆 Fim da Partida' : '🃏 Fim da Rodada' }}
               </h1>

               <div class="bg-slate-100 p-4 rounded-lg border-2 border-slate-200">
                   <h3 class="text-xs font-bold text-slate-500 mb-1 uppercase tracking-widest">Riscas Acumuladas</h3>
                   <div class="text-4xl font-black text-slate-900">
                       {{ gameStore.matchScore.player }} — {{ gameStore.matchScore.opponent }}
                   </div>
               </div>

               <div class="text-slate-600 font-medium italic">
                   Pontos desta rodada: {{ gameStore.score.player }} vs {{ gameStore.score.opponent }}
               </div>

               <button
                   v-if="gameStore.gameStatus === 'ended'"
                   @click="handleNextRound"
                   class="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-bold transition-colors shadow-lg"
               >
                   Próxima Rodada
               </button>

               <button @click="handleLeave" class="w-full bg-slate-200 text-slate-800 py-3 rounded-lg hover:bg-slate-300 font-bold transition-colors">
                 Sair para o Lobby
               </button>
           </div>
        </div>

        <BiscaBoard
          v-else
          :deckCount="gameStore.deck.length"
          :trumpCard="gameStore.trumpCard"
          :turn="gameStore.turn"
          :player="{ hand: gameStore.playerHand, score: gameStore.score.player }"
          :opponent="{ handCount: gameStore.opponentHandCount, score: gameStore.score.opponent }"
          :table="gameStore.table"
          :matchScore="gameStore.matchScore"
          @play-card="handlePlayCard"
        />
    </template>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'
import { useSocketStore } from '@/stores/socket'
import BiscaBoard from '@/components/game/BiscaBoard.vue'
import { toast } from 'vue-sonner'

const gameStore = useGameStore()
const authStore = useAuthStore()
const socketStore = useSocketStore()
const router = useRouter()

const handlePlayCard = (index) => {
    // 1. Verificações de segurança
    if (gameStore.turn !== 'player') return;
    if (!gameStore.multiplayerGameId) return;

    const card = gameStore.playerHand[index];

    // 2. CORREÇÃO: Verifica se o socketStore e o socket estão ativos
    if (socketStore.socket) {
        socketStore.socket.emit("play-card", {
            gameId: gameStore.multiplayerGameId,
            card: card,
            userId: authStore.currentUser.id
        });
    } else {
        console.error("Socket não inicializado!");
        toast.error("Erro de ligação ao servidor.");
    }
}

const handleNextRound = () => {
    // Emite o evento para o servidor resetar a rodada mas manter as marks
    socketStore.socket.emit("next-round", gameStore.multiplayerGameId);
}

const handleLeave = () => {
    socketStore.emitLeaveGame(gameStore.multiplayerGameId)
    router.push({ name: 'multiplayer-lobby' })
}

onMounted(() => {
    if (!gameStore.multiplayerGameId) {
        toast.error("Erro: Nenhum jogo ativo.")
        router.push({ name: 'multiplayer-lobby' })
    }
})
</script>
