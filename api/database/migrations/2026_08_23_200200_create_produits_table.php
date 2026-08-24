<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('produits', function (Blueprint $table): void {
            $table->id();
            $table->string('nom');
            $table->text('description')->nullable();
            $table->decimal('prix', 12, 2);
            $table->unsignedInteger('stock')->default(0);
            $table->json('photos')->nullable();
            $table->timestamp('date_ajout')->nullable();
            $table->foreignId('boutique_id')->constrained('boutiques')->cascadeOnDelete();
            $table->foreignId('categorie_id')->constrained('categories')->restrictOnDelete();
            $table->timestamps();

            $table->index('categorie_id');
            $table->index('boutique_id');
            $table->index('prix');
            $table->index('nom');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('produits');
    }
};
