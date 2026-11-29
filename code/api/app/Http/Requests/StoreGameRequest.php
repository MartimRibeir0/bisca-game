<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGameRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(['3', '9'])],
            'status' => ['required', Rule::in(['Pending', 'Playing', 'Ended', 'Interrupted'])],

            'match_id' => ['nullable', 'integer', 'exists:matches,id'],

            // Jogadores
            'player1_user_id' => ['required', 'integer', 'exists:users,id'],
            'player2_user_id' => ['nullable', 'required_if:type,M', 'integer', 'exists:users,id', 'different:player1_user_id'],

            // Resultado
            'winner_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'loser_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'is_draw' => ['nullable', 'boolean'],

            // Pontuações / tempo
            'player1_points' => ['nullable', 'integer'],
            'player2_points' => ['nullable', 'integer'],
            'began_at' => ['nullable', 'date'],
            'ended_at' => ['nullable', 'date'],
            'total_time' => ['nullable', 'integer'],

            // Campo livre para metadados (ex: aposta, matchScore)
            'custom' => ['nullable', 'array'],
        ];
    }

    /**
     * Get the validation messages for invalid fields.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'player1_user_id.required' => 'Player 1 is required.',
            'player1_user_id.integer' => 'Player 1 must be an integer.',
            'player1_user_id.exists' => 'Player 1 not found.',
            'player2_user_id.required_if' => 'Player 2 is required for multiplayer games.',
            'player2_user_id.exists' => 'Player 2 not found.',
            'player2_user_id.different' => 'Player 2 must be different from Player 1.',
            'match_id.exists' => 'The provided match does not exist.',
            'type.required' => 'Game type is required.',
            'type.in' => 'Game type must be 3 or 9 cards.',
            'status.required' => 'Game status is required.',
            'status.in' => 'Game status must be one of: Pending, Playing, Ended, Interrupted.',
        ];
    }
}
