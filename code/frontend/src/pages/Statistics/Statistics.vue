<template>
  <div class="max-w-7xl mx-auto p-6 space-y-8">
    
    <div class="text-center">
      <h1 class="text-3xl font-bold text-slate-900">Platform Statistics</h1>
      <p class="text-slate-500 mt-2">Data and metrics about the Bisca Game</p>
    </div>

    <div class="flex justify-center border-b border-slate-200 mb-6">
      <nav class="-mb-px flex space-x-8" aria-label="Tabs">
        <button
          @click="changeTab('public')"
          :class="[
            currentTab === 'public'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300',
            'whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors'
          ]"
        >
          General
        </button>

        <button
          v-if="authStore.currentUser && authStore.currentUser.type === 'P'"
          @click="changeTab('player')"
          :class="[
            currentTab === 'player'
              ? 'border-green-500 text-green-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300',
            'whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors'
          ]"
        >
          My Statistics
        </button>

        <button
          v-if="authStore.currentUser && authStore.currentUser.type === 'A'"
          @click="changeTab('admin')"
          :class="[
            currentTab === 'admin'
              ? 'border-purple-500 text-purple-600'
              : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300',
            'whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors'
          ]"
        >
          Administration
        </button>
      </nav>
    </div>

   <div v-if="currentTab === 'player' && authStore.currentUser?.type === 'P'">
      
      <div v-if="isPlayerLoading" class="text-center py-10">
        <p class="text-lg text-slate-600 animate-pulse">Loading your data...</p>
      </div>

      <div v-else class="space-y-8">
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 text-center">
             <p class="text-sm font-medium text-slate-500 uppercase tracking-wider">Games Played</p>
             <p class="text-4xl font-extrabold text-slate-800 mt-2">{{ myStats.totalGames }}</p>
           </div>
           <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 text-center">
             <p class="text-sm font-medium text-slate-500 uppercase tracking-wider">Wins</p>
             <p class="text-4xl font-extrabold text-green-600 mt-2">{{ myStats.totalWins }}</p>
           </div>
           <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 text-center">
             <p class="text-sm font-medium text-slate-500 uppercase tracking-wider">Win Rate</p>
             <p class="text-4xl font-extrabold text-blue-600 mt-2">{{ winRate }}%</p>
           </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div class="bg-slate-50 px-6 py-4 border-b border-slate-200">
                <h3 class="font-bold text-slate-800">Recent Games History</h3>
             </div>
             <div class="overflow-x-auto">
                <table class="w-full text-sm text-left">
                     <thead class="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
                        <tr>
                            <th class="px-6 py-3">Date</th>
                            <th class="px-6 py-3">Opponent</th>
                            <th class="px-6 py-3 text-center">Score (Marks)</th>
                            <th class="px-6 py-3 text-right">Result</th>
                        </tr>
                     </thead>
                     <tbody class="divide-y divide-slate-100">
                        <tr v-for="(game, index) in myStats.history" :key="index">
                            <td class="px-6 py-4 text-slate-500 whitespace-nowrap">{{ formatDate(game.date) }}</td>
                             <td class="px-6 py-4 font-medium text-slate-900">{{ game.opponent }}</td>
                             <td class="px-6 py-4 text-center">
                               <div class="inline-flex items-center gap-3 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                                 <div class="flex gap-1" title="You">
                                   <span
                                     v-for="n in (game.my_marks_won || 0)"
                                     :key="`me-${index}-${n}`"
                                     class="w-1 h-4 rounded-sm bg-blue-600"
                                   ></span>
                                   <span v-if="!game.my_marks_won" class="text-gray-400 font-mono text-xs">0</span>
                                 </div>
                                 <span class="text-slate-400">/</span>
                                 <div class="flex gap-1" title="Opponent">
                                   <span
                                     v-for="n in (game.opponent_marks_won || 0)"
                                     :key="`op-${index}-${n}`"
                                     class="w-1 h-4 rounded-sm bg-gray-500"
                                   ></span>
                                   <span v-if="!game.opponent_marks_won" class="text-gray-400 font-mono text-xs">0</span>
                                 </div>
                               </div>
                             </td>
                             <td class="px-6 py-4 text-right">
                               <span v-if="game.result === 'WIN'"
                                 class="text-green-700 font-bold bg-green-50 px-3 py-1 rounded-full text-xs uppercase border border-green-100">
                                 WIN
                               </span>
                               <span v-else-if="game.result === 'LOSS'"
                                 class="text-red-700 font-bold bg-red-50 px-3 py-1 rounded-full text-xs uppercase border border-red-100">
                                 LOSS
                               </span>
                               <span v-else class="text-gray-600 bg-gray-100 px-3 py-1 rounded-full text-xs uppercase">
                                 {{ game.result || 'N/A' }}
                               </span>
                             </td>
                        </tr>
                     </tbody>
                </table>
             </div>
        </div>
        <div v-if="myStats.decks && myStats.decks.length > 0" class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div class="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
            <h3 class="font-bold text-slate-800 flex items-center gap-2">
              <span>🃏</span> Card Collection Progress
            </h3>
            <RouterLink to="/card-packs" class="text-xs text-blue-600 hover:underline">Visit Shop &rarr;</RouterLink>
          </div>
            
          <div class="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div
              v-for="deck in myStats.decks"
              :key="deck.id"
              class="relative overflow-hidden rounded-2xl border transition-all hover:shadow-lg"
              :class="deck.is_owned ? 'border-green-400 ring-2 ring-green-100 bg-green-50/40' : 'border-slate-200 bg-white'"
            >
              <div v-if="deck.is_owned" class="absolute top-3 right-3 bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-full">
                OWNED
              </div>

              <div class="p-5 space-y-4">
                <div class="flex items-start justify-between gap-4">
                  <div>
                    <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{{ getDeckTypeLabel(deck) }}</p>
                    <h4 class="text-lg font-bold text-slate-900">{{ deck.name }}</h4>
                  </div>
                  <span v-if="deck.type === 'COINS' && deck.price" class="text-sm font-bold text-yellow-600">{{ deck.price }} 💰</span>
                </div>

                <div class="aspect-video bg-slate-100 rounded-lg flex items-center justify-center overflow-hidden">
                  <img :src="`${serverBaseURL}/storage/card_decks/${deck.image}`" class="object-contain h-full w-full p-2">
                </div>

                <div
                  v-if="(deck.type === 'WINS' || deck.type === 'POINTS') && !deck.is_owned"
                  class="space-y-2"
                >
                  <div class="flex justify-between text-sm">
                    <span>Progress</span>
                    <span v-if="deck.type === 'WINS'" class="font-medium">
                      {{ deck.user_progress }} / {{ deck.wins_required }} Matches
                    </span>
                    <span v-else class="font-medium">
                      {{ deck.user_progress }} / {{ deck.wins_required }} Games ({{ deck.min_points_required }}+ pts)
                    </span>
                  </div>
                  <Progress
                    :model-value="Math.min(100, (deck.user_progress / deck.wins_required) * 100)"
                    class="h-2"
                  />
                </div>
                <div v-else class="text-[11px] text-slate-500 text-right">
                  <span v-if="deck.is_owned">In your collection</span>
                  <span v-else-if="deck.type === 'COINS' && deck.price">Buy for {{ deck.price }} coins in the shop.</span>
                  <span v-else-if="deck.type === 'FREE'">Claim for free in the shop.</span>
                  <span v-else>Unlock via Card Pack Shop.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
  </div>

    <div v-if="currentTab === 'public'">
      <div v-if="isLoading" class="text-center py-10">
        <p class="text-lg text-slate-600 animate-pulse">Loading statistics...</p>
      </div>

      <div v-else class="space-y-8 max-w-4xl mx-auto">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-500 uppercase tracking-wider">Total Players</p>
              <p class="text-4xl font-extrabold text-blue-600 mt-2">{{ publicStats.totalPlayers }}</p>
            </div>
            <div class="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl">
              👥
            </div>
          </div>

          <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-500 uppercase tracking-wider">Multiplayer Games</p>
              <p class="text-4xl font-extrabold text-green-600 mt-2">{{ publicStats.totalMultiplayerGames }}</p>
            </div>
            <div class="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center text-2xl">
              🎮
            </div>
          </div>
        </div>

        <div class="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div class="bg-slate-50 p-4 border-b border-slate-200">
            <h2 class="font-bold text-slate-800 flex items-center gap-2">
              <span>🃏</span> Top Winners (Games)
            </h2>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left">
              <thead class="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
                <tr>
                  <th class="px-6 py-3 w-12 text-center">#</th>
                  <th class="px-6 py-3">Player</th>
                  <th class="px-6 py-3 text-right">Wins</th>
                  <th class="px-6 py-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-if="publicStats.topWinners.length === 0">
                  <td colspan="4" class="px-6 py-8 text-center text-slate-400 italic">
                    Not enough data for ranking yet.
                  </td>
                </tr>
                <tr
                  v-for="(winner, index) in publicStats.topWinners"
                  :key="index"
                  class="hover:bg-slate-50 transition-colors"
                >
                  <td class="px-6 py-4 text-center font-bold text-lg">
                    <span v-if="index === 0">🥇</span>
                    <span v-else-if="index === 1">🥈</span>
                    <span v-else-if="index === 2">🥉</span>
                    <span v-else>{{ index + 1 }}</span>
                  </td>
                  <td class="px-6 py-4">
                    <div class="flex items-center gap-3">
                      <img
                        :src="getAvatarUrl(winner.photo_avatar_filename)"
                        @error="handleImageError"
                        alt="Avatar"
                        class="w-10 h-10 rounded-full object-cover bg-slate-200 border border-slate-300"
                      >
                      <span class="font-semibold text-slate-900">{{ winner.nickname }}</span>
                    </div>
                  </td>
                  <td class="px-6 py-4 text-right font-bold text-blue-700">{{ winner.total_wins }}</td>
                  <td class="px-6 py-4 text-right font-mono text-slate-600">{{ winner.total_score }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>  
    </div>

    <div v-if="currentTab === 'admin' && authStore.currentUser?.type === 'A'">
      <div v-if="isAdminLoading" class="text-center py-10">
        <p class="text-lg text-slate-600 animate-pulse">Loading financial data...</p>
      </div>

      <div v-else class="space-y-8">
        
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 class="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span>💰</span> Revenue (€) per Month
            </h3>
            <div class="h-64 relative">
               <Bar v-if="chartDataPurchases" :data="chartDataPurchases" :options="chartOptions" />
               <p v-else class="text-center text-slate-400 mt-10">No purchase data.</p>
            </div>
          </div>

          <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 class="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span>💳</span> Payment Methods
            </h3>
            <div class="h-64 relative flex justify-center">
               <Doughnut v-if="chartDataPayments" :data="chartDataPayments" :options="chartOptions" />
               <p v-else class="text-center text-slate-400 mt-10">No payment data.</p>
            </div>
          </div>

          <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 class="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span>🪙</span> Economy (Earned vs Spent)
            </h3>
            <div class="h-64 relative flex justify-center">
               <Doughnut v-if="chartDataCoins" :data="chartDataCoins" :options="chartOptions" />
               <p v-else class="text-center text-slate-400 mt-10">No transaction data.</p>
            </div>
          </div>

          <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 class="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span>📈</span> Activity (Total Games)
            </h3>
            <div class="h-64 relative w-full">
                <Line v-if="chartDataGamesTotal" :data="chartDataGamesTotal" :options="chartOptionsLine" />
                <p v-else class="text-center text-slate-400 mt-10">No activity data.</p>
            </div>
          </div>

        </div> <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div class="flex items-center justify-between mb-6">
            <h3 class="text-lg font-bold text-slate-800 flex items-center gap-2">
              <span>📊</span> Activity Breakdown (Bisca 3 vs Bisca 9)
            </h3>
            <div class="flex gap-4 text-xs font-medium">
               <div class="flex items-center gap-1"><div class="w-3 h-3 bg-blue-500 rounded-full"></div> Bisca de 3</div>
               <div class="flex items-center gap-1"><div class="w-3 h-3 bg-orange-500 rounded-full"></div> Bisca de 9</div>
            </div>
          </div>
          
          <div class="h-80 w-full relative">
              <Line v-if="chartDataGamesByType" :data="chartDataGamesByType" :options="chartOptionsLine" />
              <p v-else class="text-center text-slate-400 mt-20">No activity data yet.</p>
          </div>
        </div>

        <div class="bg-slate-900 text-white p-6 rounded-xl flex flex-wrap justify-around gap-4 items-center shadow-lg">
            <div class="text-center">
                <p class="text-slate-400 text-sm uppercase font-semibold">Total Revenue</p>
                <p class="text-2xl font-bold mt-1">{{ totalRevenue }} €</p>
            </div>
            
            <div class="hidden md:block w-px h-12 bg-slate-700"></div>

            <div class="text-center">
                <p class="text-slate-400 text-sm uppercase font-semibold">Coins in Circulation</p>
                <p class="text-2xl font-bold text-yellow-400 mt-1">{{ coinsBalance }} 🪙</p>
            </div>

            <div class="hidden md:block w-px h-12 bg-slate-700"></div>

            <div class="text-center">
                <p class="text-slate-400 text-sm uppercase font-semibold">Avg. Duration / Game</p>
                <p class="text-2xl font-bold text-blue-400 mt-1">
                    {{ formatDuration(adminStats.averageGameTime) }}
                </p>
            </div>
        </div>

      </div>
    </div>

    <div class="flex justify-center mt-6">
       <button 
         @click="refreshData" 
         class="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors text-sm font-medium"
       >
         Refresh Data
       </button>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue' // <--- ADICIONEI INJECT
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { useAPIStore } from '@/stores/api'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js'
import { Bar, Doughnut, Line } from 'vue-chartjs'
import { Progress } from '@/components/ui/progress'

// --- 1. CONFIGURAÇÃO BASE URL (INJETADA) ---
const apiBaseURL = inject('apiBaseURL')
const serverBaseURL = inject('serverBaseURL')

// --- 2. CHART.JS CONFIGURATION ---
ChartJS.register(
  CategoryScale, 
  LinearScale, 
  BarElement, 
  PointElement, 
  LineElement, 
  Title, 
  Tooltip, 
  Legend, 
  ArcElement,
  Filler
)

// --- 3. STATE AND STORES ---
const authStore = useAuthStore()
const apiStore = useAPIStore()
const currentTab = ref('public')
const isLoading = ref(false)
const isAdminLoading = ref(false)
const isPlayerLoading = ref(false) 

// Public Data
const publicStats = ref({
  totalPlayers: 0,
  totalGames: 0,
  totalMultiplayerGames: 0,
  topWinners: []
})

// Admin Data
const adminStats = ref({
  purchases: [],
  coins: { earned: 0, spent: 0 },
  gamesPerDay: [],
  averageGameTime: 0,
  paymentTypes: []
})

// Player Data
const myStats = ref({
  totalGames: 0,
  totalWins: 0,
  totalLosses: 0,
  history: [],
  decks: []
})

// --- 4. COMPUTED DATA ---

// A. Win Rate (Player)
const winRate = computed(() => {
  if (!myStats.value.totalGames) return 0
  return Math.round((myStats.value.totalWins / myStats.value.totalGames) * 100)
})

// B. Admin Charts
const chartDataPurchases = computed(() => {
  if (!adminStats.value.purchases?.length) return null
  return {
    labels: adminStats.value.purchases.map(p => p.month),
    datasets: [{
      label: 'Sales Volume (€)',
      backgroundColor: '#3b82f6',
      data: adminStats.value.purchases.map(p => p.total),
      borderRadius: 4
    }]
  }
})

const chartDataPayments = computed(() => {
  if (!adminStats.value.paymentTypes?.length) return null
  const colors = ['#f59e0b', '#3b82f6', '#ef4444', '#10b981', '#8b5cf6', '#6366f1']
  return {
    labels: adminStats.value.paymentTypes.map(p => p.payment_type || 'Unknown'),
    datasets: [{
      backgroundColor: colors,
      data: adminStats.value.paymentTypes.map(p => p.count),
      borderWidth: 1
    }]
  }
})

const chartDataCoins = computed(() => {
  const { earned, spent } = adminStats.value.coins || { earned: 0, spent: 0 }
  if (!earned && !spent) return null
  return {
    labels: ['Earned by Players', 'Spent/Burned'],
    datasets: [{
      backgroundColor: ['#22c55e', '#ef4444'],
      data: [earned, spent]
    }]
  }
})

// --- GRÁFICO TOTAL ---
const chartDataGamesTotal = computed(() => {
  if (!adminStats.value.gamesPerDay?.length) return null
  
  const rawData = adminStats.value.gamesPerDay
  const allDates = [...new Set(rawData.map(item => item.date))].sort()

  const dataTotal = allDates.map(date => {
    const entries = rawData.filter(d => d.date === date)
    return entries.reduce((acc, curr) => acc + curr.count, 0)
  })

  return {
    labels: allDates,
    datasets: [{
        label: 'Total Games',
        backgroundColor: 'rgba(139, 92, 246, 0.2)',
        borderColor: '#8b5cf6',
        pointBackgroundColor: '#8b5cf6',
        borderWidth: 2,
        data: dataTotal,
        fill: true,
        tension: 0.3
    }]
  }
})

// --- GRÁFICO COMPARATIVO ---
const chartDataGamesByType = computed(() => {
  if (!adminStats.value.gamesPerDay?.length) return null

  const rawData = adminStats.value.gamesPerDay
  const allDates = [...new Set(rawData.map(item => item.date))].sort()

  const data3 = allDates.map(date => {
    const entry = rawData.find(d => d.date === date && d.type === '3')
    return entry ? entry.count : 0
  })

  const data9 = allDates.map(date => {
    const entry = rawData.find(d => d.date === date && d.type === '9')
    return entry ? entry.count : 0
  })

  return {
    labels: allDates,
    datasets: [
      {
        label: 'Bisca de 3',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        borderColor: '#3b82f6',
        pointBackgroundColor: '#3b82f6',
        borderWidth: 2,
        data: data3,
        tension: 0.3,
        fill: true
      },
      {
        label: 'Bisca de 9',
        backgroundColor: 'rgba(249, 115, 22, 0.2)',
        borderColor: '#f97316',
        pointBackgroundColor: '#f97316',
        borderWidth: 2,
        data: data9,
        tension: 0.3,
        fill: true
      }
    ]
  }
})


const totalRevenue = computed(() => {
    return adminStats.value.purchases?.reduce((acc, curr) => acc + Number(curr.total), 0).toFixed(2) || '0.00'
})

const coinsBalance = computed(() => {
    const earned = adminStats.value.coins?.earned || 0
    const spent = adminStats.value.coins?.spent || 0
    return earned - spent
})

// --- 5. CHART OPTIONS ---
const chartOptions = { 
  responsive: true, 
  maintainAspectRatio: false 
}

const chartOptionsLine = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false,
  },
  plugins: {
    legend: { display: false }
  },
  elements: {
    point: {
      radius: 0,
      hitRadius: 10,
      hoverRadius: 4
    },
    line: {
      tension: 0.1
    }
  },
  scales: {
    y: { 
      beginAtZero: true, 
      ticks: { precision: 0 } 
    },
    x: {
      ticks: {
        maxTicksLimit: 10,
        maxRotation: 0,
        minRotation: 0
      },
      grid: {
        display: false
      }
    }
  }
}

// --- 6. HELPER FUNCTIONS ---

const formatDuration = (seconds) => {
  if (!seconds || isNaN(seconds)) return '0s'
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.round(seconds % 60)
  return `${minutes}m ${remainingSeconds}s`
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return new Date(dateString).toLocaleDateString()
}

const decoratePlayerHistory = (historyEntries = []) => {
  return historyEntries.map((game) => ({
    ...game,
    result: (game.result || '').toUpperCase()
  }))
}

// CORRIGIDO: Usa serverBaseURL
const getAvatarUrl = (filename) => {
  if (!filename) {
    return `${serverBaseURL}/storage/photos_avatars/anonymous.png` 
  }
  return `${serverBaseURL}/storage/photos_avatars/${filename}`
}

const changeTab = (tab) => {
  currentTab.value = tab
}

const refreshData = () => {
  if (currentTab.value === 'public') fetchPublicStats()
  else if (currentTab.value === 'admin') fetchAdminStats()
  else if (currentTab.value === 'player') fetchPlayerStats()
}

// CORRIGIDO: Usa serverBaseURL
const handleImageError = (event) => {
  event.target.src = `${serverBaseURL}/storage/anonymous.png`
}

const getDeckTypeLabel = (deck = {}) => {
  const map = {
    FREE: 'Starter Pack',
    COINS: 'Premium Pack',
    WINS: 'Veteran Reward',
    POINTS: 'Mastery Reward'
  }
  return map[deck.type] ?? 'Special Pack'
}

// --- 7. API CALLS ---

const fetchPublicStats = async () => {
  isLoading.value = true
  try {
    // CORRIGIDO: Axios usa apiBaseURL
    const [statsResponse, leaderboardResponse] = await Promise.all([
      axios.get(`${apiBaseURL}/public-statistics`),
      axios.get(`${apiBaseURL}/leaderboard/global`)
    ])

    const leaderboardTopGames = leaderboardResponse?.data?.top_games ?? []

    publicStats.value = {
      totalPlayers: statsResponse.data.total_players,
      totalGames: statsResponse.data.total_games_played,
      totalMultiplayerGames: statsResponse.data.total_multiplayer_games ?? statsResponse.data.total_games_played,
      topWinners: leaderboardTopGames.length ? leaderboardTopGames.slice(0, 3) : statsResponse.data.top_winners
    }
  } catch (error) {
    console.error("Error loading public stats:", error)
  } finally {
    isLoading.value = false
  }
}

const fetchAdminStats = async () => {
  if (authStore.currentUser?.type !== 'A') return
  isAdminLoading.value = true
  try {
    // CORRIGIDO: Axios usa apiBaseURL
    const response = await axios.get(`${apiBaseURL}/admin-statistics`)
    adminStats.value = {
        purchases: response.data.purchases_by_month,
        coins: response.data.coins,
        gamesPerDay: response.data.games_per_day,
        averageGameTime: response.data.average_game_time,
        paymentTypes: response.data.payment_types
    }
  } catch (error) {
    console.error("Error loading admin stats:", error)
  } finally {
    isAdminLoading.value = false
  }
}

const fetchPlayerStats = async () => {
  if (authStore.currentUser?.type !== 'P') return
  isPlayerLoading.value = true
  try {
    // CORRIGIDO: Axios usa apiBaseURL
    const [statsResponse, decksResponse] = await Promise.all([
      axios.get(`${apiBaseURL}/player-statistics`),
      apiStore.getCardDecks()
    ])

    const shopDecks = Array.isArray(decksResponse?.data)
      ? decksResponse.data.filter(deck => deck.slug !== 'default')
      : []
    
    myStats.value = {
      totalGames: statsResponse.data.totalGames,
      totalWins: statsResponse.data.totalWins,
      totalLosses: statsResponse.data.totalLosses,
      history: decoratePlayerHistory(statsResponse.data.history || []),
      decks: shopDecks
    }
  } catch (error) {
    console.error("Error loading player stats:", error)
  } finally {
    isPlayerLoading.value = false
  }
}

// --- 8. WATCHER ---
watch(currentTab, (newTab) => {
  if (newTab === 'public') {
    fetchPublicStats()
  } else if (newTab === 'player') {
    fetchPlayerStats()
  } else if (newTab === 'admin') {
    fetchAdminStats()
  }
}, { immediate: true })

</script>