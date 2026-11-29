<template>
    <div class="container mx-auto p-4 max-w-4xl space-y-6">
        <h1 class="text-3xl font-bold text-slate-800 mb-6">Lobby Multiplayer</h1>

        <Card>
            <CardHeader><CardTitle class="text-lg">Criar Nova Sala</CardTitle></CardHeader>
            <CardContent class="space-y-4">
                <div class="grid grid-cols-2 gap-2">
                    <Button v-for="level in gameStore.difficulties" :key="level.value" size="sm"
                        @click="selectedDiff = level.value"
                        :variant="selectedDiff === level.value ? 'default' : 'outline'"
                        class="flex flex-col py-3 h-16">
                        <span class="font-semibold">{{ level.label }}</span>
                        <span class="text-xs opacity-70">{{ level.description }}</span>
                    </Button>
                </div>

                <!-- Seção de Apostas -->
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <label class="text-sm font-medium">Valor da Aposta</label>
                        <span class="text-sm text-yellow-600 font-bold">{{ betAmount }} 🪙</span>
                    </div>
                    <input
                        type="range"
                        v-model="betAmount"
                        :min="minBet"
                        :max="maxBet"
                        step="1"
                        class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                    />
                    <div class="flex justify-between text-xs text-gray-500">
                        <span>Mín: {{ minBet }} 🪙</span>
                        <span>Saldo: {{ maxBet }} 🪙</span>
                    </div>
                </div>

                <Button @click="createGame" class="w-full" :disabled="betAmount > maxBet">
                    Criar Jogo ({{ betAmount }} 🪙)
                </Button>
            </CardContent>
        </Card>

        <Card v-if="gameStore.myGames.length > 0" class="border-2 border-blue-200 bg-blue-50/50">
            <CardHeader><CardTitle class="text-lg text-blue-800">Aguardando Oponente...</CardTitle></CardHeader>
            <CardContent>
                <div class="bg-white p-4 rounded border flex justify-between items-center" v-for="game of gameStore.myGames" :key="game.id">
                    <div class="flex items-center gap-2">
                        <div class="animate-pulse text-2xl">⏳</div>
                        <div>
                            <span class="font-bold">Sala #{{ game.id }}</span>
                            <div class="text-sm text-yellow-600 font-semibold">{{ game.betAmount }} 🪙 aposta</div>
                        </div>
                    </div>
                    <Button @click="cancelGame(game)" variant="destructive" size="sm">Cancelar</Button>
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <div class="flex justify-between items-center">
                    <CardTitle class="text-lg">Jogos Disponíveis</CardTitle>
                    <Button @click="refreshList" variant="ghost" size="sm">↻</Button>
                </div>
            </CardHeader>
            <CardContent>
                <div v-if="gameStore.availableGames.length === 0" class="text-center py-8 text-gray-500">
                    <p>Não há jogos disponíveis.</p>
                </div>
                <div v-else class="space-y-3">
                    <div v-for="game of gameStore.availableGames" :key="game.id"
                        class="flex justify-between items-center p-4 border rounded hover:bg-slate-50">
                        <div>
                            <p class="font-medium">Sala #{{ game.id }}</p>
                            <p class="text-sm text-yellow-600 font-semibold">{{ game.betAmount }} 🪙 aposta</p>
                            <p class="text-xs text-gray-500">Criado por: {{ game.created_by_name || 'Desconhecido' }}</p>
                        </div>
                        <Button @click="joinGame(game)" size="sm">Entrar</Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, inject, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/game'
import { useSocketStore } from '@/stores/socket'
import { useAuthStore } from '@/stores/auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const gameStore = useGameStore()
const socketStore = useSocketStore()
const authStore = useAuthStore()
const router = useRouter()
const socket = inject('socket')
const selectedDiff = ref('normal')
const betAmount = ref(10) // Valor inicial da aposta

// Máximo de moedas que o usuário pode apostar
const maxBet = computed(() => {
  return authStore.currentUser?.coins_balance || 0
})

// Valor mínimo da aposta
const minBet = 5

const createGame = () => {
  // 1. Validações básicas
  if (betAmount.value > maxBet.value) {
    alert('Você não tem moedas suficientes!')
    return
  }
  if (betAmount.value < minBet) {
    alert('A aposta mínima é 5 moedas!')
    return
  }

  socketStore.emitCreateGame(
    selectedDiff.value,
    Number(betAmount.value)
  )
}

const joinGame = (game) => {
  if (game.betAmount > maxBet.value) {
    alert('Você não tem moedas suficientes!')
    return
  }
  socketStore.emitJoinGame(game.id) // Passa apenas o ID
}
const refreshList = () => {
  console.log('[Lobby] refreshList called - using direct socket')
  if (socket) {
    socket.emit('get-games')
  } else {
    console.error('[Lobby] Socket not available')
  }
}
const cancelGame = (game) => socketStore.emitCancelGame(game.id)

const handleGameReady = () => {
    router.push({ name: 'multiplayer' })
}

onMounted(() => {
    socketStore.emitGetGames()
    window.addEventListener('game-ready', handleGameReady)
})

onUnmounted(() => {
    window.removeEventListener('game-ready', handleGameReady)
})
</script>
