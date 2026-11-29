<?php

namespace App\Http\Controllers;

use App\Models\Game;
use App\Models\GameMatch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Http\Requests\StoreGameRequest;
use App\Http\Resources\GameResource;

class GameController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        // Em vez de carregar TUDO (all), carregamos páginas de 10 jogos
        return GameResource::collection(Game::paginate(10));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreGameRequest $request)
    {   
        $user = $request->user();

        // Se autenticado e for admin, bloqueia criação; se não autenticado, ignora esta regra.
        if ($user && $user->type === 'A') {
            return response()->json(['message' => 'Administrators cannot play games.'], 403);
        }

        $data = $request->validated();

        $game = DB::transaction(function () use ($data) {
            $payload = $data;

            if ($this->canPersistMatch($payload)) {
                if (empty($payload['match_id'])) {
                    $match = GameMatch::create($this->buildMatchPayload($payload));
                    $payload['match_id'] = $match->id;
                } else {
                    GameMatch::where('id', $payload['match_id'])
                        ->update($this->buildMatchPayload($payload));
                }
            }

            return Game::create($payload);
        });
        return new GameResource($game);
    }

    /**
     * Display the specified resource.
     */
    public function show(Game $game)
    {
        return new GameResource($game);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(StoreGameRequest $request, Game $game)
    {
        $payload = $request->validated();

        $game = DB::transaction(function () use ($game, $payload) {
            $game->update($payload);
            $game->refresh();

            if ($game->match_id && $this->canPersistMatch($game->toArray())) {
                $game->gameMatch()->update($this->buildMatchPayload($game->toArray()));
            }

            return $game;
        });

        return new GameResource($game);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Game $game)
    {
        //
    }

    private function canPersistMatch(array $payload): bool
    {
        return !empty($payload['player1_user_id']) && !empty($payload['player2_user_id']);
    }

    private function buildMatchPayload(array $payload): array
    {
        $custom = $payload['custom'] ?? [];
        if (!is_array($custom)) {
            $custom = json_decode(json_encode($custom), true) ?? [];
        }

        $matchScore = $custom['matchScore'] ?? [];
        if (!is_array($matchScore)) {
            $matchScore = [];
        }

        $matchPoints = $custom['matchPoints'] ?? [];
        if (!is_array($matchPoints)) {
            $matchPoints = [];
        }

        $playerMarks = (int) ($matchScore['player'] ?? 0);
        $opponentMarks = (int) ($matchScore['opponent'] ?? 0);
        $playerTotalPoints = (int) ($matchPoints['player'] ?? 0);
        $opponentTotalPoints = (int) ($matchPoints['opponent'] ?? 0);

        $matchFinished = array_key_exists('matchFinished', $custom)
            ? (bool) $custom['matchFinished']
            : ($playerMarks >= 4 || $opponentMarks >= 4);

        $matchWinnerId = null;
        $matchLoserId = null;

        if ($matchFinished && $playerMarks !== $opponentMarks) {
            if ($playerMarks > $opponentMarks) {
                $matchWinnerId = $payload['player1_user_id'];
                $matchLoserId = $payload['player2_user_id'];
            } else {
                $matchWinnerId = $payload['player2_user_id'];
                $matchLoserId = $payload['player1_user_id'];
            }
        }

        return [
            'type' => $payload['type'] ?? '3',
            'status' => $matchFinished ? 'Ended' : 'Playing',
            'player1_user_id' => $payload['player1_user_id'],
            'player2_user_id' => $payload['player2_user_id'],
            'winner_user_id' => $matchWinnerId,
            'loser_user_id' => $matchLoserId,
            'stake' => (int) ($custom['betAmount'] ?? 0),
            'player1_marks' => $playerMarks,
            'player2_marks' => $opponentMarks,
            'player1_points' => $playerTotalPoints,
            'player2_points' => $opponentTotalPoints,
            'began_at' => $payload['began_at'] ?? null,
            'ended_at' => $matchFinished ? ($payload['ended_at'] ?? null) : null,
            'total_time' => $matchFinished ? ($payload['total_time'] ?? null) : null,
            'custom' => $custom ?: null,
        ];
    }
}
