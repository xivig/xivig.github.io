<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommentResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'content' => $this->content,
            'author_name' => $this->user ? $this->user->name : $this->guest_name,
            'is_guest' => !$this->user,
            'likes' => $this->likes,
            'dislikes' => $this->dislikes,
            'is_pinned' => $this->is_pinned,
            'created_at' => $this->created_at->toIso8601String(),
            'replies' => CommentResource::collection($this->whenLoaded('replies')),
        ];
    }
}
