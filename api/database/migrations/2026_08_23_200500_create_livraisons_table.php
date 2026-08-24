<?php

declare(strict_types=1);

use App\Enums\StatutLivraison;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('livraisons', function (Blueprint $table): void {
            $table->id();
            $table->string('transporteur');
            $table->timestamp('date_envoi')->nullable();
            $table->date('date_livraison_estimee')->nullable();
            $table->enum('statut_livraison', StatutLivraison::values())
                ->default(StatutLivraison::EnPreparation->value);
            $table->foreignId('commande_id')->unique()->constrained('commandes')->cascadeOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('livraisons');
    }
};
