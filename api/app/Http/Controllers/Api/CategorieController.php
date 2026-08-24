<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Categorie\StoreCategorieRequest;
use App\Http\Requests\Categorie\UpdateCategorieRequest;
use App\Http\Resources\CategorieResource;
use App\Models\Categorie;
use App\Services\CategorieService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class CategorieController extends Controller
{
    public function __construct(private readonly CategorieService $categories) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return CategorieResource::collection($this->categories->index($request->integer('per_page', 20)));
    }

    public function store(StoreCategorieRequest $request): JsonResponse
    {
        Gate::authorize('create', Categorie::class);

        $categorie = $this->categories->creer($request->validated());

        return CategorieResource::make($categorie)
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function update(UpdateCategorieRequest $request, Categorie $categorie): CategorieResource
    {
        Gate::authorize('update', $categorie);

        return CategorieResource::make($this->categories->mettreAJour($categorie, $request->validated()));
    }

    public function destroy(Categorie $categorie): JsonResponse
    {
        Gate::authorize('delete', $categorie);

        $this->categories->supprimer($categorie);

        return response()->json(['message' => __('messages.categorie_supprimee')]);
    }
}
