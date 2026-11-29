<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GameResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'match_id' => $this->match_id,
            'type' => $this->type,
            'status' => $this->status,

            // Player references
            'player1_user_id' => $this->player1_user_id,
            'player2_user_id' => $this->player2_user_id,
            'winner_user_id' => $this->winner_user_id,
            'loser_user_id' => $this->loser_user_id,
            'is_draw' => (bool) $this->is_draw,

            // Score + timing
            'player1_points' => (int) ($this->player1_points ?? 0),
            'player2_points' => (int) ($this->player2_points ?? 0),
            'total_time' => $this->total_time,
            'began_at' => $this->began_at?->toISOString(),
            'ended_at' => $this->ended_at?->toISOString(),

            // Extra metadata used by the socket server / history views
            'custom' => $this->custom,

            // Rich user data kept for backwards compatibility with existing clients
            'player1' => $this->player1 ? new UserResource($this->player1) : null,
            'player2' => $this->player2 ? new UserResource($this->player2) : null,
            'winner' => $this->winner ? new UserResource($this->winner) : null,
        ];
    }
}
