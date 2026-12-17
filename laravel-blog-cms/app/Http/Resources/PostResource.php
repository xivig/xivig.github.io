<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PostResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'title' => $this->title,
            'slug' => $this->slug,
            'excerpt' => $this->excerpt,
            'content' => $this->content,
            'featured_image' => $this->featured_image,
            'status' => $this->status,
            'reading_time' => $this->reading_time,
            'views' => $this->views,
            'likes' => $this->likes,
            'published_at' => $this->published_at ? $this->published_at->toIso8601String() : null,
            'author' => [
                'name' => $this->author?->name ?? 'Editorial Team',
                'username' => $this->author?->username ?? 'editorial',
            ],
            'categories' => CategoryResource::collection($this->whenLoaded('categories')),
        ];
    }
}
