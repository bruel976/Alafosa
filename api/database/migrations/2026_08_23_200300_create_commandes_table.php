<?php

declare(strict_types=1);

use App\Enums\StatutCommande;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('commandes', function (Blueprint $table): void {
            $table->id();
            $table->timestamp('date_commande')->nullable();
            $table->enum('statut', StatutCommande::values())->default(StatutCommande::EnAttente->value);
            $table->string('adresse_livraison');
            $table->decimal('montant_total', 12, 2);
            $table->decimal('frais_livraison', 12, 2)->default(0);
            $table->foreignId('client_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->timestamps();

            $table->index(['client_id', 'statut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('commandes');
    }
};
