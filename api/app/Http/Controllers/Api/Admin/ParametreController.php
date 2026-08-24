<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateParametresRequest;
use App\Services\ParametreService;
use Illuminate\Http\JsonResponse;

class ParametreController extends Controller
{
    public function __construct(private readonly ParametreService $parametreService) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->parametreService->tous(),
        ]);
    }

    public function update(UpdateParametresRequest $request): JsonResponse
    {
        $parametres = $request->validated()['parametres'];

        $acteur = $request->user();

        $donnees = $this->parametreService->mettreAJour($parametres, $acteur->id);

        return response()->json([
            'message' => __('messages.parametres_mis_a_jour'),
            'data' => $donnees,
        ]);
    }
}
