<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class XivigApiController extends Controller
{
    public function health(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'service' => 'xivig-laravel-api',
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        // Replace with Auth::attempt($credentials) or Sanctum token issuance
        return response()->json([
            'user' => ['email' => $credentials['email']],
            'redirect' => url('/'),
        ]);
    }

    public function index(Request $request, string $resource): JsonResponse
    {
        // Replace with Eloquent query / API Resource pagination per $resource
        return response()->json([
            'resource' => $resource,
            'query' => $request->query('q', ''),
            'items' => [],
        ]);
    }

    public function store(Request $request, string $resource): JsonResponse
    {
        $payload = $request->all();

        // Replace with FormRequest validation & Model::create($payload)
        return response()->json([
            'resource' => $resource,
            'created' => $payload,
        ], 201);
    }

    public function update(Request $request, string $resource, string $id): JsonResponse
    {
        // Replace with Model::findOrFail($id)->update(...)
        return response()->json([
            'resource' => $resource,
            'id' => $id,
            'updated' => $request->all(),
        ]);
    }

    public function destroy(string $resource, string $id): JsonResponse
    {
        // Replace with Model::findOrFail($id)->delete()
        return response()->json([
            'resource' => $resource,
            'deleted' => $id,
        ]);
    }
}
