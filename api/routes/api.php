<?php

declare(strict_types=1);

use App\Http\Controllers\Api\Admin\ParametreController;
use App\Http\Controllers\Api\Admin\UtilisateurController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BoutiqueController;
use App\Http\Controllers\Api\CategorieController;
use App\Http\Controllers\Api\CommandeController;
use App\Http\Controllers\Api\ProduitController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function (): void {
    Route::post('register', [AuthController::class, 'register'])
        ->middleware('throttle:6,1')
        ->name('auth.register');

    Route::post('login', [AuthController::class, 'login'])
        ->middleware('throttle:6,1')
        ->name('auth.login');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::get('me', [AuthController::class, 'me'])->name('auth.me');
    });
});

Route::get('produits', [ProduitController::class, 'index'])->name('produits.index');
Route::get('produits/{produit}', [ProduitController::class, 'show'])->name('produits.show');
Route::get('categories', [CategorieController::class, 'index'])->name('categories.index');
Route::get('boutiques/{boutique}', [BoutiqueController::class, 'show'])->name('boutiques.show');

Route::middleware('auth:sanctum')->group(function (): void {

    Route::middleware('role:vendeur')->group(function (): void {
        Route::post('produits', [ProduitController::class, 'store'])->name('produits.store');
        Route::match(['put', 'patch'], 'produits/{produit}', [ProduitController::class, 'update'])
            ->name('produits.update');
        Route::delete('produits/{produit}', [ProduitController::class, 'destroy'])->name('produits.destroy');

        Route::put('boutiques/moi', [BoutiqueController::class, 'updateMienne'])->name('boutiques.moi.update');
        Route::get('boutiques/moi/statistiques', [BoutiqueController::class, 'statistiques'])
            ->name('boutiques.moi.statistiques');

        Route::get('boutiques/moi/commandes', [BoutiqueController::class, 'commandes'])
            ->name('boutiques.moi.commandes.index');
        Route::get('boutiques/moi/commandes/{commande}', [BoutiqueController::class, 'commande'])
            ->name('boutiques.moi.commandes.show');

        Route::patch('commandes/{commande}/statut', [CommandeController::class, 'updateStatut'])
            ->name('commandes.statut.update');
    });

    Route::middleware('role:client')->group(function (): void {
        Route::post('commandes/estimation', [CommandeController::class, 'estimation'])
            ->name('commandes.estimation');
        Route::post('commandes', [CommandeController::class, 'store'])->name('commandes.store');
        Route::get('commandes', [CommandeController::class, 'index'])->name('commandes.index');
    });

    Route::get('commandes/{commande}', [CommandeController::class, 'show'])->name('commandes.show');

    Route::middleware('role:administrateur')->prefix('admin')->group(function (): void {
        Route::get('utilisateurs', [UtilisateurController::class, 'index'])->name('admin.utilisateurs.index');
        Route::patch('utilisateurs/{utilisateur}', [UtilisateurController::class, 'update'])
            ->name('admin.utilisateurs.update');

        Route::get('parametres', [ParametreController::class, 'index'])->name('admin.parametres.index');
        Route::put('parametres', [ParametreController::class, 'update'])->name('admin.parametres.update');
    });

    Route::middleware('role:administrateur')->group(function (): void {
        Route::post('categories', [CategorieController::class, 'store'])->name('categories.store');
        Route::put('categories/{categorie}', [CategorieController::class, 'update'])->name('categories.update');
        Route::delete('categories/{categorie}', [CategorieController::class, 'destroy'])
            ->name('categories.destroy');
    });
});
