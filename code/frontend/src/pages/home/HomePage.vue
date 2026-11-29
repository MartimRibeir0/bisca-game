<template>
    <div class="flex flex-col items-center justify-center min-h-[80vh] gap-8 p-4">
        <template v-if="isAdmin">
            <div class="text-center space-y-4 max-w-3xl">
                <p class="text-sm font-semibold uppercase tracking-[0.25em] text-blue-400">Admin Area</p>
                <h1 class="text-4xl md:text-5xl font-bold text-slate-900">Welcome back, Admin</h1>
                <p class="text-slate-500 text-lg">
                    Stay on top of everything: review the latest statistics, audit player history, manage the user base,
                    and monitor the platform economy from one place.
                </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl">
                <Card class="border-slate-200 shadow-lg">
                    <CardHeader>
                        <CardTitle class="flex items-center gap-2 text-xl">
                            <span>📊</span> Platform Statistics
                        </CardTitle>
                        <CardDescription>Overview of players, games, and global KPIs.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button class="w-full" @click="goToStatistics">Open Statistics</Button>
                    </CardContent>
                </Card>

                <Card class="border-slate-200 shadow-lg">
                    <CardHeader>
                        <CardTitle class="flex items-center gap-2 text-xl">
                            <span>👥</span> User Management
                        </CardTitle>
                        <CardDescription>Review player accounts and administrative actions.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button class="w-full" variant="outline" @click="goToUsers">View Users</Button>
                    </CardContent>
                </Card>

                <Card class="border-slate-200 shadow-lg">
                    <CardHeader>
                        <CardTitle class="flex items-center gap-2 text-xl">
                            <span>📜</span> Match History
                        </CardTitle>
                        <CardDescription>Audit recent multiplayer matches and outcomes.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button class="w-full" variant="outline" @click="goToHistory">Inspect History</Button>
                    </CardContent>
                </Card>

                <Card class="border-slate-200 shadow-lg">
                    <CardHeader>
                        <CardTitle class="flex items-center gap-2 text-xl">
                            <span>💼</span> Admin Economy Stats
                        </CardTitle>
                        <CardDescription>Detailed revenue, transactions, and coins flow.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button class="w-full" variant="outline" @click="goToAdminStats">Open Admin Stats</Button>
                    </CardContent>
                </Card>
            </div>
        </template>

        <template v-else>
            <div class="text-center space-y-2">
                <h1 class="text-4xl md:text-6xl font-bold bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">
                    Bisca Game
                </h1>
                <p class="text-slate-500 font-medium">Choose your challenge</p>
            </div>

            <div class="flex flex-col md:flex-row gap-6 w-full max-w-4xl justify-center items-stretch">

                <Card class="w-full md:w-1/2 border-slate-200 shadow-lg hover:shadow-xl transition-shadow">
                    <CardHeader>
                        <CardTitle class="text-2xl font-bold text-center flex items-center justify-center gap-2">
                            <span>👤</span> Single Player
                        </CardTitle>
                        <CardDescription class="text-center">
                            Play against the bot and sharpen your skills
                        </CardDescription>
                    </CardHeader>
                    <CardContent class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Button @click="startSP(3)" variant="outline" class="h-32 flex flex-col gap-2 border-2 hover:bg-green-50 hover:border-green-600 transition-all group">
                            <img :src="three_cards" class="w-13 h-13 object-contain" />
                            <div class="flex flex-col items-center">
                                <span class="font-bold text-lg">Classic (x3)</span>
                                <span class="text-xs text-muted-foreground">3-card hand</span>
                            </div>
                        </Button>

                        <Button @click="startSP(9)" variant="outline" class="h-32 flex flex-col gap-2 border-2 hover:bg-purple-50 hover:border-purple-600 transition-all group">
                            <img :src="nine_cards" class="w-13 h-13 object-contain" />
                            <div class="flex flex-col items-center">
                                <span class="font-bold text-lg">Bisca 9</span>
                                <span class="text-xs text-muted-foreground">9-card hand</span>
                            </div>
                        </Button>
                    </CardContent>
                </Card>

                <Card class="w-full md:w-1/2 border-slate-200 shadow-lg bg-blue-50/20">
                    <CardHeader>
                        <CardTitle class="text-2xl font-bold text-center flex items-center justify-center gap-2 text-blue-600">
                            <span>🌍</span> Multiplayer
                        </CardTitle>
                        <CardDescription class="text-center">
                            Challenge players online
                        </CardDescription>
                    </CardHeader>
                    <CardContent class="flex items-center justify-center h-48">
                        <Button @click="goToLobby" class="w-full h-24 text-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md">
                            Enter Lobby
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </template>
    </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useGameStore } from '@/stores/game'
import { useAuthStore } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { inject, computed } from 'vue'

const gameStore = useGameStore()
const authStore = useAuthStore()
const router = useRouter()
const serverBaseURL = inject('serverBaseURL') 
const three_cards = `${serverBaseURL}/storage/icon_card/3cartas.png`
const nine_cards = `${serverBaseURL}/storage/icon_card/9cartas.png`
const isAdmin = computed(() => authStore.currentUser?.type === 'A')

const startSP = (numCards) => {
  gameStore.cardsPerHand = numCards
  router.push({ name: 'singleplayer'})
}

const goToLobby = () => {
  router.push({ name: 'multiplayer-lobby' })
}

const goToStatistics = () => {
    router.push({ name: 'statistics' })
}

const goToUsers = () => {
    router.push({ name: 'users' })
}

const goToHistory = () => {
    router.push({ name: 'history' })
}

const goToAdminStats = () => {
    router.push({ name: 'admin-stats' })
}
</script>
